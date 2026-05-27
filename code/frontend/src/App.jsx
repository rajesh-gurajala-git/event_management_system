import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { CheckCircle, AlertTriangle, Info } from "lucide-react";

// Components
import Navbar from "./components/Navbar";

// Pages
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import EventDetails from "./pages/EventDetails";
import EventForm from "./pages/EventForm";

function ProtectedRoute({ children, user, allowedRoles = [] }) {
  if (!localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // Check for existing session on mount
  useEffect(() => {
    const cachedUser = localStorage.getItem("user");
    const cachedToken = localStorage.getItem("token");
    if (cachedUser && cachedToken) {
      try {
        setUser(JSON.parse(cachedUser));
      } catch (err) {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }
  }, []);

  const addNotification = (message, type = "success") => {
    const id = Date.now();
    setNotifications((prev) => [...prev, { id, message, type }]);

    // Auto-remove notification after 4 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    addNotification("Logged out successfully.", "info");
  };

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
  };

  return (
    <Router>
      <div className="app-container">
        
        {/* Sticky blur Navbar */}
        <Navbar user={user} onLogout={handleLogout} />
        
        {/* Main page container spacing */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Landing addNotification={addNotification} />} />
            
            <Route 
              path="/login" 
              element={<Login onLoginSuccess={handleLoginSuccess} addNotification={addNotification} />} 
            />
            
            <Route 
              path="/signup" 
              element={<Signup onLoginSuccess={handleLoginSuccess} addNotification={addNotification} />} 
            />
            
            <Route 
              path="/events/:id" 
              element={<EventDetails user={user} addNotification={addNotification} />} 
            />

            {/* Guarded Routes */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute user={user}>
                  <Dashboard user={user} addNotification={addNotification} />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/create-event" 
              element={
                <ProtectedRoute user={user} allowedRoles={["organizer"]}>
                  <EventForm user={user} addNotification={addNotification} />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/edit-event/:id" 
              element={
                <ProtectedRoute user={user} allowedRoles={["organizer"]}>
                  <EventForm user={user} addNotification={addNotification} />
                </ProtectedRoute>
              } 
            />

            {/* Fallback redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Global Floating Toast container */}
        <div className="toast-container">
          {notifications.map((n) => (
            <div key={n.id} className={`toast toast-${n.type}`}>
              {n.type === "success" && <CheckCircle size={18} style={{ color: "var(--color-emerald)" }} />}
              {n.type === "error" && <AlertTriangle size={18} style={{ color: "var(--color-rose)" }} />}
              {n.type === "info" && <Info size={18} style={{ color: "var(--color-teal)" }} />}
              <span>{n.message}</span>
            </div>
          ))}
        </div>

      </div>
    </Router>
  );
}