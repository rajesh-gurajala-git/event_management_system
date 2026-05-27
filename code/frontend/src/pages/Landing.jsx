import React, { useState, useEffect } from "react";
import { Search, SlidersHorizontal, RefreshCw } from "lucide-react";
import { api } from "../utils/api";
import EventCard from "../components/EventCard";

export default function Landing({ addNotification }) {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState(["All", "Tech", "Music", "Art", "Business", "Sports"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [upcomingOnly, setUpcomingOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEvents = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    
    try {
      // Build API query parameters
      let endpoint = `/api/events/?upcoming_only=${upcomingOnly}`;
      if (selectedCategory && selectedCategory !== "All") {
        endpoint += `&category=${selectedCategory}`;
      }
      if (searchQuery.trim()) {
        endpoint += `&search=${encodeURIComponent(searchQuery)}`;
      }
      
      const data = await api.get(endpoint);
      setEvents(data);
    } catch (err) {
      addNotification("Could not fetch events. Please try again.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await api.get("/api/events/categories");
      // Add "All" at the beginning
      if (data && data.length > 0) {
        setCategories(["All", ...data]);
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  // Trigger search on criteria adjustments
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchEvents();
    }, 300); // 300ms debounce for typing
    
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedCategory, upcomingOnly]);

  useEffect(() => {
    fetchCategories();
  }, []);

  return (
    <div className="animated-fade-in">
      
      {/* Hero Header */}
      <section style={{ textAlign: "center", padding: "60px 20px", marginBottom: "40px", position: "relative" }}>
        <h1 
          style={{ 
            fontSize: "clamp(32px, 5vw, 56px)", 
            fontWeight: "900", 
            lineHeight: "1.1",
            margin: "0 auto 20px auto", 
            maxWidth: "900px",
            background: "linear-gradient(135deg, var(--text-primary) 30%, var(--color-purple) 70%, var(--color-teal) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent"
          }}
        >
          Discover Cyber Vibes & Secure Your Pass
        </h1>
        <p 
          style={{ 
            color: "var(--text-secondary)", 
            fontSize: "clamp(15px, 2vw, 19px)", 
            maxWidth: "600px", 
            margin: "0 auto",
            lineHeight: "1.6"
          }}
        >
          Explore events near you, secure instant passes with unique QR verifications, and experience next-level entries.
        </p>
      </section>

      {/* Discovery Dashboard Options */}
      <div 
        className="glass-card" 
        style={{ 
          padding: "20px", 
          marginBottom: "40px", 
          display: "flex", 
          flexDirection: "column", 
          gap: "20px" 
        }}
      >
        {/* Search & Toggle Row */}
        <div style={{ display: "flex", flexDirection: "column", gap: "15px", mdFlexDirection: "row" }}>
          <div style={{ display: "flex", gap: "15px", flex: 1, flexWrap: "wrap" }}>
            
            {/* Search Input */}
            <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
              <Search 
                size={18} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input
                type="text"
                placeholder="Search events by title, description or venue..."
                className="form-input"
                style={{ width: "100%", paddingLeft: "44px" }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Filter Pill: Upcoming Only */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <label 
                style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  gap: "8px", 
                  cursor: "pointer", 
                  fontSize: "14px", 
                  fontWeight: "600",
                  color: "var(--text-secondary)" 
                }}
              >
                <input 
                  type="checkbox" 
                  checked={upcomingOnly}
                  onChange={(e) => setUpcomingOnly(e.target.checked)}
                  style={{
                    width: "16px",
                    height: "16px",
                    cursor: "pointer",
                    accentColor: "var(--color-purple)"
                  }}
                />
                Upcoming Events Only
              </label>
            </div>

          </div>

          {/* Refresh Action */}
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
            <button 
              onClick={() => fetchEvents(true)} 
              className="btn btn-secondary"
              style={{ display: "flex", alignItems: "center", gap: "6px", padding: "10px 16px" }}
              disabled={refreshing}
            >
              <RefreshCw size={14} className={refreshing ? "spin-animation" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* Category Tabs Scroll Row */}
        <div 
          style={{ 
            display: "flex", 
            gap: "10px", 
            overflowX: "auto", 
            paddingBottom: "5px", 
            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
            paddingTop: "15px"
          }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className="badge"
              style={{
                cursor: "pointer",
                padding: "8px 16px",
                fontSize: "12px",
                border: selectedCategory === cat ? "1px solid var(--color-purple)" : "1px solid rgba(255, 255, 255, 0.06)",
                backgroundColor: selectedCategory === cat ? "rgba(168, 85, 247, 0.12)" : "rgba(13, 17, 39, 0.3)",
                color: selectedCategory === cat ? "var(--text-primary)" : "var(--text-secondary)",
                transition: "all 0.2s ease"
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid / State Views */}
      {loading ? (
        <div className="flex-center" style={{ minHeight: "200px", flexDirection: "column", gap: "15px" }}>
          <div style={{ width: "40px", height: "40px", border: "3px solid rgba(168, 85, 247, 0.2)", borderTopColor: "var(--color-purple)", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
          <span style={{ color: "var(--text-secondary)", fontSize: "14px", fontWeight: "500" }}>
            Scanning vibe networks...
          </span>
        </div>
      ) : events.length === 0 ? (
        <div 
          className="glass-card flex-center" 
          style={{ 
            minHeight: "250px", 
            flexDirection: "column", 
            gap: "15px",
            textAlign: "center",
            padding: "40px"
          }}
        >
          <SlidersHorizontal size={48} style={{ color: "var(--text-muted)" }} />
          <h3 style={{ fontSize: "20px" }}>No Events Found</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", maxWidth: "450px" }}>
            We couldn't find any upcoming events matching your filter selections. Try searching something else or expanding your parameters.
          </p>
          <button 
            onClick={() => { setSelectedCategory("All"); setSearchQuery(""); setUpcomingOnly(true); }}
            className="btn btn-primary"
            style={{ marginTop: "10px" }}
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid-cols-3">
          {events.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      )}

      {/* Dynamic Spin keyframe styling injection */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .spin-animation {
          animation: spin 1.2s linear infinite;
        }
      `}</style>

    </div>
  );
}
