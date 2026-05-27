import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Calendar, PlusCircle, CheckCircle, ArrowLeft } from "lucide-react";
import { api } from "../utils/api";

export default function EventForm({ user, addNotification }) {
  const { id } = useParams(); // populated if editing
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [isVirtual, setIsVirtual] = useState(false);
  const [category, setCategory] = useState("Tech");
  const [bannerUrl, setBannerUrl] = useState("");
  const [capacity, setCapacity] = useState(50);
  const [ticketPrice, setTicketPrice] = useState("0.00");
  const [vipTicketPrice, setVipTicketPrice] = useState("0.00");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  // Security guard: Only organizers can access this form
  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (user.role !== "organizer") {
      addNotification("Access Denied. Only organizers can create events.", "error");
      navigate("/");
    }
  }, [user, navigate]);

  // Load existing values if in Edit Mode
  useEffect(() => {
    if (isEditMode) {
      const fetchExistingEvent = async () => {
        setFetching(true);
        try {
          const data = await api.get(`/api/events/${id}`);
          
          // Verify organizer owns the event
          if (data.organizer_id !== user.id) {
            addNotification("Unauthorized. You can only edit your own events.", "error");
            navigate("/dashboard");
            return;
          }
          
          setTitle(data.title);
          setDescription(data.description || "");
          
          // Convert date format to YYYY-MM-DDThh:mm for datetime-local input
          if (data.date) {
            const dateObj = new Date(data.date);
            // Offset conversion to timezone ISO
            const pad = (num) => String(num).padStart(2, "0");
            const localStr = `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}T${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
            setDate(localStr);
          }
          
          setVenue(data.venue);
          setIsVirtual(data.is_virtual);
          setCategory(data.category);
          setBannerUrl(data.banner_url || "");
          setCapacity(data.capacity);
          setTicketPrice(parseFloat(data.ticket_price).toFixed(2));
          setVipTicketPrice(parseFloat(data.vip_ticket_price).toFixed(2));
        } catch (err) {
          addNotification("Could not fetch event data.", "error");
          navigate("/dashboard");
        } finally {
          setFetching(false);
        }
      };
      
      fetchExistingEvent();
    }
  }, [id, isEditMode, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !date || (!isVirtual && !venue) || capacity <= 0) {
      addNotification("Please fill in all required fields.", "error");
      return;
    }

    setLoading(true);
    
    // Map virtual stream title if physical venue omitted
    const finalVenue = isVirtual ? "Virtual Stream" : venue;
    
    const payload = {
      title,
      description,
      date: new Date(date).toISOString(),
      venue: finalVenue,
      is_virtual: isVirtual,
      category,
      banner_url: bannerUrl || null,
      capacity: parseInt(capacity),
      ticket_price: parseFloat(ticketPrice || 0),
      vip_ticket_price: parseFloat(vipTicketPrice || 0)
    };

    try {
      if (isEditMode) {
        await api.put(`/api/events/${id}`, payload);
        addNotification("Event updated successfully!", "success");
      } else {
        await api.post("/api/events/", payload);
        addNotification("Event created successfully!", "success");
      }
      navigate("/dashboard");
    } catch (err) {
      addNotification(err.message || "Failed to save event.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex-center" style={{ minHeight: "400px", flexDirection: "column", gap: "15px" }}>
        <div style={{ width: "40px", height: "40px", border: "3px solid rgba(168, 85, 247, 0.2)", borderTopColor: "var(--color-purple)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
        <span style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Loading event configs...</span>
      </div>
    );
  }

  return (
    <div className="animated-fade-in" style={{ maxWidth: "700px", margin: "0 auto", padding: "20px 0" }}>
      
      {/* Return to Dashboard */}
      <button 
        onClick={() => navigate("/dashboard")} 
        style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", marginBottom: "25px", fontSize: "14px", fontWeight: "600" }}
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </button>

      {/* Main Glassmorphism Form panel */}
      <div className="glass-card" style={{ padding: "40px" }}>
        
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "35px", borderBottom: "1px solid rgba(255, 255, 255, 0.05)", paddingBottom: "20px" }}>
          <div className="flex-center" style={{ width: "45px", height: "45px", borderRadius: "10px", background: "rgba(168, 85, 247, 0.15)", border: "1px solid var(--border-purple-glow)" }}>
            <PlusCircle size={20} style={{ color: "var(--color-purple)" }} />
          </div>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: "800" }}>
              {isEditMode ? "Modify Event Config" : "Host New Event"}
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginTop: "2px" }}>
              Configure ticket tiers, capacity thresholds, and visual banners
            </p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          
          <div className="form-group">
            <label className="form-label" htmlFor="evt-title">Event Title *</label>
            <input
              id="evt-title"
              type="text"
              placeholder="e.g. Cybernetic Soundclash 2026"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
            <div className="form-group" style={{ flex: 1, minWidth: "220px" }}>
              <label className="form-label" htmlFor="evt-date">Date & Time *</label>
              <input
                id="evt-date"
                type="datetime-local"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group" style={{ flex: 1, minWidth: "220px" }}>
              <label className="form-label" htmlFor="evt-category">Category *</label>
              <select
                id="evt-category"
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Tech">Tech / Hackathon</option>
                <option value="Music">Music / Concert</option>
                <option value="Art">Art / Exhibition</option>
                <option value="Business">Business / Conference</option>
                <option value="Sports">Sports / Tournament</option>
                <option value="Entertainment">Entertainment</option>
              </select>
            </div>
          </div>

          {/* Virtual Stream Switch */}
          <div className="form-group" style={{ marginBottom: "20px" }}>
            <label 
              style={{ 
                display: "inline-flex", 
                alignItems: "center", 
                gap: "10px", 
                cursor: "pointer", 
                fontSize: "14px", 
                fontWeight: "600",
                color: "var(--text-secondary)" 
              }}
            >
              <input 
                type="checkbox" 
                checked={isVirtual}
                onChange={(e) => {
                  setIsVirtual(e.target.checked);
                  if (e.target.checked) setVenue("Virtual Stream");
                  else if (venue === "Virtual Stream") setVenue("");
                }}
                style={{
                  width: "16px",
                  height: "16px",
                  cursor: "pointer",
                  accentColor: "var(--color-purple)"
                }}
              />
              This is a Virtual Stream Livestream
            </label>
          </div>

          {/* Venue (only if physical) */}
          {!isVirtual && (
            <div className="form-group animate-fade-in">
              <label className="form-label" htmlFor="evt-venue">Venue / Location *</label>
              <input
                id="evt-venue"
                type="text"
                placeholder="e.g. Neo-Tokyo Arena, Sector 4"
                className="form-input"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required={!isVirtual}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="evt-desc">Description</label>
            <textarea
              id="evt-desc"
              placeholder="Provide a breakdown of what participants will experience, guest list, outline schedules..."
              className="form-input form-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="evt-banner">Banner Image URL (Optional)</label>
            <input
              id="evt-banner"
              type="url"
              placeholder="https://images.unsplash.com/photo-..."
              className="form-input"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
            />
            <span style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
              Leave blank to automatically apply a gorgeous dynamic neon gradient backdrop themed to your category!
            </span>
          </div>

          <hr style={{ border: "0", borderTop: "1px solid rgba(255, 255, 255, 0.05)", margin: "30px 0" }} />
          <h3 style={{ fontSize: "16px", marginBottom: "20px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)" }}>
            Capacity & Pricing Systems
          </h3>

          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginBottom: "30px" }}>
            <div className="form-group" style={{ flex: 1, minWidth: "180px" }}>
              <label className="form-label" htmlFor="evt-capacity">Max Capacity *</label>
              <input
                id="evt-capacity"
                type="number"
                min="1"
                className="form-input"
                value={capacity}
                onChange={(e) => setCapacity(parseInt(e.target.value))}
                required
              />
            </div>

            <div className="form-group" style={{ flex: 1, minWidth: "180px" }}>
              <label className="form-label" htmlFor="evt-genprice">General Pass Price ($) *</label>
              <input
                id="evt-genprice"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className="form-input"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ flex: 1, minWidth: "180px" }}>
              <label className="form-label" htmlFor="evt-vipprice">VIP Pass Price ($) *</label>
              <input
                id="evt-vipprice"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className="form-input"
                value={vipTicketPrice}
                onChange={(e) => setVipTicketPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: "100%", padding: "14px" }}
            disabled={loading}
          >
            {loading ? (
              "Saving Event Config..."
            ) : (
              <>
                <CheckCircle size={16} />
                {isEditMode ? "Update Event Configuration" : "Launch Active Event"}
              </>
            )}
          </button>

        </form>

      </div>
    </div>
  );
}
