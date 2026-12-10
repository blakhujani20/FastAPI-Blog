from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from langgraph.graph.state import CompiledStateGraph

from auth import CurrentUser
from database import get_db
import models


def get_blog_graph(request: Request) -> CompiledStateGraph:
    graph = getattr(request.app.state, "blog_graph", None)

    if graph is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI blog generation is currently unavailable",
        )

    return graph


async def get_owned_generation_session(
    thread_id: UUID,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> models.AIGenerationSession:

    result = await db.execute(
        select(models.AIGenerationSession).where(
            models.AIGenerationSession.thread_id == thread_id,
            models.AIGenerationSession.user_id == current_user.id,
        )
    )

    session = result.scalar_one_or_none()

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI generation session not found",
        )

    return session


BlogGraph = Annotated[
    CompiledStateGraph,
    Depends(get_blog_graph),
]

OwnedGenerationSession = Annotated[
    models.AIGenerationSession,
    Depends(get_owned_generation_session),
]
