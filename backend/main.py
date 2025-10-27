from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict
from datetime import datetime
import asyncio
import json
import os

app = FastAPI(title="Chat Application")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins = [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:8000",
      "http://127.0.0.1:8000"
    ],
    allow_credentials=True,
    allow_methods = ["*"],
    allow_headers = ["*"],
)

# Store active connections and chat history
class ConnectionManager:
  def __init__(self):
    self.active_connections: List[WebSocket] = []
    self.chat_history: List[Dict] = []

  async def connect(self, websocket: WebSocket):
    await websocket.accept()
    self.active_connections.append(websocket)

  def disconnect(self, websocket: WebSocket):
    self.active_connections.remove(websocket)

  async def broadcast(self, message: Dict):
    """Send message to all connected clients"""
    self.chat_history.append(message)
    # Keep only last 100 messages
    if len(self.chat_history) > 100:
      self.chat_history = self.chat_history[-100:]
    
    message_json = json.dumps(message)
    for connection in self.active_connections:
      try:
        await connection.send_text(message_json)
      except Exception as e:
        print(f"Error sending message: {e}")
  
  def get_history(self) -> List[Dict]:
    return self.chat_history

manager = ConnectionManager()

@app.get("/")
async def get_index():
  """Serve the chat interface"""
  current_dir = os.path.dirname(os.path.abspath(__file__))
  html_file = os.path.join(current_dir, "index.html")
  
  try:
      with open(html_file, "r", encoding = "utf-8") as f:
        html_content = f.read()
      return HTMLResponse(content=html_content)
  except FileNotFoundError:
      return HTMLResponse(
          content="<h1>Error: index.html not found</h1><p>Please ensure index.html is in the same directory as main.py</p>",
          status_code=500
      )

@app.get("/api/history")
async def get_chat_history():
  """Get chat message history"""
  return {"messages": manager.get_history()}

@app.websocket("/ws/{username}")
async def websocket_endpoint(websocket: WebSocket, username: str):
  """WebSocket endpoint for real-time chat"""
  print(f"[DEBUG] New connection attempt from: {username}")
  await manager.connect(websocket)
  print(f"[DEBUG] {username} connected successfully")

  # Send join notification
  join_message = {
    "type": "system",
    "message": f"{username} joined the chat",
    "timestamp": datetime.now().isoformat(),
    "username": "system"
  }
  await manager.broadcast(join_message)

  try:
      while True:
          # Receive message from client
          data = await websocket.receive_text()

          # Create message object
          message = {
            "type": "message",
            "message": data,
            "username": username,
            "timestamp": datetime.now().isoformat()
          }

          # Broadcast to all connected clients
          await manager.broadcast(message)
  
  except WebSocketDisconnect:
      manager.disconnect(websocket)
      print(f"[DEBUG] {username} disconnected")

      # Send leave notification
      leave_message = {
          "type": "system",
          "message": f"{username} left the chat",
          "timestamp": datetime.now().isoformat(),
          "username": "System"
      }
      await manager.broadcast(leave_message)
  except Exception as e:
      print(f"[ERROR] WebSocket error for {username}: {e}")
      manager.disconnect(websocket)

@app.get("/api/users")
async def get_active_users():
    """Get count of active users"""
    return {"active_users": len(manager.active_connections)}

if __name__ == "__main__":
    import uvicorn
    print(f"📁 Looking for index.html in: {os.path.dirname(os.path.abspath(__file__))}")
    print("="*50 + "\n")
    print("🚀 Starting FastAPI Chat Server")
    print("="*50 + "\n")
    print(f"📍 API Server: http://localhost:8000")
    print(f"📍 React App: http://localhost:3000")
    print("="*50 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)
