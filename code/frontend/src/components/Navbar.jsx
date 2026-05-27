import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Calendar, LayoutDashboard, LogOut, PlusCircle, LogIn, UserPlus } from "lucide-react";

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar scrolled">
      <div className="nav-brand" onClick={() => navigate("/")}>
        <Calendar size={28} />
        <span>VibePass</span>
      </div>
      
      <nav className="nav-links">
        <Link to="/" className={`nav-link ${isActive("/") ? "active" : ""}`}>
          Discover
        </Link>
        
        {user ? (
          <>
            <Link 
              to="/dashboard" 
              className={`nav-link ${isActive("/dashboard") ? "active" : ""}`}
            >
              <LayoutDashboard size={16} style={{ verticalAlign: "middle", marginRight: "5px" }} />
              Dashboard
            </Link>
            
            {user.role === "organizer" && (
              <Link 
                to="/create-event" 
                className={`nav-link ${isActive("/create-event") ? "active" : ""}`}
              >
                <PlusCircle size={16} style={{ verticalAlign: "middle", marginRight: "5px" }} />
                Create Event
              </Link>
            )}
            
            <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
              <span className={`badge ${user.role === "organizer" ? "badge-purple" : "badge-teal"}`}>
                {user.role === "organizer" ? "Organizer" : "Attendee"}
              </span>
              <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-primary)" }}>
                {user.full_name}
              </span>
              <button 
                onClick={onLogout}
                className="btn btn-secondary btn-icon"
                title="Logout"
                style={{ width: "36px", height: "36px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <LogOut size={16} />
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <Link to="/login" className="btn btn-secondary" style={{ padding: "8px 16px", borderRadius: "8px" }}>
              <LogIn size={15} style={{ marginRight: "6px" }} />
              Sign In
            </Link>
            <Link to="/signup" className="btn btn-primary" style={{ padding: "8px 16px", borderRadius: "8px" }}>
              <UserPlus size={15} style={{ marginRight: "6px" }} />
              Register
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
