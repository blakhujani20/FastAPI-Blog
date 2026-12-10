from typing import Literal, Annotated
from pydantic import BaseModel, Field, model_validator, ConfigDict
from uuid import UUID


class ResearchOutput(BaseModel):
    research: str = Field(
        min_length=1,
        description="Detailed research findings based on the collected information",
    )


class BlogOutput(BaseModel):
    title: str = Field(
        min_length=1, max_length=100, description="An engaging and relevant blog title"
    )
    content: str = Field(
        min_length=1, description="Complete, well-structured blog content"
    )


class ResearchReview(BaseModel):
    decision: Literal["approve", "revise", "cancel"]
    feedback: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def validate_feedback(self):
        if self.decision == "revise" and not self.feedback.strip():
            raise ValueError("Feedback is required for revision")

        return self


class DraftReview(BaseModel):
    decision: Literal["accept", "revise", "cancel"]
    feedback: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def validate_feedback(self):
        if self.decision == "revise" and not self.feedback.strip():
            raise ValueError("Editing feedback is required")

        return self


class BlogGenerationRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    topic: str = Field(min_length=3, max_length=200)
    tone: str = Field(
        default="Professional",
        min_length=1,
        max_length=100,
    )
    audience: str = Field(
        default="General audience",
        min_length=1,
        max_length=200,
    )
    word_limit: int = Field(default=500, ge=100, le=1500)


class ResearchResumeRequest(ResearchReview):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    stage: Literal["research_review"]
    interrupt_id: str = Field(min_length=1)


class DraftResumeRequest(DraftReview):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    stage: Literal["draft_review"]
    interrupt_id: str = Field(min_length=1)


BlogResumeRequest = Annotated[
    ResearchResumeRequest | DraftResumeRequest,
    Field(discriminator="stage"),
]


class GenerationResponseBase(BaseModel):
    thread_id: UUID


class ResearchReviewResponse(GenerationResponseBase):
    stage: Literal["research_review"] = "research_review"
    interrupt_id: str
    research: str
    sources: list[str]
    remaining_revisions: int = Field(ge=0)


class DraftReviewResponse(GenerationResponseBase):
    stage: Literal["draft_review"] = "draft_review"
    interrupt_id: str
    draft_title: str
    draft_content: str
    remaining_revisions: int = Field(ge=0)


class GenerationAcceptedResponse(GenerationResponseBase):
    stage: Literal["accepted"] = "accepted"
    draft_title: str
    draft_content: str


class GenerationCancelledResponse(GenerationResponseBase):
    stage: Literal["cancelled"] = "cancelled"


BlogGenerationResponse = Annotated[
    ResearchReviewResponse
    | DraftReviewResponse
    | GenerationAcceptedResponse
    | GenerationCancelledResponse,
    Field(discriminator="stage"),
]
