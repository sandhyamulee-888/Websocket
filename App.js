import React from 'react';
import WebSocketDashboard from './components/WebSocketDashboard';
import './App.css';
import io from "socket.io-client";

function App() {
  return (
    <div className="App">
      <h1>📊 System Health Monitor</h1>
      <p>Watch real-time CPU, Memory, and Latency data</p>
      <WebSocketDashboard />
    </div>
  );
}

export default App;







