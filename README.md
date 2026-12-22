# Post.exe

An AI-powered blogging platform that combines blogging with agentic AI-assisted content creation.

Built with FastAPI, LangGraph and PostgreSQL, and deployed on Google Cloud Run.

**[Live Demo](https://blog-service-174583147733.australia-southeast1.run.app/)** · **[API Documentation](https://blog-service-174583147733.australia-southeast1.run.app/docs)**

## What it does

- Write and publish posts manually or generate content using an AI-assisted writing workflow.
- Research topics using real-world web sources and generate structured blog drafts.
- Review, revise and approve research and drafts through human-in-the-loop interactions.
- Resume interrupted AI sessions using persistent PostgreSQL checkpointing.
- Manage posts and profiles with JWT authentication, ownership checks, password recovery and AWS S3 profile image storage.
- Browse a paginated feed with Markdown support and light, dark and system themes.

## AI writing workflow

```mermaid
flowchart TD
    A[Configure Blog] --> B[AI Research]
    B --> C{Research Review}
    C -->|Revise| B
    C -->|Approve| D[Generate Draft]
    C -->|Cancel| X[Cancelled]
    D --> E{Draft Review}
    E -->|Revise| F[AI Editor]
    F --> E
    E -->|Cancel| X
    E -->|Accept| G[Manual Editor]
    G --> H[Publish Post]
```

1. **Configure** — Enter a topic, tone, target audience and word count.
2. **Research** — Gather relevant information and sources using Tavily.
3. **Review research** — Approve the findings, request revisions or cancel generation.
4. **Generate draft** — Create a blog post based on the approved research.
5. **Review draft** — Request revisions or accept the generated content.
6. **Edit and publish** — Make final changes and publish when ready.

The AI never publishes automatically. The user retains control over the final content.

LangGraph persists workflow state in PostgreSQL, allowing generation sessions to pause and resume across requests.

In the same browser tab, signed-in users can recover their AI sessions and local editor changes after refreshing the page. Recovery retrieves the latest workflow state without automatically replaying previous review decisions or publish requests.

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | Python, FastAPI, Pydantic |
| Generative AI | LangChain, LangGraph, Gemini |
| Web research | Tavily |
| Database | PostgreSQL, SQLAlchemy, Alembic |
| Authentication | JWT, Argon2 |
| Frontend | Jinja2, Bootstrap, Vanilla JavaScript |
| Markdown | markdown-it, DOMPurify |
| Object storage | AWS S3 |
| Cloud database | Neon PostgreSQL |
| Deployment | Docker, Google Cloud Run |
| Cloud tooling | Cloud Build, Artifact Registry, Secret Manager |
| Development & testing | uv, Pytest, HTTPX |

## Architecture

```mermaid
flowchart LR
    U[User] --> UI[Jinja2 / JavaScript]
    UI --> API[FastAPI]

    API --> DB[(PostgreSQL)]
    API --> S3[AWS S3]
    API --> LG[LangGraph]

    LG --> LLM[Gemini]
    LG --> T[Tavily]
    LG <--> CP[(PostgreSQL Checkpoints)]
```

The application uses PostgreSQL for both traditional blog data and AI workflow persistence.

SQLAlchemy manages application data, while LangGraph's PostgreSQL checkpointer manages AI generation state.

Markdown content is stored as text and rendered using locally vendored markdown-it and DOMPurify libraries, with sanitization and safe link handling.

## Local development

Clone the repository and install dependencies:

```bash
git clone https://github.com/blakhujani20/FastAPI-Blog.git
cd FastAPI-Blog
uv sync
```

Create a `.env` file using the settings defined in `config.py`.

Configure a development PostgreSQL database and the required application credentials. Use a separate database for local development rather than your production database.

Apply database migrations:

```bash
uv run alembic upgrade head
```

### Enable AI generation

Configure the following environment variables:

- `GOOGLE_API_KEY`
- `TAVILY_API_KEY`
- `CHECKPOINT_DATABASE_URL`
- `GEMINI_MODEL` (optional — uses the configured default)

Initialize the LangGraph checkpoint tables once using your development database:

```bash
uv run python -c "
from config import settings
from langgraph.checkpoint.postgres import PostgresSaver
with PostgresSaver.from_conn_string(settings.checkpoint_database_url.get_secret_value()) as saver:
    saver.setup()
"
```

### Run the application

```bash
uv run fastapi dev main.py
```

On Windows, if Psycopg encounters an asyncio event loop compatibility issue:

```bash
uv run uvicorn main:app --loop asyncio:SelectorEventLoop
```

- Application: http://localhost:8000
- API documentation: http://localhost:8000/docs

### Run tests

Configure an isolated test database before running:

```bash
uv run pytest -v
```

## Production deployment

Post.exe is containerized using Docker and deployed on Google Cloud Run.

- **Cloud Build** — Builds the container image.
- **Artifact Registry** — Stores versioned Docker images.
- **Cloud Run** — Hosts and scales the application.
- **Neon PostgreSQL** — Stores application data and LangGraph checkpoints.
- **AWS S3** — Stores user profile images.
- **Secret Manager** — Manages production AI credentials and the checkpoint database connection.

New application revisions can be deployed and tested before switching production traffic, allowing controlled rollouts and rollbacks.

## Security

- JWT-based authentication and resource ownership validation.
- Authenticated AI generation endpoints.
- AI session ownership and concurrency protection.
- Environment-based credential management.
- Sanitized application errors and logs.
- Safe Markdown rendering with DOMPurify.

Never commit `.env` files or actual credentials.

---

Built by **[Bhavesh Lakhujani](https://github.com/blakhujani20)**.