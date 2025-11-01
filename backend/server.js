import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import websocketManager from './websocket/websocketManager.js';
import messagesRouter from './routes/messages.js';
import authRouter from './routes/auth.js';
import profileRouter from './routes/profile.js';
import friendsRouter from './routes/friends.js';
import groupsRouter from './routes/groups.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Статическая раздача файлов (аватары)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket Manager
websocketManager.initialize(server, '/ws');

// API routes
app.use('/api', authRouter); // Auth routes (register, login) - без защиты
app.use('/api', messagesRouter); // Messages routes - с защитой через middleware
app.use('/api', profileRouter); // Profile routes - с защитой
app.use('/api', friendsRouter); // Friends routes - с защитой
app.use('/api', groupsRouter); // Groups routes - с защитой

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    connectedClients: websocketManager.getConnectionCount()
  });
});

// API status endpoint
app.get('/api/status', (req, res) => {
  res.json({
    server: 'Chat Server',
    version: '1.0.0',
    connectedClients: websocketManager.getConnectionCount(),
    connectedUsers: websocketManager.getConnectedUsers()
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket server ready on ws://localhost:${PORT}/ws`);
});

