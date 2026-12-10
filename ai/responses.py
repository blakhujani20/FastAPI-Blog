from uuid import UUID

from fastapi import HTTPException, status
from langgraph.types import StateSnapshot

from ai.schemas import (
    BlogGenerationResponse,
    ResearchReviewResponse,
    DraftReviewResponse,
    GenerationAcceptedResponse,
    GenerationCancelledResponse,
)


def build_generation_response(
    thread_id: UUID,
    snapshot: StateSnapshot,
) -> BlogGenerationResponse:

    state = snapshot.values

    if any(task.error is not None for task in snapshot.tasks):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI generation execution failed",
        )

    if snapshot.interrupts:
        if len(snapshot.interrupts) != 1:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unexpected workflow interrupts",
            )

        pending_interrupt = snapshot.interrupts[0]
        payload = pending_interrupt.value
        stage = payload["stage"]

        if stage == "research_review":
            return ResearchReviewResponse(
                thread_id=thread_id,
                interrupt_id=pending_interrupt.id,
                research=payload["research"],
                sources=payload["sources"],
                remaining_revisions=payload["remaining_revisions"],
            )

        if stage == "draft_review":
            return DraftReviewResponse(
                thread_id=thread_id,
                interrupt_id=pending_interrupt.id,
                draft_title=payload["draft_title"],
                draft_content=payload["draft_content"],
                remaining_revisions=payload["remaining_revisions"],
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unknown workflow review stage",
        )

    if not snapshot.next:
        if (
            state.get("research_decision") == "cancel"
            or state.get("draft_decision") == "cancel"
        ):
            return GenerationCancelledResponse(
                thread_id=thread_id,
            )

        if state.get("draft_decision") == "accept":
            return GenerationAcceptedResponse(
                thread_id=thread_id,
                draft_title=state["draft_title"],
                draft_content=state["draft_content"],
            )

    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="AI generation is not ready for review",
    )
