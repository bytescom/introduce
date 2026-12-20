from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.database import get_db
from src.domains.costs.schemas import AdminCostSummary
from src.domains.costs.services import get_admin_cost_summary

router = APIRouter(prefix="/api/admin/costs", tags=["costs"])


@router.get("", response_model=AdminCostSummary)
async def admin_costs(db: AsyncSession = Depends(get_db)) -> AdminCostSummary:
    return await get_admin_cost_summary(db)
