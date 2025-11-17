# Development Guide

## Unified Server Architecture

The ChitChat application now uses a unified server architecture where the frontend also acts as the signaling server. This eliminates the need for wildcard certificates and simplifies deployment.

### How it works

The system automatically detects your environment based on:
- `NODE_ENV` environment variable
- Current hostname (localhost or 127.0.0.1)

### Environment Detection

**Development Environment:**
- Automatically detected when running on `localhost` or `127.0.0.1`
- Uses `ws://localhost:3000` for WebSocket connections
- Shows a red "DEV MODE" indicator in the UI

**Production Environment:**
- Automatically detected when running on any other hostname
- Uses `wss://traxfox.com` for WebSocket connections (same domain as frontend)

### Architecture Benefits

✅ **No Wildcard Certificates Needed** - Everything runs on the same domain  
✅ **Simplified Deployment** - Only one application to deploy  
✅ **Reduced Complexity** - Single server handles both frontend and signaling  
✅ **Better Performance** - No cross-domain WebSocket connections  

### Development Workflow

1. **Start the unified server:**
   ```bash
   cd signaling-frontend
   npm start
   ```

2. **Access the application:**
   - Frontend: `http://localhost:3000`
   - Status page: `http://localhost:3000/status`
   - WebSocket: `ws://localhost:3000`

### Production Deployment

The production deployment now only requires:
- One application (signaling-frontend)
- One domain (traxfox.com)
- Standard SSL certificate (no wildcard needed)

### Manual Configuration

If you need to override the automatic detection, you can modify `src/config.js`:

```javascript
// Force development mode
const isDevelopment = true;

// Or force production mode
const isDevelopment = false;
```

### Visual Indicators

- **DEV MODE badge**: Red pulsing indicator in the header when in development mode
- **Connection status**: Shows "Signaling Connected" when WebSocket is connected

### Server Endpoints

- **`/`** - Main ChitChat application
- **`/status`** - Signaling server status page with real-time statistics
- **WebSocket** - Signaling server for WebRTC connections

### Troubleshooting

**If the frontend won't connect to the signaling server:**
1. Make sure the server is running on port 3000
2. Check that you're accessing via `localhost` (not IP address)
3. Verify the WebSocket URL in the browser's developer console

**To check which configuration is being used:**
1. Open browser developer tools
2. Look for the "DEV MODE" indicator in the UI
3. Check the console for connection logs

**To view server status:**
- Visit `http://localhost:3000/status` in development
- Visit `https://traxfox.com/status` in production
