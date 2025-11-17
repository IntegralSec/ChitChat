const WebSocket = require('ws');
const http = require('http');
const server = http.createServer();
const wss = new WebSocket.Server({ server });

// Store active rooms and their connections
const rooms = new Map();

// Basic HTML status page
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
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
            color: #333;
        }
        .container {
            background: white;
            border-radius: 8px;
            padding: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #2c3e50;
            margin-bottom: 10px;
        }
        .status {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 14px;
            font-weight: bold;
            margin-bottom: 20px;
        }
        .status.online {
            background-color: #d4edda;
            color: #155724;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin: 20px 0;
        }
        .stat-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 6px;
            text-align: center;
        }
        .stat-number {
            font-size: 2em;
            font-weight: bold;
            color: #007bff;
        }
        .stat-label {
            color: #6c757d;
            margin-top: 5px;
        }
        .room-list {
            margin-top: 20px;
        }
        .room-item {
            background: #f8f9fa;
            padding: 15px;
            margin: 10px 0;
            border-radius: 6px;
            border-left: 4px solid #007bff;
        }
        .room-id {
            font-weight: bold;
            color: #2c3e50;
        }
        .room-participants {
            color: #6c757d;
            font-size: 0.9em;
        }
        .no-rooms {
            text-align: center;
            color: #6c757d;
            font-style: italic;
            padding: 20px;
        }
        .footer {
            margin-top: 30px;
            text-align: center;
            color: #6c757d;
            font-size: 0.9em;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>ChitChat Signaling Server</h1>
        <div class="status online">🟢 Online</div>
        
        <div class="stats">
            <div class="stat-card">
                <div class="stat-number" id="total-connections">0</div>
                <div class="stat-label">Active Connections</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="total-rooms">0</div>
                <div class="stat-label">Active Rooms</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="total-participants">0</div>
                <div class="stat-label">Total Participants</div>
            </div>
        </div>
        
        <div class="room-list">
            <h3>Active Rooms</h3>
            <div id="rooms-container">
                <div class="no-rooms">No active rooms</div>
            </div>
        </div>
        
        <div class="footer">
            <p>ChitChat Signaling Server v1.0.0</p>
            <p>WebSocket endpoint: ws://localhost:${process.env.PORT || 3001}</p>
        </div>
    </div>
    
    <script>
        // Auto-refresh the page every 5 seconds to show updated stats
        setTimeout(() => {
            location.reload();
        }, 5000);
    </script>
</body>
</html>
`;

// HTTP request handler for status page
server.on('request', (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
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
      .replace('${process.env.PORT || 3001}', process.env.PORT || 3001)
      .replace('id="total-connections">0', `id="total-connections">${totalConnections}`)
      .replace('id="total-rooms">0', `id="total-rooms">${totalRooms}`)
      .replace('id="total-participants">0', `id="total-participants">${totalParticipants}`)
      .replace('<div class="no-rooms">No active rooms</div>', roomsHtml);
    
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(finalHtml);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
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
          const iceRoom = rooms.get(data.roomId);
          if (iceRoom) {
            console.log(`ICE candidate received for room ${data.roomId}`);
            const target = isHost ? iceRoom.guest : iceRoom.host;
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

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Signaling server running on port ${PORT}`);
});
