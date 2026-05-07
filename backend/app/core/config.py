from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    GOOGLE_API_KEY: str = ""

    class Config:
        env_file = ".env" if os.path.exists(".env") else "../.env"
        extra = "ignore"

settings = Settings()
