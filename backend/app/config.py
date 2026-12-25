from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables or .env."""

    app_name: str = "Mehnat AI API"
    app_version: str = "0.1.0"
    sarvam_api_key: str = ""
    sarvam_base_url: str = "https://api.sarvam.ai"
    demo_mode: bool = True
    database_url: str = ""
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_live_sarvam_enabled(self) -> bool:
        """Return True when a Sarvam API key is configured and demo_mode is False."""
        return bool(self.sarvam_api_key.strip()) and not self.demo_mode

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
