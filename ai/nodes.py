import json
from langchain.messages import ToolMessage

from ai.services import get_llm, get_search_tool
from ai.schemas import BlogOutput, ResearchOutput
from ai.prompts import (
    writer_prompt,
    research_prompt,
    research_summary_prompt,
    editor_prompt,
)
from ai.state import BlogState


async def writer_node(state: BlogState) -> dict[str, str]:
    llm = get_llm()

    structured_llm = llm.with_structured_output(BlogOutput)

    chain = writer_prompt | structured_llm

    response = await chain.ainvoke(state)

    return {
        "draft_title": response.title,
        "draft_content": response.content,
    }


async def research_node(state: BlogState) -> dict[str, str | list[str]]:
    llm = get_llm()
    search = get_search_tool()

    llm_with_tools = llm.bind_tools([search])

    messages = research_prompt.invoke(state).to_messages()

    max_searches = 2
    search_count = 0

    sources: set[str] = set()
    research_data: list[dict] = []

    while search_count < max_searches:
        response = await llm_with_tools.ainvoke(messages)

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
            tool_response = await search.ainvoke(
                {**tool_call, "args": {"query": tool_call["args"]["query"]}}
            )

            messages.append(tool_response)

            if tool_response.status != "success":
                continue

            try:
                search_data = json.loads(tool_response.content)
            except json.JSONDecodeError, TypeError:
                continue

            if isinstance(search_data, dict):
                for result in search_data.get("results", []):
                    if result.get("url") and result.get("content"):
                        sources.add(result["url"])
                        research_data.append(result)

    if not research_data:
        raise RuntimeError("No usable research results were retrieved")

    # Generate structured research summary
    structured_llm = llm.with_structured_output(ResearchOutput)

    chain = research_summary_prompt | structured_llm

    summary = await chain.ainvoke(
        {
            "topic": state["topic"],
            "audience": state["audience"],
            "research_data": json.dumps(research_data),
        }
    )

    return {
        "research": summary.research,
        "sources": sorted(sources),
    }


async def editor_node(state: BlogState) -> dict[str, str]:
    llm = get_llm()

    structured_llm = llm.with_structured_output(BlogOutput)

    chain = editor_prompt | structured_llm

    response = await chain.ainvoke(state)

    return {
        "draft_title": response.title,
        "draft_content": response.content,
    }
