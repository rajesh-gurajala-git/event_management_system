from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime
from typing import List, Optional
from decimal import Decimal
from uuid import UUID

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str = "attendee"  # "attendee" or "organizer"

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


# Event Schemas
class EventBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: Optional[str] = None
    date: datetime
    venue: str
    is_virtual: bool = False
    category: str
    banner_url: Optional[str] = None
    capacity: int = Field(..., gt=0)
    ticket_price: Decimal = Field(default=Decimal("0.00"), ge=0)
    vip_ticket_price: Decimal = Field(default=Decimal("0.00"), ge=0)

class EventCreate(EventBase):
    pass

class EventResponse(EventBase):
    id: UUID
    organizer_id: UUID
    created_at: datetime
    registered_count: int = 0
    available_seats: int = 0

    model_config = ConfigDict(from_attributes=True)


# Registration & Ticket Schemas
class RegistrationCreate(BaseModel):
    event_id: UUID
    ticket_tier: str = "general"  # "general" or "vip"
    quantity: int = Field(default=1, ge=1)

class TicketResponse(BaseModel):
    id: UUID
    ticket_code: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class RegistrationResponse(BaseModel):
    id: UUID
    event_id: UUID
    user_id: UUID
    ticket_tier: str
    quantity: int
    total_price: Decimal
    status: str
    created_at: datetime
    event_title: str
    event_date: datetime
    event_venue: str
    tickets: List[TicketResponse] = []

    model_config = ConfigDict(from_attributes=True)


# Ticket Verification
class TicketVerifyRequest(BaseModel):
    ticket_code: str

class TicketVerifyResponse(BaseModel):
    success: bool
    message: str
    ticket_code: str
    status: Optional[str] = None
    attendee_name: Optional[str] = None
    event_title: Optional[str] = None
    ticket_tier: Optional[str] = None


# Analytics Schemas
class RevenueDataPoint(BaseModel):
    label: str  # Month/Date name
    value: float

class DailyBookingsDataPoint(BaseModel):
    label: str  # Date string
    value: int

class OrganizerAnalytics(BaseModel):
    total_events: int
    total_tickets_sold: int
    total_revenue: float
    average_attendance_rate: float
    revenue_chart: List[RevenueDataPoint] = []
    bookings_chart: List[DailyBookingsDataPoint] = []
    upcoming_events_count: int


class RoomCreate(BaseModel):
    name: str


class RoomResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class MessageCreate(BaseModel):
    username: str
    content: str
    room_id: int


class MessageResponse(BaseModel):
    id: int
    username: str
    content: str
    room_id: int
    created_at: datetime

    class Config:
        from_attributes = True