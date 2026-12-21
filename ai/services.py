import logging

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_tavily import TavilySearch

from config import settings

logger = logging.getLogger(__name__)


def get_llm() -> ChatGoogleGenerativeAI:
    if not settings.google_api_key:
        raise ValueError("Google API key is missing")

    try:
        return ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            api_key=settings.google_api_key,
            vertexai=False,
        )
    except Exception as exc:
        raise RuntimeError(
            f"Gemini client initialization failed ({type(exc).__name__})"
        ) from None


def get_search_tool() -> TavilySearch:
    if not settings.tavily_api_key:
        raise ValueError("Tavily API key is missing")

    try:
        return TavilySearch(
            tavily_api_key=settings.tavily_api_key.get_secret_value(),
            max_results=3,
            search_depth="basic",
            include_raw_content=False,
        )
    except Exception as exc:
        raise RuntimeError(
            f"Tavily client initialization failed ({type(exc).__name__})"
        ) from None


async def invoke_gemini(runnable, inputs):
    try:
        return await runnable.ainvoke(inputs)
    except Exception as exc:
        logger.warning("Gemini request failed (%s)", type(exc).__name__)
        raise RuntimeError("Gemini request failed") from None
