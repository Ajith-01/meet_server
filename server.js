// server.js
const express = require('express');
const http = require('http'); // Used to explicitly create HTTP server
const { Server } = require('socket.io'); // Import the Socket.io Server class
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// 1. Create the HTTP Server
const server = http.createServer(app);

// 2. Attach Socket.io to the HTTP Server
// The cors option is important to allow your frontend (which will be on a different port) to connect.
const io = new Server(server, {
    cors: {
        origin: "https://video-meet-nh7m.vercel.app/", // WARNING: For development only. Use your frontend URL (e.g., http://localhost:3000) in production.
        methods: ["GET", "POST"]
    }
});

// Basic Express Route
app.get('/', (req, res) => {
  res.send('Video Meeting Signaling Server is Running');
});

// 3. Socket.io Connection Logic (The Signaling Core)
// server.js (UPDATED Signaling Core)
// ... (all required imports and server setup code) ...

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // 1. EVENT: joinRoom
    // When a user wants to enter a meeting room.
    socket.on('joinRoom', ({ roomId, userId }) => {
        socket.join(roomId);
        console.log(`${userId} joined room: ${roomId}`);

        // Notify others in the room that a new user has joined.
        // The 'to(roomId)' sends the message to everyone in the room EXCEPT the sender.
        socket.to(roomId).emit('userJoined', userId);

        // --- ROOM MANAGEMENT EVENTS ---
        
        // 2. EVENT: sendingSignal
        // A user sends an offer or answer to establish a direct WebRTC connection.
        socket.on('sendingSignal', ({ userToSignal, signal, callerId }) => {
            // Forward the signal to the intended recipient.
            io.to(userToSignal).emit('userSignal', { signal, callerId });
        });

        // 3. EVENT: returningSignal
        // The recipient sends their answer back to the original caller.
        socket.on('returningSignal', ({ signal, callerId }) => {
            // Forward the returning signal to the caller.
            io.to(callerId).emit('receivingReturnSignal', { signal, id: socket.id });
        });
        
        // 4. EVENT: disconnect
        // When a user closes the browser or leaves the room.
        socket.on('disconnect', () => {
            console.log(`${userId} disconnected from room: ${roomId}`);
            // Notify others in the room that a user has left.
            socket.to(roomId).emit('userLeft', userId);
        });
    });
});

// ... (server.listen block) ...

// 4. Start the Server
server.listen(PORT, () => {
    console.log(`Signaling Server listening on port ${PORT}`);
    console.log(`Open http://localhost:${PORT}`);
});