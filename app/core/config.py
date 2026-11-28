from urllib.parse import quote_plus
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_ENV: str = "development"
    APP_VERSION: str = "2.1.0"
    SECRET_KEY: str = "troque-esta-chave-secreta-hmac-sha256-em-producao-256bits"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    POSTGRES_USER: str = "flowshield"
    POSTGRES_PASSWORD: str = "flowshield_secret"
    POSTGRES_DB: str = "flowshield_db"
    POSTGRES_HOST: str = "db"
    POSTGRES_PORT: int = 5432

    REDIS_HOST: str = "redis"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0

    PAYSIM_MODEL_PATH: str = "artifacts/xgboost_v1.pkl"
    IEEE_MODEL_PATH: str = "artifacts/xgboost_train_transaction_v1.pkl"
    IEEE_FEATURES_PATH: str = "artifacts/train_transaction_feature_names.pkl"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def async_database_url(self) -> str:
        return (
            f"postgresql+asyncpg://{self.POSTGRES_USER}:{quote_plus(self.POSTGRES_PASSWORD)}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    @property
    def sync_database_url(self) -> str:
        return (
            f"postgresql+psycopg2://{self.POSTGRES_USER}:{quote_plus(self.POSTGRES_PASSWORD)}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )

    @property
    def redis_url(self) -> str:
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"


settings = Settings()