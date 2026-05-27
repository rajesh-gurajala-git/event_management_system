import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Calendar, MapPin, DollarSign, Users, Award, ShieldAlert, Edit, CheckCircle } from "lucide-react";
import { api } from "../utils/api";
import TicketModal from "../components/TicketModal";

export default function EventDetails({ user, addNotification }) {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [ticketTier, setTicketTier] = useState("general"); // "general" or "vip"
  const [booking, setBooking] = useState(false);
  
  // States for displaying purchased pass modal
  const [purchasedRegistration, setPurchasedRegistration] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);

  const fetchEvent = async () => {
    try {
      const data = await api.get(`/api/events/${id}`);
      setEvent(data);
    } catch (err) {
      addNotification("Event not found or database unreachable.", "error");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [id]);

  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: "400px", flexDirection: "column", gap: "15px" }}>
        <div style={{ width: "40px", height: "40px", border: "3px solid rgba(168, 85, 247, 0.2)", borderTopColor: "var(--color-purple)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
        <span style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Loading details...</span>
      </div>
    );
  }

  if (!event) return null;

  const isSoldOut = event.available_seats === 0;
  const isOrganizer = user?.role === "organizer";
  const isOwner = isOrganizer && event.organizer_id === user.id;
  
  const formattedDate = new Date(event.date).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const ticketPrice = ticketTier === "vip" ? parseFloat(event.vip_ticket_price) : parseFloat(event.ticket_price);
  const totalPrice = ticketPrice * quantity;

  const handleBookTickets = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    
    if (quantity > event.available_seats) {
      addNotification(`Only ${event.available_seats} seats remaining. Cannot book ${quantity} tickets.`, "error");
      return;
    }
    
    setBooking(true);
    try {
      const data = await api.post("/api/registrations/", {
        event_id: event.id,
        ticket_tier: ticketTier,
        quantity: parseInt(quantity)
      });
      
      addNotification("Passes secured successfully!", "success");
      
      // Load purchased registration and select first ticket to show in modal
      setPurchasedRegistration(data);
      if (data.tickets && data.tickets.length > 0) {
        setActiveTicket(data.tickets[0]);
      }
      
      // Refresh event capacity data
      fetchEvent();
    } catch (err) {
      addNotification(err.message || "Failed to book tickets.", "error");
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="animated-fade-in" style={{ padding: "20px 0" }}>
      
      {/* Banner Banner (Header) */}
      <div 
        style={{ 
          height: "280px", 
          borderRadius: "16px",
          background: event.banner_url ? `url(${event.banner_url}) center/cover no-repeat` : "linear-gradient(135deg, #1e1b4b 0%, #311042 100%)",
          border: "1px solid var(--border-glass)",
          position: "relative",
          marginBottom: "40px",
          overflow: "hidden",
          display: "flex",
          alignItems: "flex-end"
        }}
      >
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", background: "linear-gradient(to top, rgba(7,9,19,0.95) 0%, rgba(7,9,19,0.3) 100%)" }} />
        
        <div style={{ position: "relative", padding: "40px", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "flex-end", width: "100%", flexWrap: "wrap", gap: "20px" }}>
          <div>
            <span className="badge badge-purple" style={{ marginBottom: "15px" }}>{event.category}</span>
            <h1 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: "900", marginBottom: "10px", lineHeight: "1.2" }}>{event.title}</h1>
            <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", color: "var(--text-secondary)", fontSize: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><Calendar size={15} /> {new Date(event.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><MapPin size={15} /> {event.is_virtual ? "Virtual Stream" : event.venue}</div>
            </div>
          </div>
          
          {isOwner && (
            <Link to={`/edit-event/${event.id}`} className="btn btn-primary" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Edit size={16} />
              Edit Event
            </Link>
          )}
        </div>
      </div>

      {/* Main Grid: Details on Left, Booking Box on Right */}
      <div className="grid-cols-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", alignItems: "start" }}>
        
        {/* Left Side: Description Details */}
        <div className="glass-card" style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "30px" }}>
          
          <div>
            <h3 style={{ fontSize: "20px", marginBottom: "15px", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "10px" }}>
              Event Description
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "15px", lineHeight: "1.7", whiteSpace: "pre-line" }}>
              {event.description || "No description provided for this event."}
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: "20px", marginBottom: "15px", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "10px" }}>
              Venue & Access
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "15px", lineHeight: "1.7" }}>
              {event.is_virtual ? (
                <>
                  💻 <strong>Virtual Stream Event:</strong> This is a virtual livestream. High-definition streaming links and access tokens will be issued directly onto your secured entry passes after registration.
                </>
              ) : (
                <>
                  📍 <strong>Physical Venue:</strong> Located at <strong>{event.venue}</strong>. Please ensure to bring your mobile device with your active VibePass digital entry ticket for barcode check-in at the entrance gate. Doors open 30 minutes prior.
                </>
              )}
            </p>
          </div>

        </div>

        {/* Right Side: Secure Checkout Panel */}
        <div className="glass-card" style={{ border: isSoldOut ? "1px solid rgba(244,63,94,0.3)" : "1px solid var(--border-glass)", position: "sticky", top: "90px" }}>
          
          <h3 style={{ fontSize: "20px", marginBottom: "20px", textAlign: "center" }}>
            Secure Entry Pass
          </h3>

          {/* Sold Out View */}
          {isSoldOut ? (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div className="flex-center" style={{ width: "60px", height: "60px", borderRadius: "50%", background: "rgba(244, 63, 94, 0.1)", border: "1px solid rgba(244,63,94,0.3)", margin: "0 auto 15px auto" }}>
                <ShieldAlert size={28} style={{ color: "var(--color-rose)" }} />
              </div>
              <h4 style={{ color: "var(--color-rose)", fontSize: "18px", fontWeight: "700" }}>Sold Out!</h4>
              <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginTop: "5px" }}>
                All ticket tiers for this event have been fully booked. Check back later or browse other vibes.
              </p>
            </div>
          ) : (
            <div>
              {/* Ticket Tier Selector Buttons */}
              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label className="form-label">Ticket Tier</label>
                <div style={{ display: "flex", gap: "10px", marginTop: "5px" }}>
                  <button
                    onClick={() => setTicketTier("general")}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "8px",
                      border: `1.5px solid ${ticketTier === "general" ? "var(--color-teal)" : "rgba(255,255,255,0.06)"}`,
                      background: ticketTier === "general" ? "rgba(6, 182, 212, 0.08)" : "rgba(13, 17, 39, 0.4)",
                      color: ticketTier === "general" ? "var(--text-primary)" : "var(--text-secondary)",
                      cursor: "pointer",
                      fontWeight: "700",
                      fontSize: "14px",
                      transition: "all 0.2s"
                    }}
                  >
                    General
                    <span style={{ display: "block", fontSize: "11px", fontWeight: "500", color: "var(--text-muted)", marginTop: "2px" }}>
                      {event.ticket_price > 0 ? `$${parseFloat(event.ticket_price).toFixed(2)}` : "Free"}
                    </span>
                  </button>
                  <button
                    onClick={() => setTicketTier("vip")}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "8px",
                      border: `1.5px solid ${ticketTier === "vip" ? "var(--color-purple)" : "rgba(255,255,255,0.06)"}`,
                      background: ticketTier === "vip" ? "rgba(168, 85, 247, 0.08)" : "rgba(13, 17, 39, 0.4)",
                      color: ticketTier === "vip" ? "var(--text-primary)" : "var(--text-secondary)",
                      cursor: "pointer",
                      fontWeight: "700",
                      fontSize: "14px",
                      transition: "all 0.2s"
                    }}
                  >
                    VIP Glow
                    <span style={{ display: "block", fontSize: "11px", fontWeight: "500", color: "var(--text-muted)", marginTop: "2px" }}>
                      {event.vip_ticket_price > 0 ? `$${parseFloat(event.vip_ticket_price).toFixed(2)}` : "Free"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Quantity input */}
              <div className="form-group" style={{ marginBottom: "25px" }}>
                <label className="form-label" htmlFor="ticket-quantity">Quantity</label>
                <select
                  id="ticket-quantity"
                  className="form-select"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value))}
                >
                  {Array.from({ length: Math.min(5, event.available_seats) }).map((_, idx) => (
                    <option key={idx + 1} value={idx + 1}>{idx + 1}</option>
                  ))}
                </select>
              </div>

              {/* Ticket pricing details summary */}
              <div 
                style={{ 
                  backgroundColor: "rgba(255, 255, 255, 0.03)", 
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: "8px", 
                  padding: "15px", 
                  marginBottom: "25px",
                  fontSize: "14px"
                }}
              >
                <div className="flex-row-between" style={{ marginBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>Ticket price ({ticketTier})</span>
                  <span>{ticketPrice > 0 ? `$${ticketPrice.toFixed(2)}` : "Free"}</span>
                </div>
                <div className="flex-row-between" style={{ marginBottom: "8px" }}>
                  <span style={{ color: "var(--text-secondary)" }}>Quantity</span>
                  <span>x{quantity}</span>
                </div>
                <hr style={{ border: "0", borderTop: "1px solid rgba(255, 255, 255, 0.07)", margin: "10px 0" }} />
                <div className="flex-row-between" style={{ fontSize: "16px", fontWeight: "700" }}>
                  <span>Total Price</span>
                  <span style={{ color: "var(--color-teal)" }}>
                    {totalPrice > 0 ? `$${totalPrice.toFixed(2)}` : "Free"}
                  </span>
                </div>
              </div>

              {/* Role Check Action Buttons */}
              {!user ? (
                <Link to="/login" className="btn btn-primary" style={{ width: "100%", padding: "14px" }}>
                  Sign In to Secure Pass
                </Link>
              ) : isOrganizer ? (
                <div 
                  style={{ 
                    padding: "12px", 
                    backgroundColor: "rgba(168, 85, 247, 0.1)", 
                    border: "1px solid rgba(168, 85, 247, 0.2)",
                    borderRadius: "8px",
                    color: "var(--text-secondary)",
                    fontSize: "13px",
                    textAlign: "center"
                  }}
                >
                  🛡️ You are logged in as an <strong>Organizer</strong>. Organizers can only manage and scan passes, not book them.
                </div>
              ) : (
                <button
                  onClick={handleBookTickets}
                  className="btn btn-teal"
                  style={{ width: "100%", padding: "14px" }}
                  disabled={booking}
                >
                  {booking ? "Securing Entry..." : `Book Tickets - ${totalPrice > 0 ? `$${totalPrice.toFixed(2)}` : "Free"}`}
                </button>
              )}

              {/* Spots indicators */}
              <div 
                style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  gap: "6px", 
                  fontSize: "12px", 
                  color: "var(--text-secondary)", 
                  marginTop: "15px" 
                }}
              >
                <Users size={12} />
                <span>Only {event.available_seats} spots left out of {event.capacity} total.</span>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* Ticket Pass Display Overlay Modal */}
      {purchasedRegistration && activeTicket && (
        <TicketModal 
          registration={purchasedRegistration} 
          ticket={activeTicket} 
          onClose={() => {
            setPurchasedRegistration(null);
            setActiveTicket(null);
            navigate("/dashboard"); // Redirect to dashboard after booking close to view portfolio
          }}
        />
      )}

    </div>
  );
}
