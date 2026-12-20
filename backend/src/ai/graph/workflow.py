from datetime import UTC, datetime
from typing import Any, Literal

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from src.ai.graph.nodes.codegen import codegen_node
from src.ai.graph.nodes.ingest import ingest_node
from src.ai.graph.nodes.lint_qa import lint_qa_node
from src.ai.graph.nodes.media import media_node
from src.ai.graph.nodes.storyboard import storyboard_node
from src.ai.graph.nodes.vision import vision_node
from src.ai.graph.state import VideoProductionState
from src.core.events import event_bus
from src.domains.costs.models import GenerationCostEvent
from src.domains.projects.models import GenerationRun, Project, ProjectAsset, ProjectVersion


def route_after_lint_qa(state: VideoProductionState) -> Literal["retry_codegen", "done"]:
    if state.get("status") == "repairing":
        return "retry_codegen"
    return "done"


def build_production_graph(checkpointer: Any = None):
    graph = StateGraph(VideoProductionState)
    graph.add_node("ingest", ingest_node)
    graph.add_node("vision", vision_node)
    graph.add_node("media", media_node)
    graph.add_node("storyboard", storyboard_node)
    graph.add_node("codegen", codegen_node)
    graph.add_node("lint_qa", lint_qa_node)

    graph.add_edge(START, "ingest")
    graph.add_edge("ingest", "vision")
    graph.add_edge("vision", "media")
    graph.add_edge("media", "storyboard")
    graph.add_edge("storyboard", "codegen")
    graph.add_edge("codegen", "lint_qa")
    graph.add_conditional_edges(
        "lint_qa",
        route_after_lint_qa,
        {
            "retry_codegen": "codegen",
            "done": END,
        },
    )
    return graph.compile(checkpointer=checkpointer or MemorySaver())


_compiled_graph = build_production_graph()


async def run_project_pipeline(
    project_id: str,
    run_id: str,
    session_factory: async_sessionmaker[AsyncSession],
    *,
    follow_up_instruction: str | None = None,
) -> dict[str, Any]:
    async with session_factory() as db:
        project = await db.scalar(select(Project).where(Project.id == project_id))
        run = await db.scalar(select(GenerationRun).where(GenerationRun.id == run_id))
        if project is None or run is None:
            raise ValueError(f"Missing project or run: {project_id}/{run_id}")

        assets = (
            await db.scalars(select(ProjectAsset).where(ProjectAsset.project_id == project_id))
        ).all()
        latest_ver = await db.scalar(
            select(ProjectVersion)
            .where(ProjectVersion.project_id == project_id)
            .order_by(desc(ProjectVersion.version_no))
            .limit(1)
        )
        next_version_no = (latest_ver.version_no + 1) if latest_ver else 1

        project.status = "running"
        run.status = "running"
        run.current_stage = "scanning"
        run.progress_pct = 5
        await db.commit()

        initial_state: VideoProductionState = {
            "project_id": project.id,
            "run_id": run.id,
            "mode": "product" if project.mode == "product" else "website",
            "profile": run.profile,
            "source_url": project.source_url,
            "prompt": project.prompt,
            "follow_up_instruction": follow_up_instruction,
            "asset_keys": [a.storage_key for a in assets],
            "settings": dict(project.settings_json or {}),
            "version_no": next_version_no,
            "repair_attempts": 0,
            "max_repairs": 2,
            "cost_events": [],
            "stage_history": [],
            "messages": [],
        }

    config = {"configurable": {"thread_id": f"project-{project_id}"}}
    final_state: dict[str, Any] = dict(initial_state)

    try:
        async for update in _compiled_graph.astream(
            initial_state, config=config, stream_mode="updates"
        ):
            for _node_name, patch in update.items():
                if not isinstance(patch, dict):
                    continue
                for list_key in ("cost_events", "stage_history", "messages"):
                    if list_key in patch:
                        final_state[list_key] = [
                            *final_state.get(list_key, []),
                            *patch[list_key],
                        ]
                for k, v in patch.items():
                    if k not in ("cost_events", "stage_history", "messages"):
                        final_state[k] = v

        async with session_factory() as db:
            project = await db.scalar(select(Project).where(Project.id == project_id))
            run = await db.scalar(select(GenerationRun).where(GenerationRun.id == run_id))
            if project and run:
                lint_report = final_state.get("lint_report") or {}
                qa = final_state.get("qa_decision") or {}
                lint_ok = bool(lint_report.get("ok")) and not bool(
                    lint_report.get("shouldBlockRender")
                )
                final_status = str(final_state.get("status") or "preview_ready")

                run.routing_decision_json = dict(final_state.get("routing_decision") or {})
                run.current_stage = "preview_ready"
                run.progress_pct = 100
                run.status = "completed"
                run.completed_at = datetime.now(UTC)

                project.status = final_status

                ver = ProjectVersion(
                    project_id=project_id,
                    version_no=next_version_no,
                    html_bundle_key=final_state.get("html_bundle_key"),
                    variables_json=dict(final_state.get("variables") or {}),
                    lint_status="passed" if lint_ok else "failed",
                    qa_score=float(qa.get("visual_quality", 4.0)),
                )
                db.add(ver)

                for evt in final_state.get("cost_events", []):
                    db.add(
                        GenerationCostEvent(
                            project_id=project_id,
                            run_id=run_id,
                            stage=evt["stage"],
                            provider=evt["provider"],
                            model=evt["model"],
                            input_units=int(evt["input_units"]),
                            output_units=int(evt["output_units"]),
                            cost_usd=float(evt["cost_usd"]),
                            latency_ms=int(evt["latency_ms"]),
                            confidence_score=evt.get("confidence_score"),
                        )
                    )
                await db.commit()
    except Exception as exc:  # noqa: BLE001
        async with session_factory() as db:
            project = await db.scalar(select(Project).where(Project.id == project_id))
            run = await db.scalar(select(GenerationRun).where(GenerationRun.id == run_id))
            if project and run:
                project.status = "failed"
                run.status = "failed"
                run.error_message = str(exc)
                run.completed_at = datetime.now(UTC)
                await db.commit()
        await event_bus.publish(
            project_id,
            {
                "project_id": project_id,
                "stage": "failed",
                "progress_pct": 0,
                "status": "failed",
                "error": str(exc),
            },
        )
        raise

    return final_state
