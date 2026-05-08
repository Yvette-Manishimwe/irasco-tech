import path from 'path';
import dotenv from 'dotenv';
import { createWebSocketServer } from './websocket-server.ts'
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
const WS_PORT = parseInt(process.env.WS_PORT || '4000', 10)

createWebSocketServer(WS_PORT)

console.log(`WebSocket server started on port ${WS_PORT}`)
