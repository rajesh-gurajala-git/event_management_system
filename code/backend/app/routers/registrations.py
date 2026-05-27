import random
import string
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from uuid import UUID
from datetime import datetime

from ..database import get_db
from ..models import Event, Registration, Ticket, User
from ..schemas import RegistrationCreate, RegistrationResponse, TicketVerifyRequest, TicketVerifyResponse
from ..auth import get_current_user, get_current_organizer

router = APIRouter(prefix="/api/registrations", tags=["Registrations"])

def generate_ticket_code(event_title: str) -> str:
    """Generates a stylish, human-readable unique ticket verification code."""
    # Take first 3 letters of event title, capitalized, sanitizing non-alphanumeric
    prefix = "".join(c for c in event_title if c.isalnum()).upper()[:3]
    if not prefix:
        prefix = "EVT"
        
    # Generate 5 random alphanumeric characters
    rand1 = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
    rand2 = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
    
    return f"{prefix}-{rand1}-{rand2}"

@router.post("/", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
def register_for_event(
    reg_in: RegistrationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Registers the logged-in user for an event.
    Verifies that capacity limits are respected, computes price based on tier, and generates custom tickets.
    """
    # Fetch event
    event = db.query(Event).filter(Event.id == reg_in.event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found."
        )
        
    # Calculate current capacity
    registered_sum = db.query(func.sum(Registration.quantity))\
        .filter(Registration.event_id == event.id, Registration.status == "confirmed")\
        .scalar() or 0
        
    if registered_sum + reg_in.quantity > event.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Sold Out! Only {max(0, event.capacity - registered_sum)} seats available."
        )
        
    # Determine unit price based on tier
    ticket_tier = reg_in.ticket_tier.lower()
    if ticket_tier == "vip":
        unit_price = event.vip_ticket_price
    else:
        unit_price = event.ticket_price
        
    total_price = unit_price * reg_in.quantity
    
    # Create the registration record
    new_reg = Registration(
        event_id=event.id,
        user_id=current_user.id,
        ticket_tier=ticket_tier,
        quantity=reg_in.quantity,
        total_price=total_price,
        status="confirmed"
    )
    
    db.add(new_reg)
    db.commit()
    db.refresh(new_reg)
    
    # Generate unique tickets
    tickets_list = []
    for _ in range(reg_in.quantity):
        unique_code = generate_ticket_code(event.title)
        
        # Ensure collision safety
        while db.query(Ticket).filter(Ticket.ticket_code == unique_code).first():
            unique_code = generate_ticket_code(event.title)
            
        ticket = Ticket(
            registration_id=new_reg.id,
            ticket_code=unique_code,
            status="valid"
        )
        db.add(ticket)
        tickets_list.append(ticket)
        
    db.commit()
    
    # Return enriched response
    return RegistrationResponse(
        id=new_reg.id,
        event_id=new_reg.event_id,
        user_id=new_reg.user_id,
        ticket_tier=new_reg.ticket_tier,
        quantity=new_reg.quantity,
        total_price=new_reg.total_price,
        status=new_reg.status,
        created_at=new_reg.created_at,
        event_title=event.title,
        event_date=event.date,
        event_venue=event.venue,
        tickets=tickets_list
    )


@router.get("/my", response_model=List[RegistrationResponse])
def get_my_registrations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Fetches the registration portfolio (ticket list) for the authenticated attendee.
    Includes fully populated event metadata and ticket codes.
    """
    registrations = db.query(Registration)\
        .filter(Registration.user_id == current_user.id)\
        .order_by(Registration.created_at.desc())\
        .all()
        
    enriched_regs = []
    for reg in registrations:
        # Load associated event
        event = db.query(Event).filter(Event.id == reg.event_id).first()
        if not event:
            continue
            
        enriched_regs.append(
            RegistrationResponse(
                id=reg.id,
                event_id=reg.event_id,
                user_id=reg.user_id,
                ticket_tier=reg.ticket_tier,
                quantity=reg.quantity,
                total_price=reg.total_price,
                status=reg.status,
                created_at=reg.created_at,
                event_title=event.title,
                event_date=event.date,
                event_venue=event.venue,
                tickets=reg.tickets
            )
        )
    return enriched_regs


@router.post("/verify", response_model=TicketVerifyResponse)
def verify_ticket(
    payload: TicketVerifyRequest,
    current_organizer: User = Depends(get_current_organizer),
    db: Session = Depends(get_db)
):
    """
    Validates a ticket code and marks the attendee as Checked In.
    Restricted to organizers. The organizer must own the event for which the ticket was bought.
    """
    # Find ticket
    ticket = db.query(Ticket).filter(Ticket.ticket_code == payload.ticket_code).first()
    if not ticket:
        return TicketVerifyResponse(
            success=False,
            message="Invalid ticket code. Ticket does not exist.",
            ticket_code=payload.ticket_code
        )
        
    # Get associated registration
    registration = db.query(Registration).filter(Registration.id == ticket.registration_id).first()
    if not registration or registration.status == "cancelled":
        return TicketVerifyResponse(
            success=False,
            message="This ticket belongs to a cancelled registration.",
            ticket_code=payload.ticket_code
        )
        
    # Get associated event
    event = db.query(Event).filter(Event.id == registration.event_id).first()
    if not event:
        return TicketVerifyResponse(
            success=False,
            message="Event associated with this ticket no longer exists.",
            ticket_code=payload.ticket_code
        )
        
    # Security check: Does the checking-in organizer own this event?
    if event.organizer_id != current_organizer.id:
        return TicketVerifyResponse(
            success=False,
            message="Unauthorized. You can only check in attendees for your own events.",
            ticket_code=payload.ticket_code
        )
        
    # Check ticket status
    if ticket.status == "checked_in":
        attendee = db.query(User).filter(User.id == registration.user_id).first()
        return TicketVerifyResponse(
            success=False,
            message=f"Already Checked In! (Checked in previously).",
            ticket_code=payload.ticket_code,
            status=ticket.status,
            attendee_name=attendee.full_name if attendee else "Unknown",
            event_title=event.title,
            ticket_tier=registration.ticket_tier
        )
        
    if ticket.status == "cancelled":
        return TicketVerifyResponse(
            success=False,
            message="This ticket has been cancelled.",
            ticket_code=payload.ticket_code
        )
        
    # Successfully check in
    ticket.status = "checked_in"
    db.commit()
    
    # Retrieve attendee name
    attendee = db.query(User).filter(User.id == registration.user_id).first()
    
    return TicketVerifyResponse(
        success=True,
        message="Check-in Successful! Ticket marked as checked in.",
        ticket_code=ticket.ticket_code,
        status=ticket.status,
        attendee_name=attendee.full_name if attendee else "Attendee",
        event_title=event.title,
        ticket_tier=registration.ticket_tier
    )
