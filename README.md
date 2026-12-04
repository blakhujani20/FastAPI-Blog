# FastAPI Blog

A full-stack blogging application built with FastAPI, PostgreSQL, and SQLAlchemy. Containerized with Docker and deployed on Google Cloud Run.

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

[Live Demo](https://blog-service-174583147733.australia-southeast1.run.app/) · [API Documentation](https://blog-service-174583147733.australia-southeast1.run.app/docs)

## Features

- JWT authentication and password recovery
- Blog CRUD with ownership-based authorization
- User profiles and image processing
- AWS S3 image storage
- Database migrations and pagination
- API testing with Pytest and HTTPX
- Dockerized serverless deployment

## Stack

**Backend** — Python, FastAPI, SQLAlchemy, Pydantic, Alembic  
**Frontend** — Jinja2, HTML, CSS, JavaScript  
**Database** — PostgreSQL (Neon)  
**Infrastructure** — Docker, Google Cloud Run, AWS S3  
**Tooling** — uv, Pytest, Git

## Architecture

```mermaid
flowchart LR
    User -->|HTTPS| CloudRun[Cloud Run]
    CloudRun --> Neon[(Neon PostgreSQL)]
    CloudRun --> S3[AWS S3]
    CloudBuild[Cloud Build] --> Registry[Artifact Registry]
    Registry --> CloudRun
```

## Local development

```bash
git clone https://github.com/blakhujani20/FastAPI-Blog.git
cd FastAPI-Blog
uv sync
```

Create a `.env` file with the required settings defined in `config.py`.

```bash
uv run alembic upgrade head
uv run fastapi dev main.py
```

## Docker

```bash
docker build -t blogapp .
docker run -p 8080:8080 --env-file .env blogapp
```

## Testing

Configure an isolated test database before running:

```bash
uv run pytest -v
```

---

Built by [Bhavesh Lakhujani](https://github.com/blakhujani20), following [Corey Schafer's FastAPI series](https://www.youtube.com/playlist?list=PL-osiE80TeTsak-c-QsVeg0YYG_0TeyXI).
