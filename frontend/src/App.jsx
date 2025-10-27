import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [username, setUsername] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('🔴 Disconnected');
  const [ws, setWs] = useState(null);
  const messagesEndRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat history
  const loadHistory = async () => {
    try {
      const protocol = window.location.protocol;
      const host = window.location.hostname;
      const response = await fetch(`${protocol}//${host}:8000/api/history`);
      const data = await response.json();
      if (data && Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else {
        console.warn('No messages in history response');
        setMessages([]);
      }
    } catch (error) {
      console.error('Error loading history:', error);
      setMessages([]);
    }
  };

  // Connect to WebSocket
  const connectWebSocket = (user) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname; // Gets current hostname (IP or localhost)
    const wsUrl = `${protocol}//${host}:8000/ws/${encodeURIComponent(user)}`;

    console.log('Attempting to connect to:', wsUrl);
    setConnectionStatus('🟡 Connecting...');

    const websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('WebSocket connected!');
      setConnectionStatus('🟢 Connected');
    };

    websocket.onmessage = (event) => {
      console.log('Received message:', event.data);
      const data = JSON.parse(event.data);
      setMessages((prev) => [...prev, data]);
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
      setConnectionStatus('🔴 Connection Error');
    };

    websocket.onclose = (event) => {
      console.log('WebSocket closed:', event.code, event.reason);
      setConnectionStatus('🔴 Disconnected');
      
      // Attempt to reconnect after 3 seconds
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      reconnectTimeoutRef.current = setTimeout(() => {
        console.log('Attempting to reconnect...');
        connectWebSocket(user);
      }, 3000);
    };

    setWs(websocket);
  };

  // Handle login
  const handleLogin = (e) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    
    if (!trimmedUsername) {
      alert('Please enter a username');
      return;
    }
    
    setIsLoggedIn(true);
    loadHistory();
    connectWebSocket(trimmedUsername);
  };

  // Send message
  const handleSendMessage = (e) => {
    e.preventDefault();
    const message = inputMessage.trim();
    
    if (message && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(message);
      setInputMessage('');
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (ws) {
        ws.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [ws]);

  // Format timestamp
  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // Render message
  const renderMessage = (msg, index) => {
    const isOwn = msg.username === username && msg.type !== 'system';
    const isSystem = msg.type === 'system';

    return (
      <div 
        key={index} 
        className={`message ${isOwn ? 'own' : ''} ${isSystem ? 'system' : ''}`}
      >
        {!isSystem && (
          <div className="username">{msg.username}</div>
        )}
        <div className="content">{msg.message}</div>
        {!isSystem && (
          <div className="timestamp">{formatTimestamp(msg.timestamp)}</div>
        )}
      </div>
    );
  };

  return (
    <div className="app-container">
      <div className="container">
        <div className="header">
          <h1>🚀 FastAPI Chat</h1>
          <div className="status">{connectionStatus}</div>
        </div>

        {!isLoggedIn ? (
          <div className="login-container">
            <h2>Welcome! Enter your username</h2>
            <form onSubmit={handleLogin}>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                maxLength={20}
                autoFocus
              />
              <button type="submit">Join Chat</button>
            </form>
          </div>
        ) : (
          <div className="chat-container">
            <div className="messages">
              {messages.map((msg, index) => renderMessage(msg, index))}
              <div ref={messagesEndRef} />
            </div>
            
            <form className="input-container" onSubmit={handleSendMessage}>
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Type a message..."
                disabled={connectionStatus !== '🟢 Connected'}
              />
              <button 
                type="submit"
                disabled={connectionStatus !== '🟢 Connected' || !inputMessage.trim()}
              >
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;