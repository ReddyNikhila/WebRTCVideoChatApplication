'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react';

interface RoomProps { params: { roomId: string } }
interface PeerStream { socketId: string; stream: MediaStream; }
interface ChatMsg { sender: string; message: string; timestamp: string; }

export default function Room({ params }: RoomProps) {
  const router = useRouter();
  const roomId = params.roomId;

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<PeerStream[]>([]);
  const [status, setStatus] = useState<'waiting' | 'connecting' | 'connected'>('waiting');
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);

  const socketRef = useRef<Socket | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const peersRef = useRef<{ [socketId: string]: RTCPeerConnection }>({});
  const streamRef = useRef<MediaStream | null>(null);

  const STUN_SERVER = process.env.NEXT_PUBLIC_STUN_SERVER || 'stun:stun.l.google.com:19302';

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        setLocalStream(stream);
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const socket = io();
        socketRef.current = socket;

        socket.on('connect', () => {
          socket.emit('join-room', roomId);
        });

        socket.on('all-users', (otherUsers: string[]) => {
          if (otherUsers.length > 0) setStatus('connecting');
          otherUsers.forEach(userId => {
            const peer = createPeerConnection(userId, stream);
            peersRef.current[userId] = peer;
          });
        });

        socket.on('user-joined', (userId: string) => {
          setStatus('connecting');
        });

        socket.on('offer', async (payload: { caller: string, sdp: RTCSessionDescriptionInit }) => {
          const peer = createPeerConnection(payload.caller, stream);
          peersRef.current[payload.caller] = peer;
          await peer.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.emit('answer', { target: payload.caller, sdp: answer });
        });

        socket.on('answer', async (payload: { caller: string, sdp: RTCSessionDescriptionInit }) => {
          const peer = peersRef.current[payload.caller];
          if (peer) {
            await peer.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            setStatus('connected');
          }
        });

        socket.on('ice-candidate', async (payload: { caller: string, candidate: RTCIceCandidateInit }) => {
          const peer = peersRef.current[payload.caller];
          if (peer) {
            await peer.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(e => console.error(e));
          }
        });

        socket.on('user-disconnected', (userId: string) => {
          if (peersRef.current[userId]) {
            peersRef.current[userId].close();
            delete peersRef.current[userId];
          }
          setRemoteStreams(prev => {
            const updated = prev.filter(p => p.socketId !== userId);
            if (updated.length === 0) setStatus('waiting');
            return updated;
          });
        });

        socket.on('chat-message', (msg: ChatMsg) => {
          setChatMessages(prev => [...prev, msg]);
        });
      })
      .catch((error) => console.error('Error accessing media devices.', error));

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      Object.values(peersRef.current).forEach(peer => peer.close());
    };
  }, [roomId]);

  const createPeerConnection = (targetSocketId: string, stream: MediaStream) => {
    const peer = new RTCPeerConnection({ iceServers: [{ urls: STUN_SERVER }] });

    stream.getTracks().forEach(track => peer.addTrack(track, stream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit('ice-candidate', { target: targetSocketId, candidate: event.candidate });
      }
    };

    peer.ontrack = (event) => {
      setStatus('connected');
      setRemoteStreams(prev => {
        if (prev.find(p => p.socketId === targetSocketId)) return prev;
        return [...prev, { socketId: targetSocketId, stream: event.streams[0] }];
      });
    };

    peer.onnegotiationneeded = async () => {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      socketRef.current?.emit('offer', { target: targetSocketId, sdp: offer });
    };

    return peer;
  };

  const toggleMute = () => {
    if (streamRef.current) {
      const audioTrack = streamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleCamera = () => {
    if (streamRef.current) {
      const videoTrack = streamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCameraOff(!videoTrack.enabled);
      }
    }
  };

  const hangUp = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    Object.values(peersRef.current).forEach(peer => peer.close());
    socketRef.current?.disconnect();
    router.push('/');
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim() && socketRef.current) {
      socketRef.current.emit('send-chat', { roomId, message: chatInput });
      setChatInput('');
    }
  };

  return (
    <div className="flex h-screen w-full bg-gradient-to-br from-[#131f2f] to-[#11302b] text-white p-6 overflow-hidden">
      
      {/* 3-Column Container */}
      <div className="flex w-full h-full gap-4 max-w-[1600px] mx-auto">
        
        {/* LEFT COLUMN: Main Video & Controls */}
        <div className="flex-[5] flex flex-col relative h-full">
          
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-3 h-3 rounded-full ${status === 'connected' ? 'bg-[#22c55e]' : status === 'connecting' ? 'bg-blue-400' : 'bg-yellow-400'}`}></div>
            {status === 'waiting' && <span data-test-id="status-waiting" className="text-yellow-400 font-medium">Status: Waiting...</span>}
            {status === 'connecting' && <span data-test-id="status-connecting" className="text-blue-400 font-medium">Status: Connecting...</span>}
            {status === 'connected' && <span data-test-id="status-connected" className="text-[#22c55e] font-medium">Status: Connected</span>}
          </div>

          <div className="w-full flex-1 bg-black rounded-xl overflow-hidden shadow-lg border border-white/10 relative">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              data-test-id="local-video"
              className={`w-full h-full object-cover ${isCameraOff ? 'hidden' : ''}`}
            />
            {isCameraOff && <div className="absolute inset-0 flex items-center justify-center bg-gray-900 text-xl">Camera Off</div>}
          </div>

          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex gap-4">
            <button 
              onClick={toggleMute} 
              data-test-id="mute-mic-button" 
              className={`flex flex-col items-center justify-center p-4 rounded-xl w-24 transition-all border ${isMuted ? 'bg-red-500/80 border-red-400' : 'bg-[#314a6b] border-[#4b719f] hover:bg-[#3c5a82]'}`}
            >
              {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
              <span className="text-xs mt-2 font-medium">Mute/Unmute</span>
            </button>
            <button 
              onClick={toggleCamera} 
              data-test-id="toggle-camera-button" 
              className={`flex flex-col items-center justify-center p-4 rounded-xl w-24 transition-all border ${isCameraOff ? 'bg-red-500/80 border-red-400' : 'bg-[#2b5a41] border-[#3f845f] hover:bg-[#32694d]'}`}
            >
              {isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}
              <span className="text-xs mt-2 font-medium">Toggle Camera</span>
            </button>
            <button 
              onClick={hangUp} 
              data-test-id="hangup-button" 
              className="flex flex-col items-center justify-center p-4 rounded-xl w-24 transition-all border bg-[#8b3232] border-[#ba4343] hover:bg-[#a13a3a]"
            >
              <PhoneOff size={24} />
              <span className="text-xs mt-2 font-medium">Hang Up</span>
            </button>
          </div>
        </div>

        {/* MIDDLE COLUMN: Remote Videos */}
        <div 
          data-test-id="remote-video-container" 
          className="flex-[2] grid grid-cols-1 auto-rows-[minmax(0,1fr)] gap-4 pt-9"
        >
          {remoteStreams.map((peer) => (
            <div key={peer.socketId} className="w-full bg-black rounded-xl overflow-hidden shadow-lg border border-white/10 relative h-full">
              <VideoPlayer stream={peer.stream} />
            </div>
          ))}
          {Array.from({ length: Math.max(0, 3 - remoteStreams.length) }).map((_, i) => (
            <div key={`empty-${i}`} className="w-full bg-black/40 rounded-xl overflow-hidden border border-white/5 relative h-full flex items-center justify-center text-white/30">
              Waiting...
            </div>
          ))}
        </div>

        {/* RIGHT COLUMN: Light Chat Interface */}
        <div className="flex-[3] bg-[#f0f2f5] text-gray-800 rounded-xl flex flex-col p-4 shadow-xl border border-white/20 pt-9">
          <div data-test-id="chat-log" className="flex-1 overflow-y-auto space-y-2 mb-4 pr-2">
            {chatMessages.length === 0 ? (
               <div className="text-gray-400 text-sm">No messages yet.</div>
            ) : null}
            
            {chatMessages.map((msg, i) => {
              const isMe = socketRef.current?.id === msg.sender;
              return (
                <div key={i} data-test-id="chat-message" className="text-sm bg-white p-3 rounded-lg shadow-sm border border-gray-200">
                  <span className="block text-xs font-bold text-gray-500 mb-1">
                    {isMe ? 'User (You)' : `User ${msg.sender.substring(0,4)}`}
                  </span>
                  <span>{msg.message}</span>
                </div>
              );
            })}
          </div>

          <form onSubmit={sendChat} className="flex gap-2">
            <input
              type="text"
              data-test-id="chat-input"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 bg-white border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:border-[#4b719f]"
              placeholder="Type a message..."
            />
            <button 
              type="submit" 
              data-test-id="chat-submit" 
              className="bg-[#5b7890] text-white px-5 rounded-lg hover:bg-[#4b6479] transition-colors text-sm font-medium"
            >
              Submit
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const VideoPlayer = ({ stream }: { stream: MediaStream }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);
  return <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />;
};