from pydantic import SecretStr, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict, SettingsError


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", hide_input_in_errors=True
    )

    database_url: SecretStr

    secret_key: SecretStr
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # S3 Configuration
    s3_bucket_name: str
    s3_region: str = "ap-southeast-2"
    s3_access_key_id: SecretStr | None = None
    s3_secret_access_key: SecretStr | None = None
    s3_endpoint_url: SecretStr | None = None

    max_upload_size_bytes: int = 5 * 1024 * 1024

    posts_per_page: int = 5

    reset_token_expire_minutes: int = 60

    mail_server: str = "localhost"

    mail_port: int = 587
    mail_username: SecretStr = SecretStr("")
    mail_password: SecretStr = SecretStr("")
    mail_from: str = "noreply@example.com"
    mail_use_tls: bool = True

    frontend_url: str = "http://localhost:8000"

    # blog generation Ai setting configuration
    google_api_key: SecretStr | None = None
    tavily_api_key: SecretStr | None = None
    gemini_model: str = "gemini-3.5-flash-lite"

    # LangGraph checkpoint configuration
    checkpoint_database_url: SecretStr | None = None


try:
    settings = Settings()
except ValidationError as exc:
    invalid_fields = sorted(
        {
            error["loc"][0]
            for error in exc.errors(include_input=False, include_context=False)
            if error["loc"] and error["loc"][0] in Settings.model_fields
        }
    )
    details = ", ".join(invalid_fields) or "check the configured setting names"
    raise RuntimeError(f"Invalid application settings ({details})") from None
except SettingsError as exc:
    raise RuntimeError(
        f"Could not load application settings ({type(exc).__name__})"
    ) from None
