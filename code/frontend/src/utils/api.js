const API_BASE_URL = "http://localhost:8000";

/**
 * Custom request wrapper that automatically injects JWT Bearer headers
 * and handles auth-flushing on 401.
 */
async function request(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  const config = {
    ...options,
    headers,
  };
  
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, config);
    
    // Automatically log out if token is rejected/expired
    if (response.status === 401 && !endpoint.includes("/auth/login") && !endpoint.includes("/auth/signup")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login?session_expired=true";
      throw new Error("Session expired. Please log in again.");
    }
    
    const data = await response.json();
    
    if (!response.ok) {
      const errorMsg = data?.detail || "An unexpected error occurred.";
      throw new Error(errorMsg);
    }
    
    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    throw error;
  }
}

export const api = {
  get: (endpoint, options) => request(endpoint, { method: "GET", ...options }),
  post: (endpoint, body, options) => request(endpoint, { method: "POST", body: JSON.stringify(body), ...options }),
  put: (endpoint, body, options) => request(endpoint, { method: "PUT", body: JSON.stringify(body), ...options }),
  delete: (endpoint, options) => request(endpoint, { method: "DELETE", ...options }),
};
