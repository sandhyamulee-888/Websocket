import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './WebSocketDashboard.css';

const WebSocketDashboard = () => {
  // State variables - these are like containers for our data
  const [isConnected, setIsConnected] = useState(false); // Tracks if we're connected to server
  const [cpu, setCpu] = useState(0); // CPU usage value
  const [memory, setMemory] = useState(0); // Memory usage value
  const [latency, setLatency] = useState(0); // Latency value
  const [messageHistory, setMessageHistory] = useState([]); // Stores last 10 messages
  
  // useRef is like a box that can hold a value without causing re-renders
  const socketRef = useRef(null);
// Function to connect to WebSocket server
  const connectToServer = () => {
    socketRef.current = io("http://localhost:5000");    
    
    socketRef.current.on('connect', () => {
      console.log('✅ Connected to server!');
      setIsConnected(true);

      // --- NEW REAL LATENCY CHECKER ---
      // Start pinging the server every 2 seconds to measure real latency
      const pingInterval = setInterval(() => {
        if (socketRef.current && socketRef.current.connected) {
          const start = Date.now();
          
          // Send 'ping_server' to Flask. The empty function () => {} runs when Flask replies.
          socketRef.current.emit('ping_server', () => {
            const duration = Date.now() - start;
            setLatency(duration); // Update the React state with the real millisecond count!
          });
        }
      }, 2000);

      // Save the interval to the socket object so we can clear it when we disconnect
      socketRef.current.pingInterval = pingInterval;
    });
    
    socketRef.current.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setIsConnected(false);
      // Stop checking latency when disconnected
      clearInterval(socketRef.current?.pingInterval);
    });
    
    socketRef.current.on('system-health', (data) => {
      console.log('📨 Received data:', data);
      
      setCpu(data.cpu);
      setMemory(data.memory);
      // Removed setLatency(data.latency) because we calculate it ourselves now!
      
      // Keep track of the current latency for the history log
      setLatency((currentLatency) => {
        const newMessage = {
          time: new Date().toLocaleTimeString(),
          cpu: data.cpu,
          memory: data.memory,
          latency: currentLatency // Use the real measured latency
        };
        
        setMessageHistory(prevHistory => {
          return [newMessage, ...prevHistory].slice(0, 10);
        });
        
        return currentLatency;
      });
    });
    
    socketRef.current.on('connect_error', (error) => {
      console.log('⚠️ Connection error:', error);
      setIsConnected(false);
    });
  };

  // Function to disconnect from server
  const disconnectFromServer = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    }
  };

  // Toggle between connect and disconnect
  const handleToggleConnection = () => {
    if (isConnected) {
      disconnectFromServer();
    } else {
      connectToServer();
    }
  };

  // Cleanup when component is removed (unmounted)
  useEffect(() => {
    // This runs when component is removed from screen
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []); // Empty array means this runs only once when component mounts

  // Helper function to get color based on value
  const getValueColor = (value, type) => {
    if (type === 'latency') {
      if (value < 100) return '#4CAF50'; // Good - green
      if (value < 200) return '#FF9800'; // Warning - orange
      return '#F44336'; // Bad - red
    } else {
      // For CPU and Memory
      if (value < 50) return '#4CAF50'; // Good - green
      if (value < 80) return '#FF9800'; // Warning - orange
      return '#F44336'; // Bad - red
    }
  };

  return (
    <div className="dashboard">
      {/* Connection Status Section */}
      <div className="status-section">
        <h2>Connection Status</h2>
        <div className="connection-indicator">
          {/* This shows red/green light */}
          <div className={`status-light ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </div>
          <button 
            onClick={handleToggleConnection}
            className={`toggle-btn ${isConnected ? 'disconnect-btn' : 'connect-btn'}`}
          >
            {isConnected ? 'Disconnect' : 'Connect'}
          </button>
        </div>
      </div>

      {/* Live Data Section */}
      <div className="data-section">
        <h2>Live System Health</h2>
        <div className="metrics-grid">
          {/* CPU Card */}
          <div className="metric-card">
            <div className="metric-title">
              <span>💻 CPU Usage</span>
            </div>
            <div 
              className="metric-value"
              style={{ color: getValueColor(cpu, 'cpu') }}
            >
              {isConnected ? cpu.toFixed(1) + '%' : '---'}
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill"
                style={{ 
                  width: isConnected ? cpu + '%' : '0%',
                  backgroundColor: getValueColor(cpu, 'cpu')
                }}
              ></div>
            </div>
          </div>

          {/* Memory Card */}
          <div className="metric-card">
            <div className="metric-title">
              <span>🧠 Memory Usage</span>
            </div>
            <div 
              className="metric-value"
              style={{ color: getValueColor(memory, 'memory') }}
            >
              {isConnected ? memory.toFixed(1) + '%' : '---'}
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill"
                style={{ 
                  width: isConnected ? memory + '%' : '0%',
                  backgroundColor: getValueColor(memory, 'memory')
                }}
              ></div>
            </div>
          </div>

          {/* Latency Card */}
          <div className="metric-card">
            <div className="metric-title">
              <span>⏱️ Latency</span>
            </div>
            <div 
              className="metric-value"
              style={{ color: getValueColor(latency, 'latency') }}
            >
              {isConnected ? latency.toFixed(0) + 'ms' : '---'}
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill"
                style={{ 
                  width: isConnected ? Math.min(latency/3, 100) + '%' : '0%',
                  backgroundColor: getValueColor(latency, 'latency')
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* History Log Section */}
      <div className="history-section">
        <h2>History Log (Last 10 Messages)</h2>
        {messageHistory.length === 0 ? (
          <p className="no-data">No messages yet. Click Connect to start receiving data.</p>
        ) : (
          <div className="history-list">
            {messageHistory.map((msg, index) => (
              <div key={index} className="history-item">
                <span className="history-time">{msg.time}</span>
                <span className="history-cpu" style={{ color: getValueColor(msg.cpu, 'cpu') }}>
                  CPU: {msg.cpu.toFixed(1)}%
                </span>
                <span className="history-memory" style={{ color: getValueColor(msg.memory, 'memory') }}>
                  Memory: {msg.memory.toFixed(1)}%
                </span>
                <span className="history-latency" style={{ color: getValueColor(msg.latency, 'latency') }}>
                  Latency: {msg.latency.toFixed(0)}ms
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="instructions">
        <p>💡 Tip: Click "Connect" to start receiving data from the server</p>
      </div>
    </div>
  );
};

export default WebSocketDashboard;