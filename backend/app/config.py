import logging
import secrets
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)

# Placeholder values that must never be used as a real signing secret.
_PLACEHOLDER_SECRETS = {
    "",
    "CHANGE_ME_GENERATE_A_LONG_RANDOM_SECRET",
    "change-me-to-a-long-random-secret-key",
    "readinglife-dev-secret-change-in-production-32bytes",
}
_MIN_SECRET_LENGTH = 32


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ReadingLife Study API"
    # "development" | "test" | "production". In production a strong JWT_SECRET_KEY is required.
    app_env: str = "development"

    # Full SQLAlchemy URL, normally provided via DATABASE_URL in backend/.env.
    # The fallback below intentionally contains no password.
    database_url: str = "postgresql+psycopg://readinglife@localhost:5432/readinglife"

    # Loaded from JWT_SECRET_KEY. Never hardcode a real secret here.
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    storage_dir: str = "./storage"

    # Initial admin account. The password is read from DEFAULT_ADMIN_PASSWORD in .env.
    # If it is empty, no admin account is seeded.
    default_admin_email: str = "admin@readinglife.local"
    default_admin_username: str = "admin"
    default_admin_name: str = "Library Administrator"
    default_admin_password: str = ""

    ai_provider: str = "openai"
    openai_api_key: str = ""
    gemini_api_key: str = ""
    replicate_api_key: str = ""

    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:1420,tauri://localhost,https://tauri.localhost"
    )

    @model_validator(mode="after")
    def _resolve_jwt_secret(self) -> "Settings":
        secret = (self.jwt_secret_key or "").strip()
        is_production = self.app_env.strip().lower() in {"production", "prod"}
        weak = secret in _PLACEHOLDER_SECRETS
        if is_production and (weak or len(secret) < _MIN_SECRET_LENGTH):
            raise ValueError(
                "JWT_SECRET_KEY must be set to a long random secret (at least "
                f"{_MIN_SECRET_LENGTH} characters) when APP_ENV=production. "
                "Generate one with: python -c \"import secrets; print(secrets.token_urlsafe(48))\""
            )
        if weak:
            # Development/test only: random per-process secret (tokens reset on restart).
            self.jwt_secret_key = secrets.token_urlsafe(48)
            logger.warning(
                "JWT_SECRET_KEY is not set (or is a placeholder); using a random ephemeral "
                "secret for this process. Set JWT_SECRET_KEY in backend/.env for persistent logins."
            )
        elif len(secret) < _MIN_SECRET_LENGTH:
            logger.warning("JWT_SECRET_KEY is shorter than %d characters; use a longer secret.", _MIN_SECRET_LENGTH)
        return self

    @property
    def storage_path(self) -> Path:
        p = Path(self.storage_dir).resolve()
        p.mkdir(parents=True, exist_ok=True)
        for sub in ("books", "covers", "scans/raw", "scans/enhanced"):
            (p / sub).mkdir(parents=True, exist_ok=True)
        return p

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
