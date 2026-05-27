from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import List, Optional
from uuid import UUID
from datetime import datetime, timezone

from ..database import get_db
from ..models import Event, Registration, User
from ..schemas import EventCreate, EventResponse
from ..auth import get_current_user, get_current_organizer

router = APIRouter(prefix="/api/events", tags=["Events"])

def get_event_with_counts(db: Session, event_id: UUID) -> Optional[EventResponse]:
    """Helper function to load an event and dynamically calculate registration stats."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        return None
    
    # Calculate sum of registered ticket quantities
    registered_sum = db.query(func.sum(Registration.quantity))\
        .filter(Registration.event_id == event_id, Registration.status == "confirmed")\
        .scalar() or 0
        
    available_seats = max(0, event.capacity - registered_sum)
    
    # Create Response schema structure
    return EventResponse(
        id=event.id,
        title=event.title,
        description=event.description,
        date=event.date,
        venue=event.venue,
        is_virtual=event.is_virtual,
        category=event.category,
        banner_url=event.banner_url,
        capacity=event.capacity,
        ticket_price=event.ticket_price,
        vip_ticket_price=event.vip_ticket_price,
        organizer_id=event.organizer_id,
        created_at=event.created_at,
        registered_count=registered_sum,
        available_seats=available_seats
    )

@router.get("/", response_model=List[EventResponse])
def get_events(
    category: Optional[str] = None,
    search: Optional[str] = None,
    upcoming_only: bool = True,
    organizer_id: Optional[UUID] = None,
    db: Session = Depends(get_db)
):
    """
    Fetches all events based on search, category, and date criteria.
    Dynamically maps seating statistics.
    """
    query = db.query(Event)

    if category and category.lower() != "all":
        query = query.filter(func.lower(Event.category) == category.lower())
        
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Event.title.ilike(search_filter),
                Event.description.ilike(search_filter),
                Event.venue.ilike(search_filter)
            )
        )
        
    if upcoming_only:
        query = query.filter(Event.date >= datetime.now(timezone.utc))
        
    if organizer_id:
        query = query.filter(Event.organizer_id == organizer_id)
        
    # Sort events by date ascending
    events = query.order_by(Event.date.asc()).all()
    
    # Enrich with seat counts
    enriched_events = []
    for event in events:
        # Sum quantities of active registrations
        reg_sum = db.query(func.sum(Registration.quantity))\
            .filter(Registration.event_id == event.id, Registration.status == "confirmed")\
            .scalar() or 0
            
        enriched_events.append(
            EventResponse(
                id=event.id,
                title=event.title,
                description=event.description,
                date=event.date,
                venue=event.venue,
                is_virtual=event.is_virtual,
                category=event.category,
                banner_url=event.banner_url,
                capacity=event.capacity,
                ticket_price=event.ticket_price,
                vip_ticket_price=event.vip_ticket_price,
                organizer_id=event.organizer_id,
                created_at=event.created_at,
                registered_count=reg_sum,
                available_seats=max(0, event.capacity - reg_sum)
            )
        )
    return enriched_events


@router.get("/categories", response_model=List[str])
def get_categories(db: Session = Depends(get_db)):
    """Returns a list of all active categories in existing events."""
    categories = db.query(Event.category).distinct().all()
    categories_list = [c[0] for c in categories if c[0]]
    
    # Always guarantee standard default tags are included in suggestions
    defaults = ["Tech", "Music", "Art", "Business", "Sports", "Entertainment"]
    for d in defaults:
        if d not in categories_list:
            categories_list.append(d)
            
    return sorted(categories_list)


@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: UUID, db: Session = Depends(get_db)):
    """Retrieves detailed information for a single event by ID."""
    event_out = get_event_with_counts(db, event_id)
    if not event_out:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found."
        )
    return event_out


@router.post("/", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(event_in: EventCreate, current_organizer: User = Depends(get_current_organizer), db: Session = Depends(get_db)):
  
    new_event = Event(
        title=event_in.title,
        description=event_in.description,
        date=event_in.date,
        venue=event_in.venue,
        is_virtual=event_in.is_virtual,
        category=event_in.category,
        banner_url=event_in.banner_url,
        capacity=event_in.capacity,
        ticket_price=event_in.ticket_price,
        vip_ticket_price=event_in.vip_ticket_price,
        organizer_id=current_organizer.id
    )
    
    db.add(new_event)
    db.commit()
    db.refresh(new_event)
    
    return get_event_with_counts(db, new_event.id)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: UUID,
    event_in: EventCreate,
    current_organizer: User = Depends(get_current_organizer),
    db: Session = Depends(get_db)
):
    """
    Updates an event. Organizer must be the original creator.
    Throws a 403 error if the organizer tries to edit someone else's event.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")
        
    if event.organizer_id != current_organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to update this event."
        )
        
    # Perform fields updates
    for field, value in event_in.model_dump().items():
        setattr(event, field, value)
        
    db.commit()
    db.refresh(event)
    
    return get_event_with_counts(db, event.id)


@router.delete("/{event_id}", status_code=status.HTTP_200_OK)
def delete_event(
    event_id: UUID,
    current_organizer: User = Depends(get_current_organizer),
    db: Session = Depends(get_db)
):
    """
    Deletes an event. Organizer must be the original creator.
    Cascades and deletes all associated tickets and registrations.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")
        
    if event.organizer_id != current_organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to delete this event."
        )
        
    db.delete(event)
    db.commit()
    
    return {"message": "Event deleted successfully."}
