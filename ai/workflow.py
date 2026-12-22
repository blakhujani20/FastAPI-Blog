from typing import Literal
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.base import BaseCheckpointSaver

from ai.state import BlogState
from ai.nodes import (
    writer_node,
    research_node,
    editor_node,
    research_review_node,
    draft_review_node,
)


def route_after_draft_review(
    state: BlogState,
) -> Literal["accept", "revise", "cancel"]:

    return state["draft_decision"]


def route_after_research_review(
    state: BlogState,
) -> Literal["approve", "revise", "cancel"]:

    return state["research_decision"]


def build_blog_graph(checkpointer: BaseCheckpointSaver):
    builder = StateGraph(BlogState)

    builder.add_node("research", research_node)
    builder.add_node("research_review", research_review_node)
    builder.add_node("writer", writer_node)
    builder.add_node("draft_review", draft_review_node)
    builder.add_node("editor", editor_node)

    builder.add_edge(START, "research")
    builder.add_edge("research", "research_review")

    builder.add_conditional_edges(
        "research_review",
        route_after_research_review,
        {
            "approve": "writer",
            "revise": "research",
            "cancel": END,
        },
    )

    builder.add_edge("writer", "draft_review")

    builder.add_conditional_edges(
        "draft_review",
        route_after_draft_review,
        {
            "accept": END,
            "revise": "editor",
            "cancel": END,
        },
    )

    builder.add_edge("editor", "draft_review")

    return builder.compile(checkpointer=checkpointer)
