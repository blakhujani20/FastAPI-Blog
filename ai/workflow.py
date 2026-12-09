from langgraph.graph import StateGraph, START, END

from ai.state import BlogState
from ai.nodes import writer_node, research_node


def build_blog_graph():
    builder = StateGraph(BlogState)

    builder.add_node("research", research_node)
    builder.add_node("writer", writer_node)

    builder.add_edge(START, "research")
    builder.add_edge("research", "writer")
    builder.add_edge("writer", END)

    return builder.compile()
