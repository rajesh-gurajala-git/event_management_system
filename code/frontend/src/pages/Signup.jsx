import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { UserPlus, Mail, Lock, User, Calendar } from "lucide-react";
import { api } from "../utils/api";

export default function Signup({ onLoginSuccess, addNotification }) {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("attendee"); // "attendee" or "organizer"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !fullName || !password) {
      setError("Please fill in all fields.");
      return;
    }
    
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    
    setError("");
    setLoading(true);
    
    try {
      const data = await api.post("/api/auth/signup", {
        email,
        full_name: fullName,
        password,
        role
      });
      
      // Save credentials locally
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      
      addNotification("Account registered successfully!", "success");
      
      // Trigger parent callback to update active user session state
      onLoginSuccess(data.user);
      
      // Navigate to dashboard
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed. Try again.");
      addNotification(err.message || "Registration failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-center animated-fade-in" style={{ minHeight: "85vh", paddingTop: "20px" }}>
      <div className="glass-card" style={{ maxWidth: "500px", width: "100%", padding: "40px" }}>
        
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <div className="flex-center" style={{ width: "50px", height: "50px", borderRadius: "12px", background: "rgba(6, 182, 212, 0.15)", border: "1px solid var(--border-emerald-glow)", margin: "0 auto 15px auto" }}>
            <UserPlus size={24} style={{ color: "var(--color-teal)" }} />
          </div>
          <h2 style={{ fontSize: "28px", fontWeight: "800" }}>Create Account</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginTop: "5px" }}>
            Unlock entries and start exploring vibes
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div 
            style={{ 
              padding: "12px 16px", 
              backgroundColor: "rgba(244, 63, 94, 0.1)", 
              border: "1px solid rgba(244, 63, 94, 0.3)", 
              borderRadius: "8px", 
              color: "var(--color-rose)", 
              fontSize: "14px", 
              marginBottom: "20px",
              fontWeight: "500"
            }}
          >
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          
          {/* Role Selection Glass-Cards */}
          <div className="form-group" style={{ marginBottom: "25px" }}>
            <label className="form-label">Join As</label>
            <div style={{ display: "flex", gap: "15px", marginTop: "5px" }}>
              
              {/* Attendee Selector */}
              <div 
                onClick={() => setRole("attendee")}
                style={{
                  flex: 1,
                  padding: "15px",
                  borderRadius: "10px",
                  border: `1.5px solid ${role === "attendee" ? "var(--color-teal)" : "rgba(255,255,255,0.06)"}`,
                  background: role === "attendee" ? "rgba(6, 182, 212, 0.08)" : "rgba(13, 17, 39, 0.4)",
                  boxShadow: role === "attendee" ? "var(--glow-teal)" : "none",
                  cursor: "pointer",
                  transition: "all 0.25s ease",
                  textAlign: "center"
                }}
              >
                <User size={20} style={{ color: role === "attendee" ? "var(--color-teal)" : "var(--text-muted)", marginBottom: "6px" }} />
                <span style={{ display: "block", fontSize: "14px", fontWeight: "700", color: role === "attendee" ? "var(--text-primary)" : "var(--text-secondary)" }}>
                  Attendee
                </span>
                <span style={{ display: "block", fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Discover & book event tickets.
                </span>
              </div>

              {/* Organizer Selector */}
              <div 
                onClick={() => setRole("organizer")}
                style={{
                  flex: 1,
                  padding: "15px",
                  borderRadius: "10px",
                  border: `1.5px solid ${role === "organizer" ? "var(--color-purple)" : "rgba(255,255,255,0.06)"}`,
                  background: role === "organizer" ? "rgba(168, 85, 247, 0.08)" : "rgba(13, 17, 39, 0.4)",
                  boxShadow: role === "organizer" ? "var(--glow-purple)" : "none",
                  cursor: "pointer",
                  transition: "all 0.25s ease",
                  textAlign: "center"
                }}
              >
                <Calendar size={20} style={{ color: role === "organizer" ? "var(--color-purple)" : "var(--text-muted)", marginBottom: "6px" }} />
                <span style={{ display: "block", fontSize: "14px", fontWeight: "700", color: role === "organizer" ? "var(--text-primary)" : "var(--text-secondary)" }}>
                  Organizer
                </span>
                <span style={{ display: "block", fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Create & manage registrations.
                </span>
              </div>

            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <div style={{ position: "relative" }}>
              <User 
                size={16} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input
                id="reg-name"
                type="text"
                placeholder="Rajesh Kumar"
                className="form-input"
                style={{ width: "100%", paddingLeft: "42px" }}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address</label>
            <div style={{ position: "relative" }}>
              <Mail 
                size={16} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input
                id="reg-email"
                type="email"
                placeholder="you@example.com"
                className="form-input"
                style={{ width: "100%", paddingLeft: "42px" }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: "30px" }}>
            <label className="form-label" htmlFor="reg-password">Password</label>
            <div style={{ position: "relative" }}>
              <Lock 
                size={16} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input
                id="reg-password"
                type="password"
                placeholder="At least 6 characters"
                className="form-input"
                style={{ width: "100%", paddingLeft: "42px" }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: "25px", fontSize: "14px", color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--color-teal)", fontWeight: "600" }}>
            Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}
