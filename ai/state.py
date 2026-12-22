from typing import TypedDict, NotRequired, Literal


class BlogState(TypedDict):
    # User inputs
    topic: str
    tone: str
    audience: str
    word_limit: int

    # Researh Node output
    research: NotRequired[str]
    sources: NotRequired[list[str]]

    # Writer Node output
    draft_title: NotRequired[str]
    draft_content: NotRequired[str]

    # User editing instructions
    editor_feedback: NotRequired[str]

    # Research review
    research_decision: NotRequired[Literal["approve", "revise", "cancel"]]
    research_feedback: NotRequired[str]
    research_revision_count: NotRequired[int]

    # Draft review
    draft_decision: NotRequired[Literal["accept", "revise", "cancel"]]
    draft_revision_count: NotRequired[int]
