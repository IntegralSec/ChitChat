# ChitChat - Real-time Video Chat

A modern, responsive web application that enables real-time video and audio communication using WebRTC technology with a WebSocket signaling server.

## Features

- **Real-time Communication**: WebRTC connections with WebSocket signaling
- **WebSocket Signaling Server**: Handles room management and peer connections
- **Modern UI**: Beautiful, responsive design with gradient backgrounds
- **Room-based System**: Create or join rooms using unique room IDs
- **Real-time Controls**: Mute/unmute audio, enable/disable video
- **Connection Status**: Visual indicators for connection state
- **Mobile Responsive**: Works on desktop, tablet, and mobile devices
- **Cross-browser Support**: Compatible with modern browsers
- **Docker Support**: Containerized deployment for both frontend and backend

## Project Structure

This project is split into two separate repositories:

### Frontend (This Repository)
- React application for the user interface
- Handles video chat UI and WebRTC connections
- Deployed as a static site

### Signaling Server (`signaling-server/` folder)
- WebSocket server for WebRTC signaling
- Handles room management and peer connections
- Runs as a separate Docker container in production

## How It Works

1. **Create a Room**: Click "Create Room" to generate a unique room ID
2. **Share Room ID**: Share the room ID with the person you want to chat with
3. **Join Room**: The other person enters the room ID and clicks "Join Room"
4. **Start Chatting**: Once connected, you can see and hear each other
5. **Use Controls**: Mute/unmute audio, turn video on/off, or end the call

## Technical Details

### WebRTC Implementation
- Uses `RTCPeerConnection` for establishing peer-to-peer connections
- STUN servers for NAT traversal (Google's public STUN servers)
- Automatic ICE candidate handling
- Offer/Answer signaling using localStorage (for demo purposes)

### Browser Compatibility
- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

### Required Permissions
- Camera access for video
- Microphone access for audio

## Development

### Prerequisites
- Node.js (version 16 or higher)
- npm or yarn
- Docker (for containerized deployment)

### Local Development

1. **Frontend only:**
   ```bash
   npm install
   npm start
   ```

2. **With Docker Compose:**
   ```bash
   docker-compose up
   ```

### Signaling Server

The signaling server is located in the `signaling-server/` folder and can be run independently:

```bash
cd signaling-server
npm install
npm start
```

### Building for Production

```bash
npm run build
```

## Usage Instructions

### Creating a Room
1. Open the application in your browser
2. Click "Create Room"
3. Allow camera and microphone permissions when prompted
4. Share the generated room ID with the person you want to chat with

### Joining a Room
1. Open the application in your browser
2. Enter the room ID provided by the room creator
3. Click "Join Room"
4. Allow camera and microphone permissions when prompted

### During a Call
- **Mute/Unmute**: Click the speaker icon to toggle audio
- **Video On/Off**: Click the camera icon to toggle video
- **End Call**: Click the phone icon to disconnect

## Architecture

### Components
- **App.js**: Main application component with WebRTC logic
- **App.css**: Styling for the video chat interface
- **index.css**: Global styles and resets

### Key Functions
- `createRoom()`: Creates a new room and generates offer
- `joinRoom()`: Joins existing room and generates answer
- `createPeerConnection()`: Sets up WebRTC peer connection
- `initializeLocalStream()`: Gets user media (camera/microphone)

### Signaling
The application uses a WebSocket signaling server for real-time communication:
- Room creator sends offer through WebSocket
- Room joiner receives offer and sends answer
- Both peers exchange ICE candidates through the server
- Real-time room management and participant tracking

**Note**: The signaling server runs as a separate Docker container in production.

## Security Considerations

- HTTPS is required for WebRTC in production
- User media permissions are handled by the browser
- No data is stored on any server
- All communication is encrypted end-to-end

## Limitations

- Requires both users to be online simultaneously
- Room IDs are temporary (stored in localStorage)
- No persistent user accounts or chat history
- Limited to 1-to-1 video calls
- Requires modern browser with WebRTC support

## Future Enhancements

- [ ] Multiple participant support
- [ ] Screen sharing functionality
- [ ] Chat messaging
- [ ] File sharing
- [ ] Recording capabilities
- [ ] Persistent room system
- [ ] User authentication
- [ ] Better error handling and reconnection logic

## Troubleshooting

### Common Issues

**"Failed to access camera/microphone"**
- Ensure you've granted camera and microphone permissions
- Check if another application is using your camera/microphone
- Try refreshing the page and granting permissions again

**"Room not found or offer expired"**
- Room IDs expire after a short time
- Make sure you're using the correct room ID
- Ask the room creator to generate a new room

**"Connection failed"**
- Check your internet connection
- Ensure both users are online
- Try creating a new room

**Video/Audio not working**
- Check browser permissions
- Ensure your camera/microphone is not being used by another application
- Try refreshing the page

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- WebRTC API for peer-to-peer communication
- React for the user interface framework
- Modern CSS for responsive design
- Google STUN servers for NAT traversal
