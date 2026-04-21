import WebSocket, { WebSocketServer } from 'ws';
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { GameServerEngine } from './GameServerEngine';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_KEY || ''; // Needs to be the Service Role Key ideally, or Anon for now
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8585;

// Express setup (optional API routes)
const app = express();
app.use(cors());
app.get('/health', (req, res) => res.send('OK'));

const server = app.listen(PORT, () => {
  console.log(`[Server] Listening on port ${PORT}`);
});

// WebSocket setup
const wss = new WebSocketServer({ server });

const gameEngine = new GameServerEngine(wss);

wss.on('connection', (ws) => {
  console.log('[WS] New connection established.');

  let playerId: string | null = null;

  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg.toString());
      
      switch (data.type) {
        case 'join':
          playerId = data.id;
          gameEngine.onPlayerJoin(ws, data.id, data.name);
          break;
        case 'input':
          if (playerId) gameEngine.onPlayerInput(playerId, data);
          break;
        case 'shoot':
          if (playerId) gameEngine.onPlayerShoot(playerId, data);
          break;
        case 'upgrade':
          if (playerId) gameEngine.onPlayerUpgrade(playerId, data.stat);
          break;
        case 'evolve':
          if (playerId) gameEngine.onPlayerEvolve(playerId, data.shipClass);
          break;
        case 'leave':
          if (playerId) gameEngine.onPlayerLeave(playerId);
          break;
      }
    } catch (e) {
      console.error('[WS] Error parsing message:', e);
    }
  });

  ws.on('close', () => {
    if (playerId) {
      gameEngine.onPlayerLeave(playerId);
      console.log(`[WS] Connection closed for player ${playerId}`);
    }
  });
});

console.log(`[Server] Game Engine and WebSockets running.`);
