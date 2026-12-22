import json
import logging
from langchain.messages import ToolMessage
from langgraph.types import interrupt

from ai.services import get_llm, get_search_tool, invoke_gemini
from ai.schemas import BlogOutput, ResearchOutput, ResearchReview, DraftReview
from ai.prompts import (
    writer_prompt,
    research_prompt,
    research_summary_prompt,
    editor_prompt,
)
from ai.state import BlogState

MAX_RESEARCH_REVISIONS = 2
MAX_DRAFT_REVISIONS = 2
logger = logging.getLogger(__name__)


async def writer_node(state: BlogState) -> dict[str, str]:
    llm = get_llm()

    structured_llm = llm.with_structured_output(BlogOutput)

    chain = writer_prompt | structured_llm

    response = await invoke_gemini(chain, state)

    return {
        "draft_title": response.title,
        "draft_content": response.content,
    }


async def research_node(state: BlogState) -> dict[str, str | list[str]]:
    llm = get_llm()
    search = get_search_tool()

    llm_with_tools = llm.bind_tools([search])

    messages = research_prompt.invoke(
        {
            "topic": state["topic"],
            "audience": state["audience"],
            "previous_research": state.get("research", "None"),
            "research_feedback": state.get("research_feedback", "None"),
        }
    ).to_messages()

    max_searches = 2
    search_count = 0

    sources: set[str] = set()
    research_data: list[dict] = []

    while search_count < max_searches:
        response = await invoke_gemini(llm_with_tools, messages)

        messages.append(response)

        if not response.tool_calls:
            break

        for tool_call in response.tool_calls:
            if search_count >= max_searches:
                messages.append(
                    ToolMessage(
                        content="Search limit reached.",
                        tool_call_id=tool_call["id"],
                    )
                )
                continue

            search_count += 1

            # Execute only the query requested by the LLM
            results = []
            try:
                tool_response = await search.ainvoke(
                    {**tool_call, "args": {"query": tool_call["args"]["query"]}}
                )
                if tool_response.status == "success":
                    search_data = json.loads(tool_response.content)
                    if isinstance(search_data, dict) and "error" not in search_data:
                        results = search_data.get("results") or []
            except Exception as exc:
                logger.warning("Tavily search failed (%s)", type(exc).__name__)

            if not results:
                logger.info("Tavily search returned no usable results")
            # Only successful search results belong in the next model prompt.
            messages.append(
                ToolMessage(
                    content=(
                        json.dumps({"results": results})
                        if results
                        else "Search returned no results."
                    ),
                    tool_call_id=tool_call["id"],
                )
            )
            for result in results:
                if result.get("url") and result.get("content"):
                    sources.add(result["url"])
                    research_data.append(result)

    if not research_data:
        raise RuntimeError("No usable research results were retrieved")

    # Generate structured research summary
    structured_llm = llm.with_structured_output(ResearchOutput)

    chain = research_summary_prompt | structured_llm

    summary = await invoke_gemini(
        chain,
        {
            "topic": state["topic"],
            "audience": state["audience"],
            "research_data": json.dumps(research_data),
            "research_feedback": state.get("research_feedback", "None"),
        },
    )

    return {
        "research": summary.research,
        "sources": sorted(sources),
    }


async def editor_node(state: BlogState) -> dict[str, str]:
    llm = get_llm()

    structured_llm = llm.with_structured_output(BlogOutput)

    chain = editor_prompt | structured_llm

    response = await invoke_gemini(chain, state)

    return {
        "draft_title": response.title,
        "draft_content": response.content,
    }


def research_review_node(state: BlogState):
    revision_count = state.get("research_revision_count", 0)

    review = interrupt(
        {
            "stage": "research_review",
            "research": state["research"],
            "sources": state["sources"],
            "remaining_revisions": (MAX_RESEARCH_REVISIONS - revision_count),
        },
        response_schema=ResearchReview,
    )

    if review.decision == "revise":
        if revision_count >= MAX_RESEARCH_REVISIONS:
            raise ValueError("Research revision limit reached")

        return {
            "research_decision": "revise",
            "research_feedback": review.feedback.strip(),
            "research_revision_count": revision_count + 1,
        }

    return {
        "research_decision": review.decision,
    }


def draft_review_node(state: BlogState):
    revision_count = state.get("draft_revision_count", 0)

    review = interrupt(
        {
            "stage": "draft_review",
            "draft_title": state["draft_title"],
            "draft_content": state["draft_content"],
            "remaining_revisions": (MAX_DRAFT_REVISIONS - revision_count),
        },
        response_schema=DraftReview,
    )

    if review.decision == "revise":
        if revision_count >= MAX_DRAFT_REVISIONS:
            raise ValueError("Draft revision limit reached")

        return {
            "draft_decision": "revise",
            "editor_feedback": review.feedback.strip(),
            "draft_revision_count": revision_count + 1,
        }

    return {
        "draft_decision": review.decision,
        "editor_feedback": "",
    }
