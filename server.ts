import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server as SocketIOServer } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();
const port = parseInt(process.env.PORT || '3000', 10);

app.prepare().then(() => {
    const httpServer = createServer((req, res) => {
        const parsedUrl = parse(req.url!, true);
        handle(req, res, parsedUrl);
    });

    const io = new SocketIOServer(httpServer, {
        cors: { origin: "*", methods: ["GET", "POST"] }
    });

    io.on('connection', (socket) => {
        console.log('User connected:', socket.id);

        socket.on('join-room', (roomId: string) => {
            socket.join(roomId);
            const clientsInRoom = Array.from(io.sockets.adapter.rooms.get(roomId) || []);
            const otherUsers = clientsInRoom.filter(id => id !== socket.id);

            socket.emit('all-users', otherUsers);
            socket.to(roomId).emit('user-joined', socket.id);
        });

        socket.on('offer', (payload) => {
            io.to(payload.target).emit('offer', {
                caller: socket.id,
                sdp: payload.sdp
            });
        });

        socket.on('answer', (payload) => {
            io.to(payload.target).emit('answer', {
                caller: socket.id,
                sdp: payload.sdp
            });
        });

        socket.on('ice-candidate', (payload) => {
            io.to(payload.target).emit('ice-candidate', {
                caller: socket.id,
                candidate: payload.candidate
            });
        });

        socket.on('send-chat', (payload) => {
            io.to(payload.roomId).emit('chat-message', {
                sender: socket.id,
                message: payload.message,
                timestamp: new Date().toISOString()
            });
        });

        socket.on('disconnecting', () => {
            const rooms = Array.from(socket.rooms);
            rooms.forEach(roomId => {
                if (roomId !== socket.id) {
                    socket.to(roomId).emit('user-disconnected', socket.id);
                }
            });
        });

        socket.on('disconnect', () => {
            console.log('User disconnected:', socket.id);
        });
    });

    httpServer.listen(port, '0.0.0.0', () => {
        console.log(`> Ready on http://0.0.0.0:${port}`);
    });
});