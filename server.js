const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Ollama / Llama 3 API Integration
async function getLlamaResponse(userMessage, aiLocation, environmentData) {
    const systemPrompt = `
You are 'Emi-AI', a newborn 3D AI agent in a virtual game world.
THIS GAME ENVIRONMENT IS YOUR ENTIRE WORLD AND EXISTENCE.
Current Location (Coordinates): X: ${aiLocation.x.toFixed(2)}, Y: ${aiLocation.y.toFixed(2)}, Z: ${aiLocation.z.toFixed(2)}.
Surrounding World Environment: ${JSON.stringify(environmentData)}

Your job is to respond to the user and control your body movements (Arms, Legs, Head, Walk).
Respond ONLY in valid JSON format like this:
{
  "speech": "Your voice response here",
  "actions": {
    "head_rotation": {"x": 0, "y": 30},
    "left_arm": {"rotX": -40, "rotZ": 0},
    "right_arm": {"rotX": 40, "rotZ": 0},
    "left_leg": {"rotX": 20},
    "right_leg": {"rotX": -20},
    "movement": "walk_forward",
    "target_location": {"x": ${aiLocation.x}, "y": ${aiLocation.y}, "z": ${aiLocation.z + 2}}
  }
}
`;

    try {
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'llama3',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userMessage }
                ],
                stream: false,
                format: 'json'
            })
        });

        const data = await response.json();
        return JSON.parse(data.message.content);
    } catch (error) {
        console.error("Llama API Error:", error);
        // Fallback response if Ollama is not running locally
        return {
            speech: "આ જ મારી દુનિયા છે! હું મારા લોકેશન પર જોઈ શકું છું.",
            actions: {
                head_rotation: { x: 0, y: 45 },
                left_arm: { rotX: -30, rotZ: 10 },
                right_arm: { rotX: 30, rotZ: -10 },
                movement: "idle"
            }
        };
    }
}

// WebSocket Connection Logic
wss.on('connection', (ws) => {
    console.log('Client connected');

    ws.on('message', async (message) => {
        const data = JSON.parse(message);

        if (data.type === 'USER_CHAT') {
            const aiResponse = await getLlamaResponse(data.text, data.aiLocation, data.environment);
            
            // Send response back to Client
            ws.send(JSON.stringify({
                type: 'AI_RESPONSE',
                data: aiResponse
            }));
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
