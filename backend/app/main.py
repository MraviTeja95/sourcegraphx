import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.projects import router as projects_router

app = FastAPI(
    title="SourceGraphX API",
    description="Open-source dependency and impact explorer",
    version="0.1.0",
)

# Allowed origins for CORS: local development + production frontend
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "https://frontend-orcin-nu-85.vercel.app",
]

# Keep the production origin even when a custom FRONTEND_URL is configured.
frontend_url_env = os.getenv("FRONTEND_URL", "")
for origin in frontend_url_env.split(","):
    cleaned = origin.strip().rstrip("/")
    if cleaned and cleaned not in origins:
        origins.append(cleaned)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
    