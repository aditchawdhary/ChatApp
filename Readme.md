# FastAPI Real-Time Chat Application

A modern, real-time chat application built with FastAPI, WebSockets, and async Python.

## Features

- ✨ Real-time messaging using WebSockets
- 🚀 Fully async Python backend with FastAPI
- 👥 Multiple users can chat simultaneously
- 📜 Chat history (last 100 messages)
- 💬 System notifications for user join/leave events
- 🎨 Beautiful, responsive UI
- 🔒 XSS protection with HTML escaping

## Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

## Installation

1. Install the required dependencies:

```bash
pip install -r requirements.txt
```

## Running the Application

1. Start the server:

```bash
python main.py
```

Or alternatively:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

2. Open your browser and navigate to:

```
http://localhost:8000
```

3. Enter a username and start chatting!

## How It Works

### Backend (main.py)

- **FastAPI**: Modern web framework for building APIs
- **WebSocket**: Real-time bidirectional communication
- **Async/Await**: All endpoints use async for non-blocking operations
- **ConnectionManager**: Manages active WebSocket connections and message broadcasting

### API Endpoints

- `GET /` - Serves the chat interface
- `GET /api/history` - Returns chat message history
- `GET /api/users` - Returns count of active users
- `WebSocket /ws/{username}` - WebSocket endpoint for real-time chat

### Frontend (index.html)

- Vanilla JavaScript (no frameworks required)
- WebSocket API for real-time communication
- Responsive design with modern CSS
- Automatic message history loading

## Testing

To test with multiple users:

1. Open the application in multiple browser windows/tabs
2. Enter different usernames in each window
3. Start sending messages - they'll appear in real-time across all windows

## Architecture

```
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│   Client 1  │          │   Client 2  │          │   Client 3  │
│  (Browser)  │          │  (Browser)  │          │  (Browser)  │
└──────┬──────┘          └──────┬──────┘          └──────┬──────┘
       │                        │                        │
       │         WebSocket      │      WebSocket         │
       └────────────┬───────────┴───────────┬────────────┘
                    │                       │
                    ▼                       ▼
            ┌───────────────────────────────────┐
            │      FastAPI Server (Async)       │
            │  ┌─────────────────────────────┐  │
            │  │   ConnectionManager         │  │
            │  │  - Active connections list  │  │
            │  │  - Chat history (100 msgs)  │  │
            │  │  - Broadcast to all clients │  │
            │  └─────────────────────────────┘  │
            └───────────────────────────────────┘
```

## Key Features Explained

### Async Programming

All I/O operations are async, allowing the server to handle many concurrent connections efficiently:

```python
async def broadcast(self, message: Dict):
    for connection in self.active_connections:
        await connection.send_text(message_json)
```

### WebSocket Communication

Real-time bidirectional communication between client and server:

```javascript
ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    displayMessage(data);
};
```

### Message Broadcasting

When a user sends a message, it's immediately broadcast to all connected clients:

1. Client sends message via WebSocket
2. Server receives message
3. Server broadcasts to all active connections
4. All clients receive and display the message

## Customization

You can easily customize:

- **Message history limit**: Change the `100` in `ConnectionManager.broadcast()`
- **Port**: Modify the port in `uvicorn.run()` or command line
- **Styling**: Edit the CSS in `index.html`
- **Message format**: Modify the message dictionary structure

## Production Deployment

For production, consider:

1. Using a production ASGI server (uvicorn with workers)
2. Adding authentication and authorization
3. Persisting messages to a database
4. Implementing rate limiting
5. Adding SSL/TLS for secure WebSocket connections (wss://)
6. Using Redis for message pub/sub in multi-server setups

## Troubleshooting

**WebSocket won't connect:**
- Check if the server is running
- Ensure no firewall is blocking port 8000
- Check browser console for error messages

**Messages not appearing:**
- Check WebSocket connection status (header shows connection state)
- Verify browser WebSocket support

## License

MIT License - Feel free to use and modify!