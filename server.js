const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 8080;

// 👉 હવે ફોલ્ડર વગર મેઈન ડિરેક્ટરીમાંથી જ ડાયરેક્ટ index.html લોડ થશે!
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// બાકીની બધી static ફાઈલો પણ મેઈન ડિરેક્ટરીમાંથી જ મળશે
app.use(express.static(__dirname));

let players = {};

wss.on('connection', (ws) => {
    const playerId = 'player_' + Math.random().toString(36).substr(2, 7);
    console.log(`[SERVER] Connected: ${playerId}`);

    ws.send(JSON.stringify({
        type: 'INIT',
        id: playerId,
        players: players
    }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            if (data.type === 'PLAYER_MOVE') {
                players[playerId] = {
                    x: data.x,
                    y: data.y,
                    z: data.z,
                    rotY: data.rotY
                };
                broadcast({ type: 'UPDATE_PLAYERS', players: players });
            }
        } catch (e) {
            console.error("Invalid packet format", e);
        }
    });

    ws.on('close', () => {
        delete players[playerId];
        broadcast({ type: 'PLAYER_LEAVE', id: playerId });
        console.log(`[SERVER] Disconnected: ${playerId}`);
    });
});

function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

server.listen(PORT, () => {
    console.log(`🚀 24/7 Game Server running on port ${PORT}`);
});
