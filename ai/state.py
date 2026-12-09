from typing import TypedDict, NotRequired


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

    # Editor Node output
    final_title: NotRequired[str]
    final_content: NotRequired[str]
