import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Users, Calendar, DollarSign, Award, Ticket, CheckSquare, 
  Trash2, Edit, User, Eye, ScanLine, HelpCircle, ShieldAlert, MapPin
} from "lucide-react";
import { api } from "../utils/api";
import SVGChart from "../components/SVGChart";
import TicketModal from "../components/TicketModal";
import EventGroupChat from "../components/EventGroupChat";

export default function Dashboard({ user, addNotification }) {
  const [loading, setLoading] = useState(true);
  
  // Attendee Portfolio states
  const [registrations, setRegistrations] = useState([]);
  const [activeReg, setActiveReg] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);
  const [activeChatEventId, setActiveChatEventId] = useState(null);
  
  // Organizer Management states
  const [metrics, setMetrics] = useState(null);
  const [myEvents, setMyEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [attendeeRoster, setAttendeeRoster] = useState([]);
  
  // Ticket scan simulator states
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [rosterLoading, setRosterLoading] = useState(false);

  const fetchAttendeeData = async () => {
    try {
      const data = await api.get("/api/registrations/my");
      setRegistrations(data);
    } catch (err) {
      addNotification("Could not load your ticket portfolio.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizerData = async () => {
    try {
      // Fetch analytics summary metrics
      const analyticsData = await api.get("/api/analytics/");
      setMetrics(analyticsData);
      
      // Fetch organizer's created events
      const eventsData = await api.get(`/api/events/?upcoming_only=false&organizer_id=${user.id}`);
      setMyEvents(eventsData);
      
      // Auto-select the first event only once. Do not reset selection on every re-render.
      if (eventsData && eventsData.length > 0) {
        setSelectedEventId((prev) => {
          if (prev) return prev;
          fetchRoster(eventsData[0].id);
          return eventsData[0].id;
        });
      }
    } catch (err) {
      addNotification("Could not fetch organizer data.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchRoster = async (eventId) => {
    setRosterLoading(true);
    setScanResult(null); // Clear previous scan simulator outputs
    try {
      const data = await api.get(`/api/analytics/events/${eventId}/attendees`);
      setAttendeeRoster(data);
    } catch (err) {
      addNotification("Failed to fetch attendee list.", "error");
    } finally {
      setRosterLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm("Are you sure you want to delete this event? This will cancel and delete all issued tickets!")) {
      return;
    }
    
    try {
      await api.delete(`/api/events/${eventId}`);
      addNotification("Event deleted successfully.", "success");
      // Remove deleted item from local state list
      setMyEvents(myEvents.filter(e => e.id !== eventId));
      
      // Re-trigger analytics summaries update
      const analyticsData = await api.get("/api/analytics/");
      setMetrics(analyticsData);
      
      if (selectedEventId === eventId) {
        setSelectedEventId(null);
        setAttendeeRoster([]);
      }
    } catch (err) {
      addNotification(err.message || "Failed to delete event.", "error");
    }
  };

  const handleSimulateScan = async (e) => {
    if (e) e.preventDefault();
    if (!scanCode.trim()) {
      addNotification("Please enter or select a ticket code.", "error");
      return;
    }

    setScanning(true);
    setScanResult(null);
    
    try {
      const data = await api.post("/api/registrations/verify", {
        ticket_code: scanCode.trim().toUpperCase()
      });
      
      setScanResult(data);
      if (data.success) {
        addNotification("Scan Successful! Attendee Checked In.", "success");
        // Reload roster to reflect status change
        if (selectedEventId) {
          fetchRoster(selectedEventId);
        }
      } else {
        addNotification(data.message || "Scan failed.", "error");
      }
    } catch (err) {
      setScanResult({
        success: false,
        message: err.message || "Network validation error."
      });
      addNotification(err.message || "Scan validation error.", "error");
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
  if (!user?.id) return;

  if (user.role === "organizer") {
    fetchOrganizerData();
  } else {
    fetchAttendeeData();
  }
}, [user?.id]);

  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: "450px", flexDirection: "column", gap: "15px" }}>
        <div style={{ width: "40px", height: "40px", border: "3px solid rgba(168, 85, 247, 0.2)", borderTopColor: "var(--color-purple)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
        <span style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Configuring dashboard portal...</span>
      </div>
    );
  }

  // --- ATTENDEE PORTAL INTERFACE ---
  const renderAttendeeDashboard = () => {
    return (
      <div className="animated-fade-in">
        
        {/* Welcome Banner */}
        <div className="glass-card" style={{ marginBottom: "30px", padding: "30px", background: "linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(99, 102, 241, 0.05) 100%)", borderColor: "var(--border-emerald-glow)" }}>
          <h2 style={{ fontSize: "24px", fontWeight: "800", marginBottom: "5px" }}>
            Welcome Back, {user.full_name}!
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
            You have booked active passes for <strong>{registrations.length}</strong> events. Below is your active ticket portfolio.
          </p>
        </div>

        <h3 style={{ fontSize: "20px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
          <Ticket size={20} style={{ color: "var(--color-teal)" }} />
          Your Secured Entry Passes
        </h3>

        {registrations.length === 0 ? (
          <div className="glass-card flex-center" style={{ minHeight: "220px", flexDirection: "column", gap: "15px", textAlign: "center", padding: "40px" }}>
            <Ticket size={40} style={{ color: "var(--text-muted)" }} />
            <h4 style={{ fontSize: "18px" }}>Your Portfolio is Empty</h4>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", maxWidth: "400px" }}>
              You haven't registered or secured entry passes for any events yet. Head over to the discover feed to browse upcoming vibes!
            </p>
            <Link to="/" className="btn btn-primary" style={{ marginTop: "10px" }}>
              Discover Events
            </Link>
          </div>
        ) : (
          <div className="grid-cols-2" style={{ gap: "25px" }}>
            {registrations.map((reg) => {
              const formattedRegDate = new Date(reg.event_date).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              });

              return (
                <div key={reg.id} className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                  <div className="flex-row-between">
                    <span className={`badge ${reg.ticket_tier === "vip" ? "badge-purple" : "badge-teal"}`}>
                      {reg.ticket_tier}
                    </span>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>
                      Booked: {new Date(reg.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 style={{ fontSize: "19px", lineHeight: "1.3" }}>
                    {reg.event_title}
                  </h3>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "var(--text-secondary)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <Calendar size={13} style={{ color: "var(--color-purple)" }} />
                      <span>{formattedRegDate}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <MapPin size={13} style={{ color: "var(--color-teal)" }} />
                      <span>{reg.event_venue}</span>
                    </div>
                  </div>

                  {/* Issued tickets codes loop */}
                  <div 
                    style={{ 
                      marginTop: "10px", 
                      padding: "12px", 
                      backgroundColor: "rgba(255,255,255,0.02)", 
                      borderRadius: "8px", 
                      border: "1px solid rgba(255,255,255,0.04)" 
                    }}
                  >
                    <span style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px" }}>
                      Issued Tickets (x{reg.quantity})
                    </span>
                    
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {reg.tickets.map((t) => (
                        <div key={t.id} className="flex-row-between" style={{ fontSize: "13px" }}>
                          <span style={{ fontFamily: "monospace", fontWeight: "700", color: "var(--color-purple)", letterSpacing: "1px" }}>
                            {t.ticket_code}
                          </span>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span className={`badge ${t.status === "checked_in" ? "badge-emerald" : "badge-teal"}`} style={{ fontSize: "9px" }}>
                              {t.status === "checked_in" ? "CHECKED IN" : "VALID PASS"}
                            </span>
                            <button
                              onClick={() => {
                                setActiveReg(reg);
                                setActiveTicket(t);
                              }}
                              className="btn btn-primary"
                              style={{ padding: "4px 10px", fontSize: "11px", borderRadius: "6px" }}
                            >
                              <Eye size={10} style={{ marginRight: "3px" }} />
                              View pass
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
  onClick={() =>
    setActiveChatEventId(activeChatEventId === reg.event_id ? null : reg.event_id)
  }
  className="btn btn-secondary"
  style={{ marginTop: "10px", width: "100%" }}
>
  {activeChatEventId === reg.event_id ? "Close Event Chat" : "Open Event Chat"}
</button>

{activeChatEventId === reg.event_id && (
  <EventGroupChat
    eventId={reg.event_id}
    token={localStorage.getItem("token")}
    addNotification={addNotification}
  />
)}
                                  </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // --- ORGANIZER PORTAL INTERFACE ---
  const renderOrganizerDashboard = () => {
    return (
      <div className="animated-fade-in" style={{ display: "flex", flexDirection: "column", gap: "40px" }}>
        
        {/* Welcome & Analytics Header Cards */}
        <div>
          <div className="glass-card" style={{ marginBottom: "30px", padding: "35px", background: "linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(99, 102, 241, 0.05) 100%)", borderColor: "var(--border-purple-glow)" }}>
            <h2 style={{ fontSize: "24px", fontWeight: "800", marginBottom: "5px" }}>
              Welcome back, Commander {user.full_name}!
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
              Your hosted vibe networks are fully active. Scan tickets, monitor sales metrics, and view real-time registrations below.
            </p>
          </div>

          {/* Core Analytics Cards Grid */}
          {metrics && (
            <div className="grid-cols-4" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
              
              {/* Card 1: Revenue */}
              <div className="glass-card flex-row-between" style={{ padding: "20px" }}>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase" }}>Total Revenue</span>
                  <h3 style={{ fontSize: "26px", fontWeight: "800", marginTop: "5px", color: "var(--color-teal)" }}>
                    ${parseFloat(metrics.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h3>
                </div>
                <div className="flex-center" style={{ width: "45px", height: "45px", borderRadius: "10px", backgroundColor: "rgba(6, 182, 212, 0.15)" }}>
                  <DollarSign size={20} style={{ color: "var(--color-teal)" }} />
                </div>
              </div>

              {/* Card 2: Tickets sold */}
              <div className="glass-card flex-row-between" style={{ padding: "20px" }}>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase" }}>Tickets Sold</span>
                  <h3 style={{ fontSize: "26px", fontWeight: "800", marginTop: "5px", color: "var(--color-purple)" }}>
                    {metrics.total_tickets_sold}
                  </h3>
                </div>
                <div className="flex-center" style={{ width: "45px", height: "45px", borderRadius: "10px", backgroundColor: "rgba(168, 85, 247, 0.15)" }}>
                  <Ticket size={20} style={{ color: "var(--color-purple)" }} />
                </div>
              </div>

              {/* Card 3: Active events */}
              <div className="glass-card flex-row-between" style={{ padding: "20px" }}>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase" }}>Active Events</span>
                  <h3 style={{ fontSize: "26px", fontWeight: "800", marginTop: "5px", color: "var(--color-indigo)" }}>
                    {metrics.total_events}
                  </h3>
                </div>
                <div className="flex-center" style={{ width: "45px", height: "45px", borderRadius: "10px", backgroundColor: "rgba(99, 102, 241, 0.15)" }}>
                  <Calendar size={20} style={{ color: "var(--color-indigo)" }} />
                </div>
              </div>

              {/* Card 4: Attendance Rate */}
              <div className="glass-card flex-row-between" style={{ padding: "20px" }}>
                <div>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase" }}>Attendance Rate</span>
                  <h3 style={{ fontSize: "26px", fontWeight: "800", marginTop: "5px", color: "var(--color-emerald)" }}>
                    {metrics.average_attendance_rate.toFixed(1)}%
                  </h3>
                </div>
                <div className="flex-center" style={{ width: "45px", height: "45px", borderRadius: "10px", backgroundColor: "rgba(16, 185, 129, 0.15)" }}>
                  <CheckSquare size={20} style={{ color: "var(--color-emerald)" }} />
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Dynamic Interactive SVG Charts Section */}
        {metrics && (
          <div className="grid-cols-2" style={{ gap: "25px" }}>
            
            {/* Revenue Trend Line chart */}
            <div className="glass-card">
              <h3 style={{ fontSize: "17px", fontWeight: "700", marginBottom: "20px", color: "var(--text-secondary)" }}>
                Monthly Revenue Performance (USD)
              </h3>
              <SVGChart data={metrics.revenue_chart} type="line" height={180} />
            </div>

            {/* Daily ticket bookings velocity bar chart */}
            <div className="glass-card">
              <h3 style={{ fontSize: "17px", fontWeight: "700", marginBottom: "20px", color: "var(--text-secondary)" }}>
                Daily Ticket Sales Velocity (Last 15 Days)
              </h3>
              <SVGChart data={metrics.bookings_chart} type="bar" height={180} />
            </div>

          </div>
        )}

        {/* Hosted Events Management Grid */}
        <div>
          <div className="flex-row-between" style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Calendar size={20} style={{ color: "var(--color-purple)" }} />
              Manage Your Hosted Events
            </h3>
            <Link to="/create-event" className="btn btn-primary" style={{ padding: "8px 16px", borderRadius: "8px", fontSize: "13px" }}>
              Launch New Event
            </Link>
          </div>

          {myEvents.length === 0 ? (
            <div className="glass-card flex-center" style={{ minHeight: "200px", flexDirection: "column", gap: "15px", padding: "40px" }}>
              <Calendar size={40} style={{ color: "var(--text-muted)" }} />
              <h4 style={{ fontSize: "18px" }}>No Events Hosted Yet</h4>
              <p style={{ color: "var(--text-secondary)", fontSize: "14px", maxWidth: "350px", textAlign: "center" }}>
                You haven't launched any vibe events. Start hosting now to collect revenue and check in guests!
              </p>
              <Link to="/create-event" className="btn btn-primary">
                Create First Event
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
              {myEvents.map((evt) => {
                const isSelected = selectedEventId === evt.id;
                
                return (
                  <div 
                    key={evt.id} 
                    className="glass-card" 
                    style={{ 
                      padding: "20px", 
                      border: isSelected ? "1.5px solid var(--color-purple)" : "1px solid var(--border-glass)",
                      boxShadow: isSelected ? "var(--glow-purple)" : "none"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "15px" }}>
                      
                      {/* Left: Info */}
                      <div style={{ flex: 1, minWidth: "250px" }}>
                        <span className="badge badge-teal" style={{ marginBottom: "8px", fontSize: "10px" }}>{evt.category}</span>
                        <h4 style={{ fontSize: "18px", fontWeight: "700" }}>{evt.title}</h4>
                        <div style={{ display: "flex", gap: "15px", fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                          <span>📅 {new Date(evt.date).toLocaleDateString()}</span>
                          <span>📍 {evt.is_virtual ? "Virtual" : evt.venue}</span>
                          <span>👥 {evt.registered_count} / {evt.capacity} booked</span>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button
                          onClick={() => {
                            setSelectedEventId(evt.id);
                            fetchRoster(evt.id);
                          }}
                          className={`btn ${isSelected ? "btn-primary" : "btn-secondary"}`}
                          style={{ padding: "8px 14px", fontSize: "13px", display: "flex", alignItems: "center", gap: "4px" }}
                        >
                          <Eye size={14} />
                          Roster & Scan
                        </button>
                        
                        <Link 
                          to={`/edit-event/${evt.id}`} 
                          className="btn btn-secondary" 
                          style={{ padding: "8px", borderRadius: "8px", width: "36px", height: "36px" }}
                          title="Edit Event"
                        >
                          <Edit size={14} />
                        </Link>
                        
                        <button
                          onClick={() => handleDeleteEvent(evt.id)}
                          className="btn btn-danger"
                          style={{ padding: "8px", borderRadius: "8px", width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center" }}
                          title="Delete Event"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Event Attendee Roster AND Interactive Scan Simulator */}
        {selectedEventId && (
          <>
          <div className="grid-cols-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "30px", alignItems: "start" }}>
            
            {/* Left Box: Roster List */}
            <div className="glass-card" style={{ gridColumn: "span 2" }}>
              <div className="flex-row-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "15px", marginBottom: "15px" }}>
                <h4 style={{ fontSize: "18px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Users size={16} style={{ color: "var(--color-teal)" }} />
                  Attendee Roster
                </h4>
                <span className="badge badge-teal" style={{ fontSize: "10px" }}>
                  {attendeeRoster.length} active tickets
                </span>
              </div>

              {rosterLoading ? (
                <div className="flex-center" style={{ minHeight: "150px" }}>
                  <div style={{ width: "24px", height: "24px", border: "2px solid rgba(6,182,212,0.2)", borderTopColor: "var(--color-teal)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
                </div>
              ) : attendeeRoster.length === 0 ? (
                <div className="flex-center" style={{ minHeight: "120px", color: "var(--text-secondary)", fontSize: "14px" }}>
                  No tickets booked yet for this event.
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                    <thead>
                      <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                        <th style={{ padding: "10px 0" }}>Name / Contact</th>
                        <th>Ticket Code</th>
                        <th>Tier</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendeeRoster.map((att, idx) => (
                        <tr key={idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                          <td style={{ padding: "12px 0" }}>
                            <div style={{ fontWeight: "700", color: "var(--text-primary)" }}>{att.full_name}</div>
                            <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "2px" }}>{att.email}</div>
                          </td>
                          <td style={{ fontFamily: "monospace", fontWeight: "700", color: "var(--color-purple)" }}>
                            {att.ticket_code}
                          </td>
                          <td>
                            <span className={`badge ${att.ticket_tier === "vip" ? "badge-purple" : "badge-teal"}`} style={{ fontSize: "9px" }}>
                              {att.ticket_tier}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${att.status === "checked_in" ? "badge-emerald" : "badge-teal"}`} style={{ fontSize: "9px" }}>
                              {att.status === "checked_in" ? "CHECKED IN" : "VALID PASS"}
                            </span>
                          </td>
                          <td>
                            {att.status !== "checked_in" && (
                              <button
                                onClick={() => {
                                  setScanCode(att.ticket_code);
                                  addNotification(`Code ${att.ticket_code} populated in scanner console!`, "info");
                                }}
                                className="btn btn-secondary"
                                style={{ padding: "4px 8px", fontSize: "10px", borderRadius: "6px" }}
                              >
                                Populate Scanner
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right Box: Interactive Ticket Scanner Simulation */}
            <div className="glass-card" style={{ border: "1.5px solid var(--color-purple)", boxShadow: "0 0 25px rgba(168,85,247,0.1)" }}>
              <div style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: "15px", marginBottom: "20px" }}>
                <h4 style={{ fontSize: "18px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <ScanLine size={18} style={{ color: "var(--color-purple)" }} />
                  Verification Scanner Simulator
                </h4>
                <p style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  Simulate handheld barcode check-in scanners. Verifies database codes in real-time.
                </p>
              </div>

              <form onSubmit={handleSimulateScan}>
                <div className="form-group">
                  <label className="form-label" htmlFor="scan-code-input">Scan / Input Ticket Code</label>
                  <input
                    id="scan-code-input"
                    type="text"
                    placeholder="e.g. TEC-F3A1-H9K8"
                    className="form-input"
                    style={{ textTransform: "uppercase", letterSpacing: "1px", fontWeight: "700" }}
                    value={scanCode}
                    onChange={(e) => setScanCode(e.target.value)}
                  />
                  <span style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                    Type a ticket code manually or select "Populate Scanner" from the roster rows on the left.
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: "100%", padding: "12px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                  disabled={scanning}
                >
                  <ScanLine size={16} />
                  {scanning ? "Validating code..." : "Simulate Scanner Check-in"}
                </button>
              </form>

              {/* Scan Results Screen Console */}
              {scanResult && (
                <div 
                  className="animated-fade-in"
                  style={{ 
                    marginTop: "25px", 
                    padding: "16px", 
                    borderRadius: "10px", 
                    border: `1.5px solid ${scanResult.success ? "rgba(16, 185, 129, 0.4)" : "rgba(244, 63, 94, 0.4)"}`,
                    background: scanResult.success ? "rgba(16, 185, 129, 0.06)" : "rgba(244, 63, 94, 0.06)",
                    boxShadow: scanResult.success ? "0 0 15px rgba(16, 185, 129, 0.1)" : "0 0 15px rgba(244, 63, 94, 0.1)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <div 
                      style={{ 
                        width: "8px", 
                        height: "8px", 
                        borderRadius: "50%", 
                        backgroundColor: scanResult.success ? "var(--color-emerald)" : "var(--color-rose)" 
                      }} 
                    />
                    <strong style={{ fontSize: "14px", color: scanResult.success ? "var(--color-emerald)" : "var(--color-rose)" }}>
                      {scanResult.success ? "Scan Approved" : "Scan Rejected"}
                    </strong>
                  </div>

                  <p style={{ fontSize: "13px", color: "var(--text-primary)", fontWeight: "500" }}>
                    {scanResult.message}
                  </p>

                  {scanResult.success && (
                    <div style={{ marginTop: "12px", fontSize: "12px", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "4px", borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: "8px" }}>
                      <div>👤 Attendee: <strong>{scanResult.attendee_name}</strong></div>
                      <div>🎫 Tier: <strong style={{ textTransform: "uppercase", color: "var(--color-purple)" }}>{scanResult.ticket_tier}</strong></div>
                      <div>🎉 Event: <strong>{scanResult.event_title}</strong></div>
                      <div>⏱️ Time: <strong>{new Date().toLocaleTimeString()}</strong></div>
                    </div>
                  )}
                </div>
              )}

            </div>

          </div>

          <EventGroupChat eventId={selectedEventId} token={localStorage.getItem("token")} addNotification={addNotification} />
          </>
        )}

      </div>
    );
  };

  return (
    <div style={{ padding: "20px 0" }}>
      {user.role === "organizer" ? renderOrganizerDashboard() : renderAttendeeDashboard()}
      
      {/* Attendee ticket modal wrapper */}
      {activeReg && activeTicket && (
        <TicketModal 
          registration={activeReg} 
          ticket={activeTicket} 
          onClose={() => {
            setActiveReg(null);
            setActiveTicket(null);
          }}
        />
      )}
    </div>
  );
}