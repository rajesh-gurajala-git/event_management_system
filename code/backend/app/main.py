from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import time
from app.database import engine, Base
from app.routers import auth, events, registrations, analytics
from app.websocket import chat

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False, 
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    Base.metadata.create_all(bind=engine)
    print("PostgreSQL Database tables created successfully.")
except Exception as e:
    print(f"Database connection / migration failed: {e}")

app.include_router(auth.router)
app.include_router(events.router)
app.include_router(registrations.router)
app.include_router(analytics.router)
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
@app.get("/")
def read_root():
    """Service health-check endpoint."""
    return {
        "status": "online",
        "service": "Event Management System API",
        "timestamp": time.time(),
        "database": "connected"
    }