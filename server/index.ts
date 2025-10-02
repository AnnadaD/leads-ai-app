import express from 'express';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { cwd } from 'node:process';
import { WebSocketServer } from 'ws';
import connectDB from './db';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// API routes will be re-integrated later
// app.use("/api", router);

const server = createServer(app);

// Vite development server setup
if (process.env.NODE_ENV === "development") {
  console.log('Setting up Vite dev server...');
  import('./vite').then(({ setupVite }) => {
    console.log('Vite module loaded, calling setupVite...');
    setupVite(app, server);
    console.log('setupVite called.');
  }).catch(err => {
    console.error('Failed to load or setup Vite:', err);
  });
} else {
  // Serve static files in production
  app.use(express.static(join(cwd(), "dist/public")));
  // Fallback to index.html
  app.get('*', (req, res) => {
    res.sendFile(join(cwd(), 'dist/public', 'index.html'));
  });
}

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  console.log("Client connected");
  ws.on("close", () => console.log("Client disconnected"));
});

// Start the server after connecting to the database
console.log('Attempting to connect to MongoDB...');
connectDB().then(() => {
  console.log('MongoDB connected successfully');
  server.listen(port, () => {
    console.log(`Express server listening on http://localhost:${port}`);
  });
}).catch(err => {
  console.error('Failed to connect to MongoDB', err);
  process.exit(1);
});

