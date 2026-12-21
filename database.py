import logging

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from config import settings


class DatabasePoolLogFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        # The pool libraries can log driver exception text before callers see it.
        if record.levelno < logging.WARNING:
            return False
        error = record.exc_info[1] if record.exc_info else None
        if error is None and isinstance(record.args, tuple):
            error = next(
                (arg for arg in record.args if isinstance(arg, Exception)), None
            )
        record.msg = "Database pool warning or error (%s)"
        record.args = (type(error).__name__ if error is not None else record.name,)
        record.exc_info = record.exc_text = record.stack_info = None
        return True


for pool_logger in (
    "psycopg.pool",
    "sqlalchemy.pool.impl.AsyncAdaptedQueuePool",
    "sqlalchemy.pool.impl.NullPool",
):
    logging.getLogger(pool_logger).addFilter(DatabasePoolLogFilter())


try:
    engine = create_async_engine(
        settings.database_url.get_secret_value(), hide_parameters=True
    )
except Exception as exc:
    raise RuntimeError(
        f"Could not initialize the database engine ({type(exc).__name__})"
    ) from None

AsyncSessionLocal = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
