# ChitChat Signaling Server

WebSocket signaling server for the ChitChat application. This server handles real-time communication between clients for video chat functionality.

## Features

- WebSocket-based signaling for WebRTC connections
- Room management for video chat sessions
- ICE candidate exchange
- Offer/Answer negotiation

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## Environment Variables

- `PORT`: Server port (default: 3001)

## Docker Deployment

### Using Docker Compose (Recommended)
```bash
docker-compose up
```

### Manual Docker Commands
Build the image:
```bash
docker build -t chitchat-signaling .
```

Run the container:
```bash
docker run -p 3001:3001 chitchat-signaling
```

## API

The server handles the following WebSocket message types:

- `create-room`: Create a new chat room
- `join-room`: Join an existing room
- `offer`: Send WebRTC offer
- `answer`: Send WebRTC answer
- `ice-candidate`: Exchange ICE candidates
