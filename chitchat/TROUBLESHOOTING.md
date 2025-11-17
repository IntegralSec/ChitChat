# ChitChat Troubleshooting Guide

## Common Issues and Solutions

### 1. WebSocket Connection Issues

**Symptoms:**
- "WebSocket: Disconnected" in debug panel
- "Failed to connect to signaling server" error
- Cannot create or join rooms

**Solutions:**
1. **Ensure signaling server is running:**
   ```bash
   cd signaling-server
   npm start
   ```
   The server should start on port 3001

2. **Check if server is accessible:**
   ```bash
   curl http://localhost:3001
   ```
   Should return HTML status page

3. **Test WebSocket connection:**
   ```bash
   node test-connection.js
   ```
   Should show successful connection

### 2. Peer-to-Peer Connection Issues

**Symptoms:**
- ICE Connection State: "new" (not progressing)
- Connection State: "new" 
- No remote stream received
- "Connection timeout" error

**Solutions:**

1. **Check browser console for errors:**
   - Open Developer Tools (F12)
   - Look for WebRTC-related errors
   - Check for ICE candidate failures

2. **Verify media permissions:**
   - Ensure camera/microphone permissions are granted
   - Check if local stream is active in debug panel

3. **Network/Firewall issues:**
   - Ensure STUN servers are accessible
   - Check if behind restrictive firewall
   - Try on different network

4. **Browser compatibility:**
   - Use Chrome, Firefox, or Edge (latest versions)
   - Ensure WebRTC is enabled

### 3. ICE Connection State Troubleshooting

**ICE Connection States:**
- `new`: Initial state, connection not yet established
- `checking`: ICE candidates being gathered and connectivity checked
- `connected`: ICE connection established successfully
- `failed`: ICE connection failed

**If stuck in "new" state:**
1. Check if local stream is active
2. Verify WebSocket connection is stable
3. Check browser console for ICE candidate errors
4. Ensure both peers have media permissions

### 4. Debug Steps

1. **Enable debug panel:**
   - Click the 🐛 button in the video controls
   - Check all connection states

2. **Monitor console logs:**
   - Look for emoji-prefixed log messages
   - Check for error messages with ❌
   - Verify successful operations with ✅

3. **Test with two browsers:**
   - Open app in two different browser windows
   - Create room in one, join from other
   - Monitor both consoles for errors

### 5. Common Error Messages

**"Failed to connect to signaling server"**
- Server not running on port 3001
- Network connectivity issues
- Firewall blocking connection

**"Connection timeout"**
- Host not available
- Network issues preventing ICE connection
- Firewall blocking peer-to-peer traffic

**"ICE connection failed"**
- STUN servers not accessible
- Network restrictions
- Browser WebRTC issues

### 6. Environment-Specific Issues

**Development:**
- Ensure both frontend and signaling server are running
- Check port configurations (frontend: 3000, signaling: 3001)
- Verify localhost access

**Production:**
- Check SSL/TLS configuration
- Verify WebSocket secure (wss://) connections
- Ensure proper domain configuration

### 7. Testing Checklist

- [ ] Signaling server running on port 3001
- [ ] Frontend accessible on port 3000
- [ ] WebSocket connection established
- [ ] Camera/microphone permissions granted
- [ ] Local stream active
- [ ] Room creation/joining successful
- [ ] ICE candidates being generated
- [ ] Peer connection established
- [ ] Remote stream received

### 8. Getting Help

If issues persist:
1. Check browser console for detailed error messages
2. Enable debug panel and note all states
3. Test with different browsers/devices
4. Check network connectivity and firewall settings
5. Verify all dependencies are up to date
