from typing import Literal
from pydantic import BaseModel, Field, model_validator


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
