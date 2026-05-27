import React from "react";
import { X, Calendar, MapPin, User, Ticket as TicketIcon } from "lucide-react";

export default function TicketModal({ registration, ticket, onClose }) {
  if (!registration || !ticket) return null;

  const formattedDate = new Date(registration.event_date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${ticket.ticket_code}&color=a855f7&bgcolor=0d1127`;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        onClick={(e) => e.stopPropagation()} 
        style={{ maxWidth: "450px", overflow: "hidden", padding: 0 }}
      >
        {/* Header */}
        <div className="modal-header">
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "18px" }}>
            <TicketIcon size={18} style={{ color: "var(--color-purple)" }} />
            Digital Ticket
          </h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Body: Glowing Ticket Graphic */}
        <div className="modal-body" style={{ padding: "24px" }}>
          <div className="neon-ticket" style={{ padding: "25px" }}>
            {/* Tag / Tier */}
            <div className="flex-row-between" style={{ marginBottom: "15px" }}>
              <span style={{ fontSize: "11px", fontWeight: "800", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--text-secondary)" }}>
                VibePass Entry Pass
              </span>
              <span className={`badge ${registration.ticket_tier === "vip" ? "badge-pink" : "badge-teal"}`} style={{ boxShadow: registration.ticket_tier === "vip" ? "var(--glow-pink)" : "var(--glow-teal)" }}>
                {registration.ticket_tier}
              </span>
            </div>

            {/* Event Title */}
            <h2 style={{ fontSize: "22px", fontWeight: "800", marginBottom: "15px", lineHeight: "1.2" }}>
              {registration.event_title}
            </h2>

            {/* Details */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", color: "var(--text-secondary)", fontSize: "13px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Calendar size={14} style={{ color: "var(--color-purple)" }} />
                <span>{formattedDate}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <MapPin size={14} style={{ color: "var(--color-teal)" }} />
                <span>{registration.event_venue}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <User size={14} style={{ color: "var(--color-indigo)" }} />
                <span style={{ fontWeight: "500", color: "var(--text-primary)" }}>
                  Attendee: {localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")).full_name : "User"}
                </span>
              </div>
            </div>

            {/* Ticket Tear Dotted Line */}
            <div className="ticket-tear-line" />

            {/* QR Scanner Section */}
            <div className="flex-center" style={{ flexDirection: "column", gap: "15px" }}>
              <div 
                style={{ 
                  padding: "10px", 
                  backgroundColor: "#0d1127", 
                  borderRadius: "12px", 
                  border: "2px solid rgba(168, 85, 247, 0.4)",
                  boxShadow: "0 0 20px rgba(168, 85, 247, 0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "190px",
                  height: "190px"
                }}
              >
                <img 
                  src={qrCodeUrl} 
                  alt={`QR Code for ${ticket.ticket_code}`}
                  style={{ width: "170px", height: "170px", borderRadius: "6px" }}
                  loading="lazy"
                />
              </div>

              {/* Status & Code */}
              <div style={{ textAlign: "center" }}>
                <span style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "4px" }}>
                  Verification Code
                </span>
                <span style={{ display: "block", fontFamily: "monospace", fontSize: "16px", fontWeight: "700", letterSpacing: "2px", color: "var(--color-purple)" }}>
                  {ticket.ticket_code}
                </span>
                <span className="badge badge-emerald" style={{ marginTop: "10px", fontSize: "10px", textShadow: "none" }}>
                  {ticket.status === "checked_in" ? "CHECKED IN" : "VALID PASS"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
