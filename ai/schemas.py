from pydantic import BaseModel, Field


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
