import uuid
from sqlalchemy import Column, String, Integer, Numeric, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="attendee")  # "attendee" or "organizer"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    events = relationship("Event", back_populates="organizer", cascade="all, delete-orphan")
    registrations = relationship("Registration", back_populates="user", cascade="all, delete-orphan")


class Event(Base):
    __tablename__ = "events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    description = Column(String, nullable=True)
    date = Column(DateTime(timezone=True), nullable=False)
    venue = Column(String(255), nullable=False)
    is_virtual = Column(Boolean, default=False, nullable=False)
    category = Column(String(100), nullable=False)  # e.g., "Tech", "Music", "Art", "Business", "Sports"
    banner_url = Column(String, nullable=True)
    capacity = Column(Integer, nullable=False)
    ticket_price = Column(Numeric(10, 2), default=0.00, nullable=False)
    vip_ticket_price = Column(Numeric(10, 2), default=0.00, nullable=False)
    organizer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    organizer = relationship("User", back_populates="events")
    registrations = relationship("Registration", back_populates="event", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="room", cascade="all, delete")


class Registration(Base):
    __tablename__ = "registrations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ticket_tier = Column(String(50), nullable=False)  # "general" or "vip"
    quantity = Column(Integer, default=1, nullable=False)
    total_price = Column(Numeric(10, 2), default=0.00, nullable=False)
    status = Column(String(50), default="confirmed", nullable=False)  # "confirmed", "cancelled"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    event = relationship("Event", back_populates="registrations")
    user = relationship("User", back_populates="registrations")
    tickets = relationship("Ticket", back_populates="registration", cascade="all, delete-orphan")


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    registration_id = Column(UUID(as_uuid=True), ForeignKey("registrations.id", ondelete="CASCADE"), nullable=False)
    ticket_code = Column(String(100), unique=True, nullable=False, index=True)
    status = Column(String(50), default="valid", nullable=False)  # "valid", "checked_in", "cancelled"
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    registration = relationship("Registration", back_populates="tickets")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, nullable=False)
    content = Column(String, nullable=False)
    room_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    room = relationship("Event", back_populates="messages")