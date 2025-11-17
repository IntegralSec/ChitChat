const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Store active rooms and their connections
const rooms = new Map();

// Serve static files from the React build
app.use(express.static(path.join(__dirname, 'build')));

// Enhanced HTML status page for signaling server
const statusPage = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ChitChat Signaling Server - Status</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 1000px;
            margin: 0 auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #333;
            min-height: 100vh;
        }
        .container {
            background: white;
            border-radius: 12px;
            padding: 40px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        h1 {
            color: #2c3e50;
            margin-bottom: 10px;
            font-size: 2.5rem;
            text-align: center;
        }
        .subtitle {
            text-align: center;
            color: #6c757d;
            margin-bottom: 30px;
            font-size: 1.1rem;
        }
        .status {
            display: inline-block;
            padding: 8px 16px;
            border-radius: 25px;
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 30px;
            text-align: center;
            width: 100%;
        }
        .status.online {
            background-color: #d4edda;
            color: #155724;
            border: 2px solid #28a745;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 25px;
            margin: 30px 0;
        }
        .stat-card {
            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
            padding: 25px;
            border-radius: 10px;
            text-align: center;
            border: 1px solid #dee2e6;
            transition: transform 0.2s ease;
        }
        .stat-card:hover {
            transform: translateY(-2px);
        }
        .stat-number {
            font-size: 2.5em;
            font-weight: bold;
            color: #007bff;
            margin-bottom: 5px;
        }
        .stat-label {
            color: #6c757d;
            font-size: 1rem;
            font-weight: 500;
        }
        .room-list {
            margin-top: 30px;
        }
        .room-list h3 {
            color: #2c3e50;
            margin-bottom: 20px;
            font-size: 1.5rem;
        }
        .room-item {
            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
            padding: 20px;
            margin: 15px 0;
            border-radius: 10px;
            border-left: 5px solid #007bff;
            transition: transform 0.2s ease;
        }
        .room-item:hover {
            transform: translateX(5px);
        }
        .room-id {
            font-weight: bold;
            color: #2c3e50;
            font-size: 1.2rem;
            margin-bottom: 5px;
        }
        .room-participants {
            color: #6c757d;
            font-size: 1rem;
        }
        .no-rooms {
            text-align: center;
            color: #6c757d;
            font-style: italic;
            padding: 40px;
            background: #f8f9fa;
            border-radius: 10px;
            border: 2px dashed #dee2e6;
        }
        .footer {
            margin-top: 40px;
            text-align: center;
            color: #6c757d;
            font-size: 0.95rem;
            padding-top: 20px;
            border-top: 1px solid #dee2e6;
        }
        .app-link {
            display: inline-block;
            margin-top: 20px;
            padding: 15px 30px;
            background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            transition: transform 0.2s ease;
        }
        .app-link:hover {
            transform: translateY(-2px);
            background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
        }
        .server-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
            margin: 20px 0;
            border: 1px solid #dee2e6;
        }
        .server-info h4 {
            color: #2c3e50;
            margin-bottom: 10px;
        }
        .server-info p {
            margin: 5px 0;
            color: #6c757d;
        }
        .uptime {
            font-family: monospace;
            background: #e9ecef;
            padding: 5px 10px;
            border-radius: 5px;
            color: #495057;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>ChitChat Signaling Server</h1>
        <p class="subtitle">Real-time WebRTC signaling and room management</p>
        <div class="status online">🟢 Server Online & Operational</div>
        
        <div class="stats">
            <div class="stat-card">
                <div class="stat-number" id="total-connections">0</div>
                <div class="stat-label">Active WebSocket Connections</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="total-rooms">0</div>
                <div class="stat-label">Active Video Chat Rooms</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="total-participants">0</div>
                <div class="stat-label">Total Participants</div>
            </div>
        </div>
        
        <div class="server-info">
            <h4>Server Information</h4>
            <p><strong>Status:</strong> <span class="uptime">Running</span></p>
            <p><strong>WebSocket Endpoint:</strong> <span class="uptime">ws://localhost:${process.env.PORT || 3000}</span></p>
            <p><strong>HTTP Endpoint:</strong> <span class="uptime">http://localhost:${process.env.PORT || 3000}</span></p>
            <p><strong>Last Updated:</strong> <span class="uptime" id="last-updated">${new Date().toLocaleString()}</span></p>
        </div>
        
        <div class="room-list">
            <h3>Active Video Chat Rooms</h3>
            <div id="rooms-container">
                <div class="no-rooms">No active rooms - Create a room to get started!</div>
            </div>
        </div>
        
        <div class="footer">
            <p>ChitChat Signaling Server v1.0.0 | Unified Architecture</p>
            <p>Integrated with frontend application - No wildcard certificates required</p>
            <a href="/" class="app-link">🚀 Launch ChitChat App</a>
        </div>
    </div>
    
    <script>
        // Update timestamp
        function updateTimestamp() {
            document.getElementById('last-updated').textContent = new Date().toLocaleString();
        }
        
        // Auto-refresh the page every 10 seconds to show updated stats
        setTimeout(() => {
            updateTimestamp();
            location.reload();
        }, 10000);
        
        // Update timestamp every second
        setInterval(updateTimestamp, 1000);
    </script>
</body>
</html>
`;

// HTTP request handler for status page
app.get('/status', (req, res) => {
  // Calculate current stats
  const totalConnections = wss.clients.size;
  const totalRooms = rooms.size;
  const totalParticipants = Array.from(rooms.values()).reduce((sum, room) => {
    return sum + (room.host ? 1 : 0) + (room.guest ? 1 : 0);
  }, 0);
  
  // Generate room list HTML
  let roomsHtml = '';
  if (rooms.size === 0) {
    roomsHtml = '<div class="no-rooms">No active rooms</div>';
  } else {
    roomsHtml = Array.from(rooms.entries()).map(([roomId, room]) => {
      const participants = (room.host ? 1 : 0) + (room.guest ? 1 : 0);
      return `
        <div class="room-item">
          <div class="room-id">Room: ${roomId}</div>
          <div class="room-participants">${participants}/2 participants</div>
        </div>
      `;
    }).join('');
  }
  
  // Replace placeholders in the HTML
  const finalHtml = statusPage
    .replace('${process.env.PORT || 3000}', process.env.PORT || 3000)
    .replace('id="total-connections">0', `id="total-connections">${totalConnections}`)
    .replace('id="total-rooms">0', `id="total-rooms">${totalRooms}`)
    .replace('id="total-participants">0', `id="total-participants">${totalParticipants}`)
    .replace('<div class="no-rooms">No active rooms</div>', roomsHtml);
  
  res.send(finalHtml);
});

// Also serve the same status page at /signaling
app.get('/signaling', (req, res) => {
  // Calculate current stats
  const totalConnections = wss.clients.size;
  const totalRooms = rooms.size;
  const totalParticipants = Array.from(rooms.values()).reduce((sum, room) => {
    return sum + (room.host ? 1 : 0) + (room.guest ? 1 : 0);
  }, 0);
  
  // Generate room list HTML
  let roomsHtml = '';
  if (rooms.size === 0) {
    roomsHtml = '<div class="no-rooms">No active rooms</div>';
  } else {
    roomsHtml = Array.from(rooms.entries()).map(([roomId, room]) => {
      const participants = (room.host ? 1 : 0) + (room.guest ? 1 : 0);
      return `
        <div class="room-item">
          <div class="room-id">Room: ${roomId}</div>
          <div class="room-participants">${participants}/2 participants</div>
        </div>
      `;
    }).join('');
  }
  
  // Replace placeholders in the HTML
  const finalHtml = statusPage
    .replace('${process.env.PORT || 3000}', process.env.PORT || 3000)
    .replace('id="total-connections">0', `id="total-connections">${totalConnections}`)
    .replace('id="total-rooms">0', `id="total-rooms">${totalRooms}`)
    .replace('id="total-participants">0', `id="total-participants">${totalParticipants}`)
    .replace('<div class="no-rooms">No active rooms</div>', roomsHtml);
  
  res.send(finalHtml);
});

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Broadcast room list to all connected clients
const broadcastRoomList = () => {
  const roomList = Array.from(rooms.keys()).map(roomId => ({
    id: roomId,
    participants: rooms.get(roomId).guest ? 2 : 1,
    maxParticipants: 2
  }));
  
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({
        type: 'room-list',
        rooms: roomList
      }));
    }
  });
};

wss.on('connection', (ws) => {
  console.log('New client connected');
  
  // Send current room list to new client
  const roomList = Array.from(rooms.keys()).map(roomId => ({
    id: roomId,
    participants: rooms.get(roomId).guest ? 2 : 1,
    maxParticipants: 2
  }));
  
  ws.send(JSON.stringify({
    type: 'room-list',
    rooms: roomList
  }));
  
  let currentRoom = null;
  let isHost = false;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      switch (data.type) {
        case 'create-room':
          const roomId = data.roomId;
          if (!rooms.has(roomId)) {
            rooms.set(roomId, {
              host: ws,
              guest: null,
              offer: null,
              answer: null,
              createdAt: new Date()
            });
            currentRoom = roomId;
            isHost = true;
            ws.send(JSON.stringify({ type: 'room-created', roomId }));
            console.log(`Room ${roomId} created`);
            broadcastRoomList();
          } else {
            ws.send(JSON.stringify({ type: 'error', message: 'Room already exists' }));
          }
          break;

        case 'join-room':
          const joinRoomId = data.roomId;
          const room = rooms.get(joinRoomId);
          
          if (room && !room.guest) {
            room.guest = ws;
            currentRoom = joinRoomId;
            isHost = false;
            
            console.log(`Guest joined room ${joinRoomId}`);
            
            // Notify host that guest joined
            if (room.host) {
              console.log('Notifying host that guest joined');
              room.host.send(JSON.stringify({ type: 'guest-joined' }));
            }
            
            broadcastRoomList();
          } else {
            ws.send(JSON.stringify({ type: 'error', message: 'Room not found or full' }));
          }
          break;

        case 'offer':
          console.log(`Offer received with roomId: "${data.roomId}"`);
          const offerRoom = rooms.get(data.roomId);
          if (offerRoom) {
            console.log(`Offer received for room ${data.roomId}`);
            offerRoom.offer = data.offer;
            if (offerRoom.guest) {
              console.log('Forwarding offer to guest');
              offerRoom.guest.send(JSON.stringify({ type: 'offer', offer: data.offer }));
            } else {
              console.log('No guest to forward offer to');
            }
          } else {
            console.log(`Room ${data.roomId} not found for offer`);
          }
          break;

        case 'answer':
          console.log(`Answer received with roomId: "${data.roomId}"`);
          const answerRoom = rooms.get(data.roomId);
          if (answerRoom && answerRoom.host) {
            console.log(`Answer received for room ${data.roomId}`);
            answerRoom.answer = data.answer;
            console.log('Forwarding answer to host');
            answerRoom.host.send(JSON.stringify({ type: 'answer', answer: data.answer }));
          } else {
            console.log(`Room ${data.roomId} not found for answer or no host`);
          }
          break;

        case 'ice-candidate':
          console.log(`ICE candidate received with roomId: "${data.roomId}"`);
          const iceRoom = rooms.get(data.roomId);
          if (iceRoom) {
            console.log(`ICE candidate received for room ${data.roomId}`);
            // Determine the target based on who sent the message
            let target = null;
            if (iceRoom.host === ws) {
              target = iceRoom.guest;
            } else if (iceRoom.guest === ws) {
              target = iceRoom.host;
            }
            
            if (target) {
              console.log('Forwarding ICE candidate');
              target.send(JSON.stringify({ 
                type: 'ice-candidate', 
                candidate: data.candidate 
              }));
            } else {
              console.log('No target to forward ICE candidate to');
            }
          } else {
            console.log(`Room ${data.roomId} not found for ICE candidate`);
          }
          break;
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    
    if (currentRoom) {
      const room = rooms.get(currentRoom);
      if (room) {
        if (isHost) {
          // Host disconnected
          if (room.guest) {
            room.guest.send(JSON.stringify({ type: 'host-disconnected' }));
          }
          rooms.delete(currentRoom);
        } else {
          // Guest disconnected
          if (room.host) {
            room.host.send(JSON.stringify({ type: 'guest-disconnected' }));
          }
          room.guest = null;
        }
        broadcastRoomList();
      }
    }
  });
});

// Clean up empty rooms periodically
setInterval(() => {
  const now = new Date();
  for (const [roomId, room] of rooms.entries()) {
    // Remove rooms that are older than 1 hour and have no participants
    if (now - room.createdAt > 3600000 && !room.host && !room.guest) {
      rooms.delete(roomId);
      console.log(`Cleaned up empty room ${roomId}`);
    }
  }
  broadcastRoomList();
}, 300000); // Check every 5 minutes

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`ChitChat server running on port ${PORT}`);
  console.log(`- Frontend: http://localhost:${PORT}`);
  console.log(`- Status page: http://localhost:${PORT}/status`);
  console.log(`- Signaling status: http://localhost:${PORT}/signaling`);
  console.log(`- WebSocket: ws://localhost:${PORT}`);
});
