import logging

from typing import Annotated
from uuid import uuid4
from langgraph.types import Command

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import DBAPIError

import models
from auth import CurrentUser
from database import get_db

from ai.dependencies import BlogGraph, OwnedGenerationSession
from ai.schemas import (
    BlogGenerationRequest,
    BlogGenerationResponse,
    BlogResumeRequest,
)
from ai.responses import build_generation_response

router = APIRouter()

logger = logging.getLogger(__name__)


@router.post(
    "/generations",
    response_model=BlogGenerationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def start_generation(
    request: BlogGenerationRequest,
    current_user: CurrentUser,
    graph: BlogGraph,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    thread_id = uuid4()

    generation_session = models.AIGenerationSession(
        thread_id=thread_id,
        user_id=current_user.id,
    )

    db.add(generation_session)
    await db.commit()

    config = {
        "configurable": {
            "thread_id": str(thread_id),
        }
    }

    try:
        await graph.ainvoke(
            request.model_dump(),
            config=config,
        )

        snapshot = await graph.aget_state(config)

    except Exception as exc:
        logger.exception(
            "AI generation failed for thread %s",
            thread_id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI blog generation failed",
        ) from exc

    return build_generation_response(
        thread_id,
        snapshot,
    )


@router.get(
    "/generations/{thread_id}",
    response_model=BlogGenerationResponse,
)
async def get_generation(
    session: OwnedGenerationSession,
    graph: BlogGraph,
):
    config = {
        "configurable": {
            "thread_id": str(session.thread_id),
        }
    }

    try:
        snapshot = await graph.aget_state(config)

    except Exception as exc:
        logger.exception(
            "Failed to retrieve AI generation %s",
            session.thread_id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve AI generation",
        ) from exc

    return build_generation_response(
        session.thread_id,
        snapshot,
    )


@router.post(
    "/generations/{thread_id}/resume",
    response_model=BlogGenerationResponse,
)
async def resume_generation(
    request: BlogResumeRequest,
    session: OwnedGenerationSession,
    graph: BlogGraph,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    thread_id = session.thread_id

    config = {
        "configurable": {
            "thread_id": str(thread_id),
        }
    }

    try:
        try:
            locked_thread_id = await db.scalar(
                select(models.AIGenerationSession.thread_id)
                .where(models.AIGenerationSession.thread_id == thread_id)
                .with_for_update(nowait=True)
            )

        except DBAPIError as exc:
            if getattr(exc.orig, "sqlstate", None) == "55P03":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="AI generation is already being processed",
                ) from exc

            raise

        if locked_thread_id is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AI generation session not found",
            )

        snapshot = await graph.aget_state(config)

        current = build_generation_response(
            session.thread_id,
            snapshot,
        )

        # Verify that the workflow is awaiting human input
        if current.stage not in ("research_review", "draft_review"):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="AI generation is no longer awaiting review",
            )

        # Verify the current review stage
        if request.stage != current.stage:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Review stage has changed",
            )

        # Prevent outdated review decisions
        if request.interrupt_id != current.interrupt_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Review is outdated. Retrieve the latest generation",
            )

        # Verify revision availability
        if request.decision == "revise" and current.remaining_revisions <= 0:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Revision limit reached",
            )

        # Resume the pending interrupt
        await graph.ainvoke(
            Command(
                resume={
                    current.interrupt_id: {
                        "decision": request.decision,
                        "feedback": request.feedback,
                    }
                }
            ),
            config=config,
        )

        snapshot = await graph.aget_state(config)

        return build_generation_response(
            thread_id,
            snapshot,
        )

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Failed to resume AI generation %s",
            thread_id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to resume AI generation",
        ) from exc
    finally:
        await db.rollback()
