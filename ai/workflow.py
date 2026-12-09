from typing import Literal
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver

from ai.state import BlogState
from ai.nodes import writer_node, research_node, editor_node, research_review_node


def route_after_writer(
    state: BlogState,
) -> Literal["editor", "accept"]:

    if state.get("editor_feedback", "").strip():
        return "editor"

    return "accept"


def route_after_research_review(
    state: BlogState,
) -> Literal["approve", "revise", "cancel"]:

    return state["research_decision"]


def build_blog_graph():
    builder = StateGraph(BlogState)

    builder.add_node("research", research_node)
    builder.add_node("research_review", research_review_node)
    builder.add_node("writer", writer_node)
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

    builder.add_conditional_edges(
        "writer",
        route_after_writer,
        {
            "editor": "editor",
            "accept": END,
        },
    )

    builder.add_edge("editor", END)

    checkpointer = InMemorySaver()

    return builder.compile(checkpointer=checkpointer)
