from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta, timezone
from typing import List, Dict
from uuid import UUID
import collections

from ..database import get_db
from ..models import Event, Registration, Ticket, User
from ..schemas import OrganizerAnalytics, RevenueDataPoint, DailyBookingsDataPoint
from ..auth import get_current_organizer

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("/", response_model=OrganizerAnalytics)
def get_organizer_dashboard_metrics(
    current_organizer: User = Depends(get_current_organizer),
    db: Session = Depends(get_db)
):
    """
    Computes comprehensive analytics and metrics for the logged-in organizer.
    Builds data structures to feed visual frontend charts.
    """
    # 1. Total events created by this organizer
    organizer_events = db.query(Event).filter(Event.organizer_id == current_organizer.id).all()
    total_events = len(organizer_events)
    
    event_ids = [e.id for e in organizer_events]
    upcoming_events_count = sum(1 for e in organizer_events if e.date >= datetime.now(timezone.utc))
    
    if not event_ids:
        # Return empty metrics if the organizer hasn't created any events
        return OrganizerAnalytics(
            total_events=0,
            total_tickets_sold=0,
            total_revenue=0.0,
            average_attendance_rate=0.0,
            revenue_chart=[],
            bookings_chart=[],
            upcoming_events_count=0
        )
        
    # 2. Total tickets sold and revenue
    registrations = db.query(Registration)\
        .filter(Registration.event_id.in_(event_ids), Registration.status == "confirmed")\
        .all()
        
    total_tickets_sold = sum(r.quantity for r in registrations)
    total_revenue = float(sum(r.total_price for r in registrations))
    
    # 3. Attendance Rate
    # Find all tickets belonging to this organizer's registrations
    reg_ids = [r.id for r in registrations]
    
    total_tickets_issued = 0
    total_checked_in = 0
    
    if reg_ids:
        total_tickets_issued = db.query(Ticket)\
            .filter(Ticket.registration_id.in_(reg_ids))\
            .count()
            
        total_checked_in = db.query(Ticket)\
            .filter(Ticket.registration_id.in_(reg_ids), Ticket.status == "checked_in")\
            .count()
            
    average_attendance_rate = 0.0
    if total_tickets_issued > 0:
        average_attendance_rate = float(total_checked_in) / float(total_tickets_issued) * 100
        
    # 4. Daily Bookings Chart (Last 15 days)
    # Generate placeholders for the last 15 days
    today = datetime.utcnow().date()
    days_list = [today - timedelta(days=i) for i in range(14, -1, -1)]
    daily_bookings_dict = {d.strftime("%Y-%m-%d"): 0 for d in days_list}
    
    # Sum booking counts for each day
    for reg in registrations:
        reg_date_str = reg.created_at.date().strftime("%Y-%m-%d")
        if reg_date_str in daily_bookings_dict:
            daily_bookings_dict[reg_date_str] += reg.quantity
            
    bookings_chart = [
        DailyBookingsDataPoint(label=datetime.strptime(k, "%Y-%m-%d").strftime("%b %d"), value=v)
        for k, v in daily_bookings_dict.items()
    ]
    
    # 5. Monthly Revenue Chart (Last 6 months)
    # Generate placeholders for the last 6 months
    # E.g. Dec, Jan, Feb, Mar, Apr, May
    months_list = []
    current_date = datetime.utcnow()
    for i in range(5, -1, -1):
        # Subtract months
        year = current_date.year
        month = current_date.month - i
        while month <= 0:
            month += 12
            year -= 1
        m_date = datetime(year, month, 1)
        months_list.append(m_date.strftime("%b %Y"))
        
    monthly_revenue_dict = {m: 0.0 for m in months_list}
    
    # Sum monthly revenues
    for reg in registrations:
        reg_month_str = reg.created_at.strftime("%b %Y")
        if reg_month_str in monthly_revenue_dict:
            monthly_revenue_dict[reg_month_str] += float(reg.total_price)
            
    revenue_chart = [
        RevenueDataPoint(label=k, value=round(v, 2))
        for k, v in monthly_revenue_dict.items()
    ]
    
    return OrganizerAnalytics(
        total_events=total_events,
        total_tickets_sold=total_tickets_sold,
        total_revenue=round(total_revenue, 2),
        average_attendance_rate=round(average_attendance_rate, 2),
        revenue_chart=revenue_chart,
        bookings_chart=bookings_chart,
        upcoming_events_count=upcoming_events_count
    )


@router.get("/events/{event_id}/attendees", response_model=List[Dict])
def get_event_attendees_list(
    event_id: UUID,
    current_organizer: User = Depends(get_current_organizer),
    db: Session = Depends(get_db)
):
    """
    Fetches the attendee list for a specific event.
    Restricted to the event's creator.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found.")
        
    if event.organizer_id != current_organizer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view attendee details for this event."
        )
        
    registrations = db.query(Registration)\
        .filter(Registration.event_id == event_id, Registration.status == "confirmed")\
        .all()
        
    attendees = []
    for reg in registrations:
        # Load user
        user = db.query(User).filter(User.id == reg.user_id).first()
        if not user:
            continue
            
        for ticket in reg.tickets:
            attendees.append({
                "ticket_id": ticket.id,
                "ticket_code": ticket.ticket_code,
                "ticket_tier": reg.ticket_tier,
                "status": ticket.status,
                "full_name": user.full_name,
                "email": user.email,
                "registered_at": reg.created_at
            })
            
    # Sort attendees by registration date descending
    attendees.sort(key=lambda x: x["registered_at"], reverse=True)
    return attendees
