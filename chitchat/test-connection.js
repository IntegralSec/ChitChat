// Simple test script to verify WebSocket connection to signaling server
const WebSocket = require('ws');

const wsUrl = 'ws://localhost:3001';
console.log('Testing connection to:', wsUrl);

const ws = new WebSocket(wsUrl);

ws.on('open', () => {
  console.log('✅ WebSocket connected successfully');
  
  // Test creating a room
  const testMessage = {
    type: 'create-room',
    roomId: 'TEST01'
  };
  
  console.log('📤 Sending test message:', testMessage);
  ws.send(JSON.stringify(testMessage));
});

ws.on('message', (data) => {
  try {
    const message = JSON.parse(data);
    console.log('📨 Received message:', message);
    
    if (message.type === 'room-created') {
      console.log('✅ Room creation test successful');
      ws.close();
    }
  } catch (error) {
    console.error('❌ Error parsing message:', error);
  }
});

ws.on('close', (code, reason) => {
  console.log('🔌 WebSocket closed:', code, reason);
});

ws.on('error', (error) => {
  console.error('❌ WebSocket error:', error);
});

// Timeout after 5 seconds
setTimeout(() => {
  if (ws.readyState === WebSocket.OPEN) {
    console.log('⏰ Test timeout, closing connection');
    ws.close();
  }
}, 5000);
