from sqlmodel import SQLModel, create_engine, Session
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL, echo=False)


def init_db():
    """Tạo tất cả bảng (dùng khi không có init.sql)."""
    SQLModel.metadata.create_all(engine)


def get_session():
    """Dependency để inject DB session vào các endpoint."""
    with Session(engine) as session:
        yield session
