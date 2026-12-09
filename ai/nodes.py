from ai.services import get_llm
from ai.schemas import BlogOutput
from ai.prompts import writer_prompt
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
