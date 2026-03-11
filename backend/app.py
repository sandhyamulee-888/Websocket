from flask import Flask
from flask_socketio import SocketIO
import psutil

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*")

thread = None

def send_data():
    while True:
        socketio.sleep(2)
        
        # We only send CPU and Memory now. Latency is handled separately!
        data = {
            'cpu': psutil.cpu_percent(interval=0.1),
            'memory': psutil.virtual_memory().percent
        }
        
        print("Sending System Data:", data)
        socketio.emit('system-health', data)

# --- NEW LATENCY LISTENER ---
@socketio.on('ping_server')
def handle_ping():
    # Returning a value instantly triggers the callback on the React frontend
    return "pong" 

@socketio.on('connect')
def handle_connect():
    global thread
    print("✅ Client connected")
    if thread is None:
        thread = socketio.start_background_task(send_data)

@socketio.on('disconnect')
def handle_disconnect():
    print("❌ Client disconnected")

if __name__ == '__main__':
    print("🚀 Server starting on http://localhost:5000")
    socketio.run(app, port=5000, debug=True)