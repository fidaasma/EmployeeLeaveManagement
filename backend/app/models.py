from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Date,
    DateTime,
    ForeignKey
)
from sqlalchemy.orm import relationship
from .database import Base
from datetime import datetime


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    email = Column(String(100), unique=True)
    password_hash = Column(String(255))
    role = Column(String(20), default="employee")
    reset_token = Column(String(255), nullable=True)
    reset_token_expiry = Column(DateTime, nullable=True)
    department = Column(String(100),nullable=True)
    leaves = relationship("Leave",back_populates="user")
    
class Leave(Base):
    __tablename__ = "leaves"
    id = Column(
        Integer,
        primary_key=True,
        index=True
    )
    user_id = Column(
    Integer,
    ForeignKey("users.id"),
    nullable=False
)
    leave_type = Column(String(50))
    duration_type = Column(String(20))
    half_day_session = Column(
        String(10),
        nullable=True
    )
    start_date = Column(Date)
    end_date = Column(Date)
    leave_count = Column(Float)
    reason = Column(
        String(500),
        nullable=True
    )
    document_title = Column(
        String(500),
        nullable=True
    )
    document_path = Column(
        String(255),
        nullable=True
    )
    status = Column(
        String(20),
        default="Pending"
    )
    manager_comment = Column(
        String(500),
        nullable=True
    )
    cancellation_reason = Column(
        String(500),
        nullable=True
    )
    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )
    user = relationship(
        "User",
        back_populates="leaves"
    )

    manager_comment = Column(
    String(255),
    nullable=True
)
    document_path = Column(
    String(255),
    nullable=True
)