# Post.exe

Post.exe is a FastAPI blogging application with an optional agentic writing workflow. The AI feature is available on the development branch and has yet to be deployed to production.

## What it does

- Write and publish posts manually or use AI to generate a draft. Markdown is supported in published articles and AI previews.
- Manage posts and profiles with JWT authentication, ownership checks, password recovery, and AWS S3 profile image storage.
- Browse a paginated feed and author pages with light and dark themes.

## AI writing workflow

1. **Configure** the topic, tone, audience, and target word count.
2. **Review research** gathered with Tavily. Add feedback to revise it, approve it to generate a draft, or cancel.
3. **Review the draft** and request revisions or accept it into the manual editor.
4. **Edit and publish** when ready. Acceptance opens the editor. Publishing is a separate action.

LangGraph checkpoints generation in PostgreSQL. In the same browser tab, the signed-in owner can choose **Resume AI Session** to retrieve the current workflow state and recover local feedback or editor changes. Recovery checks status without resending decisions or publish requests. Explicit logout clears the local recovery record.

## Stack

- **API and data** — Python, FastAPI, Pydantic, SQLAlchemy, PostgreSQL, Alembic
- **AI** — LangChain, LangGraph, Gemini, Tavily, PostgreSQL checkpointing
- **Frontend** — Jinja2, Bootstrap, vanilla JavaScript, markdown-it, DOMPurify
- **Tooling** — uv, Docker, Pytest, HTTPX

The browser ships markdown-it 15.0.3 and DOMPurify 3.5.1 from `static/vendor/` alongside their license notices. The editor and database retain Markdown as text.

## Local development

```bash
git clone https://github.com/blakhujani20/FastAPI-Blog.git
cd FastAPI-Blog
uv sync
```

Create a `.env` with the settings defined in `config.py`. Configure PostgreSQL, Gemini, and Tavily to try AI generation.

```bash
uv run alembic upgrade head
uv run fastapi dev main.py
```

Configure an isolated test database before running `uv run pytest -v`.

Built by [Bhavesh Lakhujani](https://github.com/blakhujani20), following [Corey Schafer's FastAPI tutorial](https://www.youtube.com/playlist?list=PL-osiE80TeTsak-c-QsVeg0YYG_0TeyXI).
