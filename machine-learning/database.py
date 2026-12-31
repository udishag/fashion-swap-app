"""Local MySQL connection for the legacy training script on master."""
import os

from sqlalchemy import create_engine
from sqlalchemy.engine import URL

if not os.getenv("DB_PASSWORD"):
    raise RuntimeError("Set DB_PASSWORD in the training process environment.")

DATABASE_URL = URL.create(
    "mysql+pymysql",
    username=os.getenv("DB_USER", "root"),
    password=os.environ["DB_PASSWORD"],
    host=os.getenv("DB_HOST", "localhost"),
    port=int(os.getenv("DB_PORT", "3306")),
    database=os.getenv("DB_NAME", "fashiondb"),
)
ENGINE = create_engine(DATABASE_URL)
