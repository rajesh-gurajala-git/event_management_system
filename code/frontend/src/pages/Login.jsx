import React, { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { LogIn, Mail, Lock } from "lucide-react";
import { api } from "../utils/api";

export default function Login({ onLoginSuccess, addNotification }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("session_expired")) {
      setError("Your session has expired. Please log in again.");
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    
    setError("");
    setLoading(true);
    
    try {
      const data = await api.post("/api/auth/login", { email, password });
      
      // Save credentials locally
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      
      addNotification("Successfully logged in!", "success");
      
      // Trigger parent callback to update active user session state
      onLoginSuccess(data.user);
      
      // Navigate to dashboard
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Invalid credentials.");
      addNotification(err.message || "Invalid credentials.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-center animated-fade-in" style={{ minHeight: "75vh" }}>
      <div className="glass-card" style={{ maxWidth: "450px", width: "100%", padding: "40px" }}>
        
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "35px" }}>
          <div className="flex-center" style={{ width: "50px", height: "50px", borderRadius: "12px", background: "rgba(168, 85, 247, 0.15)", border: "1px solid var(--border-purple-glow)", margin: "0 auto 15px auto" }}>
            <LogIn size={24} style={{ color: "var(--color-purple)" }} />
          </div>
          <h2 style={{ fontSize: "28px", fontWeight: "800" }}>Welcome Back</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginTop: "5px" }}>
            Sign in to discover and manage events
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
              marginBottom: "25px",
              fontWeight: "500"
            }}
          >
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <div style={{ position: "relative" }}>
              <Mail 
                size={16} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input
                id="login-email"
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
            <div className="flex-row-between">
              <label className="form-label" htmlFor="login-password">Password</label>
            </div>
            <div style={{ position: "relative" }}>
              <Lock 
                size={16} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input
                id="login-password"
                type="password"
                placeholder="••••••••"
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
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: "30px", fontSize: "14px", color: "var(--text-secondary)" }}>
          Don't have an account?{" "}
          <Link to="/signup" style={{ color: "var(--color-purple)", fontWeight: "600" }}>
            Create one
          </Link>
        </div>

      </div>
    </div>
  );
}
