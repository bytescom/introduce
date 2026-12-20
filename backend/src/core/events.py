import asyncio
from collections import defaultdict
from collections.abc import AsyncGenerator, AsyncIterator
from contextlib import asynccontextmanager
from typing import Any


class InMemoryEventBus:
    """Zero-Docker in-memory SSE pub/sub keyed by project_id (swappable with Redis)."""

    def __init__(self) -> None:
        self._subscribers: dict[str, set[asyncio.Queue[dict[str, Any]]]] = defaultdict(set)

    async def publish(self, project_id: str, event: dict[str, Any]) -> None:
        queues = list(self._subscribers.get(project_id, ()))
        for queue in queues:
            await queue.put(event)

    @asynccontextmanager
    async def subscription(
        self, project_id: str
    ) -> AsyncIterator[asyncio.Queue[dict[str, Any]]]:
        queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()
        self._subscribers[project_id].add(queue)
        try:
            yield queue
        finally:
            self._subscribers[project_id].discard(queue)
            if not self._subscribers[project_id]:
                self._subscribers.pop(project_id, None)

    async def subscribe(self, project_id: str) -> AsyncGenerator[dict[str, Any], None]:
        async with self.subscription(project_id) as queue:
            while True:
                yield await queue.get()


event_bus = InMemoryEventBus()
