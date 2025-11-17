# ChitChat

A real-time video chat application built with WebRTC, React, and WebSocket signaling. This monorepo contains both the frontend application and the signaling server.

## Project Structure

This repository contains two main components:

- **`chitchat/`** - React frontend application for video chat
- **`signaling-server/`** - WebSocket signaling server for WebRTC connections

## Features

- Real-time video and audio communication using WebRTC
- WebSocket-based signaling for peer connections
- Room-based system for creating and joining chat sessions
- Modern, responsive UI with mobile support
- Docker support for easy deployment
- Cross-browser compatibility

## Quick Start

### Prerequisites

- Node.js (version 16 or higher)
- npm or yarn
- Docker (optional, for containerized deployment)

### Running the Application

#### Option 1: Docker Compose (Recommended)

Run both the frontend and signaling server together:

```bash
# From the root directory
cd chitchat
docker-compose up
```

#### Option 2: Manual Setup

1. **Start the Signaling Server:**

```bash
cd signaling-server
npm install
npm start
```

The signaling server will run on port 3001 by default.

2. **Start the Frontend:**

In a new terminal:

```bash
cd chitchat
npm install
npm start
```

The frontend will run on port 3000 by default.

## Usage

1. Open the application in your browser (typically `http://localhost:3000`)
2. Click "Create Room" to generate a unique room ID
3. Share the room ID with the person you want to chat with
4. The other person enters the room ID and clicks "Join Room"
5. Once connected, you can see and hear each other in real-time

## Documentation

For more detailed information, see:

- [Frontend Documentation](./chitchat/README.md) - Detailed frontend setup, features, and development guide
- [Signaling Server Documentation](./signaling-server/README.md) - Signaling server setup and API documentation

## Development

### Frontend Development

See [chitchat/README.md](./chitchat/README.md) for detailed frontend development instructions.

### Signaling Server Development

See [signaling-server/README.md](./signaling-server/README.md) for detailed server development instructions.

## Architecture

- **Frontend**: React application handling WebRTC peer connections and UI
- **Signaling Server**: WebSocket server managing room creation, peer connections, and ICE candidate exchange
- **Communication**: WebRTC for peer-to-peer video/audio, WebSocket for signaling

## License

This project is licensed under the MIT License.