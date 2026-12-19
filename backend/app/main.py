from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import Base, SessionLocal, engine
from .routers import auth, books, members, memberships, progress, scanner, settings as settings_router
from .services.bootstrap import seed_defaults


def create_app(*, init_db_on_startup: bool = True) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if init_db_on_startup:
            Base.metadata.create_all(bind=engine)
            db = SessionLocal()
            try:
                seed_defaults(db)
            finally:
                db.close()
        yield

    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="ReadingLife backend API: members, memberships, accurate reading progress, physical book scanner & cloud AI.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"^(http://(localhost|127\.0\.0\.1)(:\d+)?|tauri://localhost|https://tauri\.localhost)$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    storage = settings.storage_path
    app.mount("/media", StaticFiles(directory=str(storage)), name="media")

    app.include_router(auth.router)
    app.include_router(members.router)
    app.include_router(memberships.router)
    app.include_router(books.router)
    app.include_router(progress.router)
    app.include_router(scanner.router)
    app.include_router(settings_router.router)

    @app.get("/api/health")
    def health():
        return {"status": "ok", "service": settings.app_name}

    return app


app = create_app()
