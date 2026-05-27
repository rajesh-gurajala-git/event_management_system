from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active_connections = {}

    async def connect(self, room_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.setdefault(room_id, [])
        self.active_connections[room_id].append(websocket)

    def disconnect(self, room_id: str, websocket: WebSocket):
        connections = self.active_connections.get(room_id, [])

        if websocket in connections:
            connections.remove(websocket)

        if not connections and room_id in self.active_connections:
            del self.active_connections[room_id]

    async def broadcast(self, room_id: str, data: dict):
        connections = list(self.active_connections.get(room_id, []))

        for connection in connections:
            try:
                await connection.send_json(data)
            except Exception:
                self.disconnect(room_id, connection)

    def get_online_users(self, room_id: str):
        return len(self.active_connections.get(room_id, []))


manager = ConnectionManager()