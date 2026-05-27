import React from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, DollarSign, Users } from "lucide-react";

const CATEGORY_GRADIENTS = {
  tech: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)",      // Teal -> Blue
  music: "linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)",     // Pink -> Violet
  art: "linear-gradient(135deg, #a855f7 0%, #f43f5e 100%)",       // Purple -> Rose
  business: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",  // Amber -> Dark Orange
  sports: "linear-gradient(135deg, #10b981 0%, #059669 100%)",    // Emerald -> Dark Green
  default: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)"    // Indigo -> Purple
};

export default function EventCard({ event }) {
  const formattedDate = new Date(event.date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const getGradient = (category) => {
    const key = category?.toLowerCase();
    return CATEGORY_GRADIENTS[key] || CATEGORY_GRADIENTS.default;
  };

  const isSoldOut = event.available_seats === 0;
  const percentBooked = Math.min(100, Math.round((event.registered_count / event.capacity) * 100));

  return (
    <div className="glass-card animated-fade-in" style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", padding: 0 }}>
      {/* Banner */}
      <div 
        style={{ 
          height: "160px", 
          background: event.banner_url ? `url(${event.banner_url}) center/cover no-repeat` : getGradient(event.category),
          position: "relative",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          padding: "15px"
        }}
      >
        <span className="badge badge-teal" style={{ textShadow: "none" }}>
          {event.category}
        </span>
        {isSoldOut ? (
          <span className="badge" style={{ backgroundColor: "#f43f5e", color: "#fff", border: "1px solid #e11d48", textShadow: "none" }}>
            Sold Out
          </span>
        ) : (
          <span className="badge badge-emerald">
            {event.ticket_price > 0 ? `$${parseFloat(event.ticket_price).toFixed(2)}` : "Free"}
          </span>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: "20px", display: "flex", flexDirection: "column", flex: 1 }}>
        <h3 style={{ fontSize: "19px", marginBottom: "10px", lineHeight: "1.3" }}>
          {event.title}
        </h3>
        
        <p style={{ color: "var(--text-secondary)", fontSize: "14px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", marginBottom: "20px", flex: 1 }}>
          {event.description || "No description provided."}
        </p>

        {/* Info Rows */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-secondary)" }}>
            <Calendar size={14} style={{ color: "var(--color-purple)" }} />
            <span>{formattedDate}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-secondary)" }}>
            <MapPin size={14} style={{ color: "var(--color-teal)" }} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {event.is_virtual ? "Virtual Stream" : event.venue}
            </span>
          </div>
        </div>

        {/* Seating Tracker */}
        <div style={{ marginBottom: "20px" }}>
          <div className="flex-row-between" style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "6px" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <Users size={12} />
              {event.registered_count} / {event.capacity} booked
            </span>
            <span>{isSoldOut ? "0 left" : `${event.available_seats} spots left`}</span>
          </div>
          <div style={{ width: "100%", height: "6px", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
            <div 
              style={{ 
                width: `${percentBooked}%`, 
                height: "100%", 
                background: isSoldOut ? "var(--color-rose)" : "linear-gradient(90deg, var(--color-teal), var(--color-purple))",
                borderRadius: "3px",
                transition: "width 0.5s ease"
              }}
            />
          </div>
        </div>

        {/* View Details Button */}
        <Link to={`/events/${event.id}`} className="btn btn-secondary" style={{ width: "100%", textAlign: "center" }}>
          View Event Details
        </Link>
      </div>
    </div>
  );
}
