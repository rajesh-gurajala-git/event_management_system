import React, { useEffect, useRef, useState } from "react";

const WS_BASE_URL = "ws://localhost:8000";

export default function EventGroupChat({ eventId, token, addNotification }) {
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!eventId || !token) return;

    setMessages([]);
    setOnlineUsers(0);
    setConnected(false);

    const wsUrl = `${WS_BASE_URL}/api/chat/ws/${eventId}?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log("Event group chat connected");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "message") {
          setMessages((prev) => {
            if (prev.find((m) => m.id === data.id)) return prev;
            return [...prev, data];
          });
        }

        if (data.type === "online_users") {
          setOnlineUsers(data.count);
        }
      } catch (err) {
        console.log("Chat message parse error:", err);
      }
    };

    ws.onerror = (err) => {
      // Do not call addNotification here. A notification updates App state and can remount routes in dev.
      console.log("Event group chat socket error:", err);
    };

    ws.onclose = (event) => {
      setConnected(false);
      console.log("Event group chat disconnected", event.code, event.reason || "");
    };

    return () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }

      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [eventId, token]);

  const sendMessage = (e) => {
    e.preventDefault();

    const trimmed = content.trim();
    if (!trimmed) return;

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      addNotification && addNotification("Chat is not connected.", "error");
      return;
    }

    wsRef.current.send(
      JSON.stringify({
        type: "message",
        content: trimmed,
      })
    );

    setContent("");
  };

  return (
    <div className="glass-card" style={{ marginTop: "25px" }}>
      <div className="flex-row-between" style={{ marginBottom: "15px" }}>
        <h3 style={{ fontSize: "18px", fontWeight: "700" }}>
          Event Group Chat
        </h3>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <span className={`badge ${connected ? "badge-emerald" : "badge-teal"}`} style={{ fontSize: "10px" }}>
            {connected ? "connected" : "connecting"}
          </span>
          <span className="badge badge-teal" style={{ fontSize: "10px" }}>
            {onlineUsers} online
          </span>
        </div>
      </div>

      <div
        style={{
          height: "260px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "14px",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "10px",
          marginBottom: "15px",
          backgroundColor: "rgba(255,255,255,0.02)",
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-secondary)",
              fontSize: "13px",
            }}
          >
            No messages yet. Start the event discussion.
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id}>
              <div
                style={{
                  fontSize: "12px",
                  color: "var(--color-purple)",
                  fontWeight: "700",
                  marginBottom: "3px",
                }}
              >
                {msg.username}
              </div>

              <div style={{ fontSize: "14px", color: "var(--text-primary)" }}>
                {msg.content}
              </div>

              <div
                style={{
                  fontSize: "10px",
                  color: "var(--text-muted)",
                  marginTop: "3px",
                }}
              >
                {new Date(msg.timestamp).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={sendMessage} style={{ display: "flex", gap: "10px" }}>
        <input
          className="form-input"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Type message..."
        />

        <button className="btn btn-primary" type="submit" disabled={!connected}>
          Send
        </button>
      </form>
    </div>
  );
}