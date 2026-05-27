from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from uuid import UUID

from app.websocket.manager import manager
from app.database import get_db
from app.models import Message, User, Event, Registration

router = APIRouter()


from jose import JWTError, jwt
from app.auth import SECRET_KEY, ALGORITHM

def get_user_from_ws_token(token: str, db: Session):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")

        if not email:
            return None

        user = db.query(User).filter(User.email == email).first()
        return user

    except JWTError:
        return None

def user_can_access_event_chat(db: Session, user: User, event_id: UUID) -> bool:
    """
    Allow access only if:
    1. User is the organizer of the event
    OR
    2. User has a confirmed registration for the event
    """

    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        return False

    # Organizer can access their own event chat
    if event.organizer_id == user.id:
        return True

    # Registered attendee can access event chat
    registration = (
        db.query(Registration)
        .filter(
            Registration.event_id == event_id,
            Registration.user_id == user.id,
            Registration.status == "confirmed"
        )
        .first()
    )

    return registration is not None


@router.websocket("/ws/{event_id}")
async def websocket_event_chat(websocket: WebSocket, event_id: str):
    print("🔥 WS ROUTE HIT:", event_id)
    token = websocket.query_params.get("token")

    if not token:
        await websocket.close(code=1008)
        return

    # Convert event_id string from URL to UUID
    try:
        event_uuid = UUID(event_id)
    except ValueError:
        await websocket.close(code=1008)
        return

    # Manually create DB session for WebSocket
    db_gen = get_db()
    db: Session = next(db_gen)

    try:
#------------------------------------------------------------------------------------------------------------------------------------------------
        # Authenticate user using JWT token
        print("WS EVENT ID:", event_uuid)
        print("WS TOKEN EXISTS:", bool(token))

        current_user = get_user_from_ws_token(token, db)

        print("WS USER:", current_user.email if current_user else None)

        if not current_user:
            print("WS CLOSED: user not found from token")
            await websocket.close(code=1008)
            return

        allowed = user_can_access_event_chat(db, current_user, event_uuid)

        print("WS ALLOWED:", allowed)

        if not allowed:
            print("WS CLOSED: user is not organizer or registered attendee")
            await websocket.close(code=1008)
            return
#------------------------------------------------------------------------------------------------------------------------------------------------------
        # User is authenticated + authorized now
        await manager.connect(str(event_uuid), websocket)

        await manager.broadcast(
            str(event_uuid),
            {
                "type": "online_users",
                "count": manager.get_online_users(str(event_uuid))
            }
        )

        # Optional: send old messages when user joins
        old_messages = (
            db.query(Message)
            .filter(Message.room_id == event_uuid)
            .order_by(Message.created_at.asc())
            .limit(50)
            .all()
        )

        for msg in old_messages:
            await websocket.send_json(
                {
                    "type": "message",
                    "id": msg.id,
                    "username": msg.username,
                    "content": msg.content,
                    "timestamp": str(msg.created_at)
                }
            )

        while True:
            data = await websocket.receive_json()
            message_type = data.get("type")

            if message_type == "message":
                content = data.get("content", "").strip()

                if not content:
                    continue

                message = Message(
                    username=current_user.email,
                    content=content,
                    room_id=event_uuid
                )

                db.add(message)
                db.commit()
                db.refresh(message)

                response = {
                    "type": "message",
                    "id": message.id,
                    "username": current_user.email,
                    "content": message.content,
                    "timestamp": str(message.created_at)
                }

                await manager.broadcast(str(event_uuid), response)

            elif message_type == "typing":
                await manager.broadcast(
                    str(event_uuid),
                    {
                        "type": "typing",
                        "username": current_user.email
                    }
                )

    except WebSocketDisconnect:
        manager.disconnect(str(event_uuid), websocket)

        await manager.broadcast(
            str(event_uuid),
            {
                "type": "online_users",
                "count": manager.get_online_users(str(event_uuid))
            }
        )

    finally:
        db.close()