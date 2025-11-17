import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import { getWebSocketUrl, isDev } from './config';

function App() {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [roomId, setRoomId] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [roomList, setRoomList] = useState([]);
  const [showRoomList, setShowRoomList] = useState(true);
  const [connectionTimeout, setConnectionTimeout] = useState(null);
  const [showDebug, setShowDebug] = useState(false);

  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const peerConnectionRef = useRef();
  const localStreamRef = useRef();
  const wsRef = useRef();
  const currentRoomIdRef = useRef('');

  // WebSocket connection
  const connectWebSocket = () => {
    // Use configuration to get the appropriate WebSocket URL
    const wsUrl = getWebSocketUrl();
    
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      console.log('WebSocket connected');
      setWsConnected(true);
      setError('');
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setWsConnected(false);
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setError('Failed to connect to signaling server');
    };
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };
    
    wsRef.current = ws;
  };

  // Handle WebSocket messages
  const handleWebSocketMessage = (data) => {
    console.log('Received WebSocket message:', data);
    
    switch (data.type) {
      case 'room-list':
        setRoomList(data.rooms);
        break;
        
      case 'room-created':
        console.log('Room created:', data.roomId);
        break;
        
      case 'guest-joined':
        console.log('Guest joined the room - creating offer...');
        // Create and send offer when guest joins
        setTimeout(() => {
          createAndSendOffer();
        }, 1000); // Small delay to ensure guest is ready
        break;
        
      case 'offer':
        console.log('=== RECEIVED OFFER ===');
        console.log('Offer data:', data.offer);
        handleOffer(data.offer);
        break;
        
      case 'answer':
        console.log('=== RECEIVED ANSWER ===');
        console.log('Answer data:', data.answer);
        handleAnswer(data.answer);
        break;
        
      case 'ice-candidate':
        console.log('Received ICE candidate from WebSocket');
        handleIceCandidate(data.candidate);
        break;
        
      case 'host-disconnected':
        console.log('Host disconnected');
        setError('Host disconnected from the room');
        setIsConnected(false);
        setRemoteStream(null);
        break;
        
      case 'guest-disconnected':
        console.log('Guest disconnected');
        setError('Guest disconnected from the room');
        setIsConnected(false);
        setRemoteStream(null);
        break;
        
      case 'error':
        console.error('Server error:', data.message);
        setError(data.message);
        break;
        
      default:
        console.log('Unknown message type:', data.type);
        break;
    }
  };

  // Generate a random room ID
  const generateRoomId = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  // Initialize local media stream
  const initializeLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      console.log('Local stream obtained:', stream.getTracks());
      setLocalStream(stream);
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        console.log('Setting local video srcObject');
        localVideoRef.current.srcObject = stream;
        
        // Add event listeners to debug local video element
        localVideoRef.current.onloadedmetadata = () => {
          console.log('Local video metadata loaded');
        };
        localVideoRef.current.oncanplay = () => {
          console.log('Local video can play');
        };
        localVideoRef.current.onplay = () => {
          console.log('Local video started playing');
        };
        localVideoRef.current.onerror = (error) => {
          console.error('Local video error:', error);
        };
      }
      
      // If peer connection already exists, add tracks to it
      if (peerConnectionRef.current) {
        console.log('Adding tracks to existing peer connection');
        stream.getTracks().forEach(track => {
          console.log('Adding track to existing peer connection:', track.kind, track.id);
          peerConnectionRef.current.addTrack(track, stream);
        });
      }
    } catch (err) {
      setError('Failed to access camera/microphone: ' + err.message);
    }
  };

  // Create peer connection
  const createPeerConnection = (currentRoomId = roomId) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' }
      ]
    });

    // Add local stream to peer connection
    if (localStreamRef.current) {
      console.log('Adding local stream tracks to peer connection:', localStreamRef.current.getTracks());
      const tracks = localStreamRef.current.getTracks();
      console.log('Number of tracks to add:', tracks.length);
      tracks.forEach(track => {
        console.log('Adding track to peer connection:', track.kind, track.id, 'enabled:', track.enabled);
        const sender = pc.addTrack(track, localStreamRef.current);
        console.log('Track sender created:', sender);
      });
    } else {
      console.warn('No local stream available when creating peer connection');
    }

    // Handle incoming remote stream
    pc.ontrack = (event) => {
      console.log('=== ONTRACK EVENT TRIGGERED ===');
      console.log('Received remote stream:', event.streams[0]);
      console.log('Remote stream tracks:', event.streams[0].getTracks());
      console.log('Remote video track enabled:', event.streams[0].getVideoTracks()[0]?.enabled);
      console.log('Remote audio track enabled:', event.streams[0].getAudioTracks()[0]?.enabled);
      console.log('Event streams length:', event.streams.length);
      console.log('Setting remote stream state');
      setRemoteStream(event.streams[0]);
      
      // Force a re-render to ensure the video element is created
      setTimeout(() => {
        if (remoteVideoRef.current) {
          console.log('Setting remote video srcObject');
          console.log('Remote video element:', remoteVideoRef.current);
          console.log('Remote video element readyState:', remoteVideoRef.current.readyState);
          remoteVideoRef.current.srcObject = event.streams[0];
          
          // Add event listeners to debug video element
          remoteVideoRef.current.onloadedmetadata = () => {
            console.log('Remote video metadata loaded');
            console.log('Remote video videoWidth:', remoteVideoRef.current.videoWidth);
            console.log('Remote video videoHeight:', remoteVideoRef.current.videoHeight);
          };
          remoteVideoRef.current.oncanplay = () => {
            console.log('Remote video can play');
          };
          remoteVideoRef.current.onplay = () => {
            console.log('Remote video started playing');
          };
          remoteVideoRef.current.onerror = (error) => {
            console.error('Remote video error:', error);
          };
          
          // Try to play the video
          remoteVideoRef.current.play().then(() => {
            console.log('Remote video play() succeeded');
          }).catch((error) => {
            console.error('Remote video play() failed:', error);
          });
        } else {
          console.warn('Remote video ref not available');
        }
      }, 100);
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state changed:', pc.connectionState);
      console.log('Current isConnected state:', isConnected);
      if (pc.connectionState === 'connected') {
        console.log('Setting isConnected to true');
        setIsConnected(true);
        setError('');
        // Clear connection timeout
        if (connectionTimeout) {
          clearTimeout(connectionTimeout);
          setConnectionTimeout(null);
        }
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        console.log('Setting isConnected to false');
        setIsConnected(false);
        setRemoteStream(null);
        if (pc.connectionState === 'failed') {
          setError('Connection failed. Please try again.');
        }
        // Clear connection timeout
        if (connectionTimeout) {
          clearTimeout(connectionTimeout);
          setConnectionTimeout(null);
        }
      }
    };

    // Handle ICE connection state changes
    pc.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', pc.iceConnectionState);
      if (pc.iceConnectionState === 'failed') {
        setError('ICE connection failed. Please check your network connection.');
      }
    };

    // Handle ICE gathering state changes
    pc.onicegatheringstatechange = () => {
      console.log('ICE gathering state:', pc.iceGatheringState);
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        console.log('Sending ICE candidate for room:', currentRoomId);
        console.log('ICE candidate message:', {
          type: 'ice-candidate',
          roomId: currentRoomId,
          candidate: event.candidate
        });
        wsRef.current.send(JSON.stringify({
          type: 'ice-candidate',
          roomId: currentRoomId,
          candidate: event.candidate
        }));
      }
    };

    peerConnectionRef.current = pc;
    console.log('Peer connection created with state:', pc.connectionState);
    console.log('Peer connection ICE connection state:', pc.iceConnectionState);
    return pc;
  };

  // Create and send offer
  const createAndSendOffer = async () => {
    if (!peerConnectionRef.current) return;
    
    const currentRoomId = currentRoomIdRef.current;
    if (!currentRoomId) {
      console.error('No room ID available for offer');
      return;
    }
    
    try {
      console.log('Creating offer for room:', currentRoomId);
      const offer = await peerConnectionRef.current.createOffer();
      console.log('Offer created:', offer);
      await peerConnectionRef.current.setLocalDescription(offer);
      console.log('Local description set');
      
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        console.log('Sending offer via WebSocket for room:', currentRoomId);
        console.log('Offer message:', {
          type: 'offer',
          roomId: currentRoomId,
          offer: offer
        });
        wsRef.current.send(JSON.stringify({
          type: 'offer',
          roomId: currentRoomId,
          offer: offer
        }));
      } else {
        console.error('WebSocket not connected');
        setError('WebSocket connection lost. Please refresh the page.');
      }
    } catch (err) {
      console.error('Failed to create offer:', err);
      setError('Failed to create offer: ' + err.message);
    }
  };

  // Handle received offer
  const handleOffer = async (offer) => {
    console.log('=== HANDLING OFFER ===');
    if (!peerConnectionRef.current) {
      console.error('No peer connection available for offer');
      return;
    }
    
    const currentRoomId = currentRoomIdRef.current;
    if (!currentRoomId) {
      console.error('No room ID available for answer');
      return;
    }
    
    try {
      console.log('Received offer for room:', currentRoomId);
      console.log('Setting remote description...');
      await peerConnectionRef.current.setRemoteDescription(offer);
      console.log('Remote description set successfully');
      
      console.log('Creating answer for room:', currentRoomId);
      const answer = await peerConnectionRef.current.createAnswer();
      console.log('Answer created:', answer);
      await peerConnectionRef.current.setLocalDescription(answer);
      console.log('Local description set for answer');
      
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        console.log('Sending answer via WebSocket for room:', currentRoomId);
        console.log('Answer message:', {
          type: 'answer',
          roomId: currentRoomId,
          answer: answer
        });
        wsRef.current.send(JSON.stringify({
          type: 'answer',
          roomId: currentRoomId,
          answer: answer
        }));
      } else {
        console.error('WebSocket not connected');
        setError('WebSocket connection lost. Please refresh the page.');
      }
    } catch (err) {
      console.error('Failed to handle offer:', err);
      setError('Failed to handle offer: ' + err.message);
    }
  };

  // Handle received answer
  const handleAnswer = async (answer) => {
    if (!peerConnectionRef.current) return;
    
    try {
      console.log('Received answer:', answer);
      await peerConnectionRef.current.setRemoteDescription(answer);
      console.log('Remote description set for answer');
    } catch (err) {
      console.error('Failed to handle answer:', err);
      setError('Failed to handle answer: ' + err.message);
    }
  };

  // Handle ICE candidate
  const handleIceCandidate = async (candidate) => {
    if (!peerConnectionRef.current) return;
    
    try {
      console.log('Received ICE candidate:', candidate);
      await peerConnectionRef.current.addIceCandidate(candidate);
      console.log('ICE candidate added');
    } catch (err) {
      console.error('Failed to add ICE candidate:', err);
    }
  };

  // Create room (host)
  const createRoom = async () => {
    if (!wsConnected) {
      setError('Not connected to signaling server');
      return;
    }

    setIsHost(true);
    setIsJoining(true);
    setShowRoomList(false);
    setError('');
    
    await initializeLocalStream();
    const newRoomId = generateRoomId();
    setRoomId(newRoomId);
    currentRoomIdRef.current = newRoomId;
    
    createPeerConnection(newRoomId);
    
    // Send create room message
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'create-room',
        roomId: newRoomId
      }));
    }
  };

  // Join room (guest)
  const joinRoom = async (selectedRoomId = roomId) => {
    console.log('Joining room with ID:', selectedRoomId);
    
    if (!selectedRoomId.trim()) {
      setError('Please enter a room ID');
      return;
    }

    if (!wsConnected) {
      setError('Not connected to signaling server');
      return;
    }

    setIsHost(false);
    setIsJoining(true);
    setShowRoomList(false);
    setError('');
    
    // Set the room ID immediately
    setRoomId(selectedRoomId);
    currentRoomIdRef.current = selectedRoomId;
    
    await initializeLocalStream();
    createPeerConnection(selectedRoomId);
    
    // Set connection timeout
    const timeout = setTimeout(() => {
      if (!isConnected) {
        setError('Connection timeout. The host may not be available or there may be network issues.');
      }
    }, 30000); // 30 seconds timeout
    
    setConnectionTimeout(timeout);
    
    // Send join room message
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      console.log('Sending join-room message with roomId:', selectedRoomId);
      wsRef.current.send(JSON.stringify({
        type: 'join-room',
        roomId: selectedRoomId
      }));
    }
  };

  // Join room from list
  const joinRoomFromList = (roomId) => {
    setRoomId(roomId);
    joinRoom(roomId);
  };

  // Toggle mute
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  // Toggle video
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  // End call
  const endCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (wsRef.current) {
      wsRef.current.close();
    }
    setLocalStream(null);
    setRemoteStream(null);
    setIsConnected(false);
    setIsHost(false);
    setIsJoining(false);
    setRoomId('');
    currentRoomIdRef.current = '';
    setError('');
    setIsMuted(false);
    setIsVideoOff(false);
    setWsConnected(false);
    setShowRoomList(true);
    // Clear connection timeout
    if (connectionTimeout) {
      clearTimeout(connectionTimeout);
      setConnectionTimeout(null);
    }
  };

  // Initialize WebSocket connection on component mount
  useEffect(() => {
    connectWebSocket();
    
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  // Monitor remote stream changes
  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      console.log('=== REMOTE STREAM STATE CHANGED ===');
      console.log('Remote stream:', remoteStream);
      console.log('Remote video ref:', remoteVideoRef.current);
      console.log('Setting srcObject from useEffect');
      remoteVideoRef.current.srcObject = remoteStream;
      
      // Try to play the video
      remoteVideoRef.current.play().then(() => {
        console.log('Remote video play() succeeded from useEffect');
      }).catch((error) => {
        console.error('Remote video play() failed from useEffect:', error);
      });
    }
  }, [remoteStream]);

  return (
    <div className="App">
      <div className="video-chat-container">
        <header className="app-header">
          <h1>ChitChat</h1>
          <p>Peer-to-Peer Video Chat</p>
          <div className="connection-status">
            {wsConnected ? (
              <span className="status connected">Signaling Connected</span>
            ) : (
              <span className="status connecting">Connecting to Signaling...</span>
            )}
            {isDev && (
              <span className="status dev-mode">DEV MODE</span>
            )}
          </div>
        </header>

        {!isJoining ? (
          <div className="welcome-screen">
            <div className="welcome-content">
              <h2>Start a Video Chat</h2>
              <p>Create a room or join an existing one to start chatting</p>
              
              <div className="room-actions">
                <button 
                  className="btn btn-primary" 
                  onClick={createRoom}
                  disabled={!wsConnected}
                >
                  Create Room
                </button>
                
                <div className="join-section">
                  <input
                    type="text"
                    placeholder="Enter Room ID"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                    className="room-input"
                    maxLength={6}
                    disabled={!wsConnected}
                  />
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => joinRoom()}
                    disabled={!wsConnected}
                  >
                    Join Room
                  </button>
                </div>
              </div>

              {showRoomList && roomList.length > 0 && (
                <div className="room-list-section">
                  <h3>Available Rooms</h3>
                  <div className="room-list">
                    {roomList.map(room => (
                      <div 
                        key={room.id} 
                        className="room-item"
                        onClick={() => joinRoomFromList(room.id)}
                      >
                        <div className="room-info">
                          <span className="room-id">{room.id}</span>
                          <span className="room-participants">
                            {room.participants}/{room.maxParticipants} participants
                          </span>
                        </div>
                        <div className="room-status">
                          {room.participants === room.maxParticipants ? (
                            <span className="status full">Full</span>
                          ) : (
                            <span className="status available">Join</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showRoomList && roomList.length === 0 && wsConnected && (
                <div className="no-rooms">
                  <p>No rooms available. Create a new room to get started!</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="video-screen">
            <div className="room-info">
              <h3>Room: {roomId}</h3>
              <div className="connection-status">
                {isConnected ? (
                  <span className="status connected">Connected</span>
                ) : isHost ? (
                  <span className="status waiting">Waiting for guest to join...</span>
                ) : (
                  <span className="status connecting">Establishing connection...</span>
                )}
              </div>
            </div>

            <div className={`video-grid ${!isHost ? 'guest-view' : ''}`}>
              {/* For guests, show remote video first */}
              {!isHost && remoteStream && (
                <div className="video-container remote">
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="video-element"
                    onLoadStart={() => console.log('Remote video load started')}
                    onLoadedData={() => console.log('Remote video data loaded')}
                    onCanPlayThrough={() => console.log('Remote video can play through')}
                  />
                  <div className="video-label">Host</div>
                </div>
              )}

              {/* For guests, show waiting message first if no remote stream */}
              {!isHost && !remoteStream && isConnected && (
                <div className="video-container remote waiting">
                  <div className="waiting-message">
                    <div className="spinner"></div>
                    <p>Waiting for host to join...</p>
                  </div>
                </div>
              )}

              {/* Local video - always shown */}
              <div className="video-container local">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="video-element"
                />
                <div className="video-label">You</div>
                <div className="video-overlay">
                  {isMuted && <div className="mute-indicator">🔇</div>}
                  {isVideoOff && <div className="video-off-indicator">📹</div>}
                </div>
              </div>

              {/* For hosts, show remote video second */}
              {isHost && remoteStream && (
                <div className="video-container remote">
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="video-element"
                    onLoadStart={() => console.log('Remote video load started')}
                    onLoadedData={() => console.log('Remote video data loaded')}
                    onCanPlayThrough={() => console.log('Remote video can play through')}
                  />
                  <div className="video-label">Guest</div>
                </div>
              )}

              {/* For hosts, show waiting message second if no remote stream */}
              {isHost && !remoteStream && isConnected && (
                <div className="video-container remote waiting">
                  <div className="waiting-message">
                    <div className="spinner"></div>
                    <p>Waiting for other user to join...</p>
                  </div>
                </div>
              )}

              {/* For hosts, show room share info second if not connected */}
              {isHost && !remoteStream && !isConnected && (
                <div className="video-container remote waiting">
                  <div className="waiting-message">
                    <div className="room-share-info">
                      <h4>Share this room code:</h4>
                      <div className="room-code">{roomId}</div>
                      <p>Waiting for someone to join...</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="controls">
              <button
                className={`control-btn ${isMuted ? 'active' : ''}`}
                onClick={toggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
              
              <button
                className={`control-btn ${isVideoOff ? 'active' : ''}`}
                onClick={toggleVideo}
                title={isVideoOff ? 'Turn on video' : 'Turn off video'}
              >
                {isVideoOff ? '📹' : '📷'}
              </button>
              
              <button
                className="control-btn debug-btn"
                onClick={() => setShowDebug(!showDebug)}
                title="Toggle debug info"
              >
                🐛
              </button>
              
              <button
                className="control-btn end-call"
                onClick={endCall}
                title="End call"
              >
                📞
              </button>
            </div>

            {showDebug && (
              <div className="debug-panel">
                <h4>Debug Information</h4>
                <div className="debug-info">
                  <p><strong>WebSocket:</strong> {wsConnected ? 'Connected' : 'Disconnected'}</p>
                  <p><strong>Room ID:</strong> {roomId}</p>
                  <p><strong>Is Host:</strong> {isHost ? 'Yes' : 'No'}</p>
                  <p><strong>Peer Connection:</strong> {peerConnectionRef.current ? 'Created' : 'Not created'}</p>
                  {peerConnectionRef.current && (
                    <>
                      <p><strong>Connection State:</strong> {peerConnectionRef.current.connectionState}</p>
                      <p><strong>ICE Connection State:</strong> {peerConnectionRef.current.iceConnectionState}</p>
                      <p><strong>ICE Gathering State:</strong> {peerConnectionRef.current.iceGatheringState}</p>
                    </>
                  )}
                  <p><strong>Local Stream:</strong> {localStream ? 'Active' : 'Not active'}</p>
                  <p><strong>Remote Stream:</strong> {remoteStream ? 'Active' : 'Not active'}</p>
                </div>
              </div>
            )}
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
