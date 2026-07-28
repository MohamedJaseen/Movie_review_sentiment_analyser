import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # JWT Auth settings
    SECRET_KEY: str = "supersecretkeychangeinproduction"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Database settings
    # Default to sqlite relative to backend/
    DATABASE_URL: str = "sqlite:///./app.db"

    # ML Model paths (relative to backend folder or absolute)
    # The pickles are in the workspace root
    MODEL_PATH: str = "../model.pkl"
    SCALER_PATH: str = "../scaler.pkl"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
