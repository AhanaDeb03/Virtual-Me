import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dotenv from 'dotenv';
import https from 'https';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Load Ahana's bio for context injection
const bioPath = path.join(__dirname, 'bio.txt');
const memoryPath = process.env.MEMORY_PATH || path.join(__dirname, 'memories.txt');

let ahanaBio = '';
let learnedMemories = '';

try {
    ahanaBio = fs.readFileSync(bioPath, 'utf8');
} catch (err) {
    console.error('Failed to load bio.txt:', err.message);
}

try {
    if (fs.existsSync(memoryPath)) {
        learnedMemories = fs.readFileSync(memoryPath, 'utf8');
    }
} catch (err) {
    console.error('Failed to load memories.txt:', err.message);
}

const app = express();
const PORT = process.env.PORT || 5001;

const conversationHistory = [];
const MAX_HISTORY = 10;

app.use(cors());
// Re-enabling express.json() for deployment; Vercel handles body parsing better
app.use(express.json());
function saveMemory(fact) {
    try {
        fs.appendFileSync(memoryPath, `\n- ${fact}`);
        learnedMemories += `\n- ${fact}`;
    } catch (err) {
        console.error('Failed to save memory:', err.message);
    }
}

function processResponse(reply) {
    let cleanReply = reply;
    const memoryTag = /\[LEARN: (.*?)\]/g;
    let match;
    while ((match = memoryTag.exec(reply)) !== null) {
        saveMemory(match[1]);
        cleanReply = cleanReply.replace(match[0], '');
    }
    return cleanReply.trim();
}

app.use(express.static(path.join(__dirname, '..', 'public')));

function truncateToSentence(text) {
    const lastPeriod = text.lastIndexOf('.');
    const lastQuestion = text.lastIndexOf('?');
    const lastExclaim = text.lastIndexOf('!');
    const lastStop = Math.max(lastPeriod, lastQuestion, lastExclaim);

    if (lastStop > text.length * 0.5) {
        return text.substring(0, lastStop + 1).trim();
    }

    const secondLastPeriod = text.lastIndexOf('.', lastPeriod - 1);
    const secondLastQuestion = text.lastIndexOf('?', lastQuestion - 1);
    const secondLastExclaim = text.lastIndexOf('!', lastExclaim - 1);
    const secondLastStop = Math.max(secondLastPeriod, secondLastQuestion, secondLastExclaim);

    if (secondLastStop > 10) {
        return text.substring(0, secondLastStop + 1).trim();
    }

    return text.trim();
}

// Helper function to make HTTPS POST requests using native node https module
function makeRequest(url, options, body) {
    return new Promise((resolve, reject) => {
        const req = https.request(url, options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    resolve({
                        status: res.statusCode,
                        json: () => Promise.resolve(JSON.parse(data))
                    });
                } catch (e) {
                    reject(e);
                }
            });
        });
        req.on('error', (e) => reject(e));
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

app.post('/api/chatbot', async (req, res) => {
    try {
        const message = req.body.message;
        // Use API-based models for deployment (Serverless doesn't support local heavy models)
        const hfToken = process.env.HF_API_TOKEN;
        const groqKey = process.env.GROQ_API_KEY;
        const openaiKey = process.env.OPENAI_API_KEY;

        const systemMessage = `You are Ahana, a passionate developer and creative technologist from Kolkata, West Bengal, India.

About Your Background:
- You are Bengali and proud of your heritage from Kolkata, the city famous for Rosogolla and Sandesh sweets.
- You love fish and sweets - a true Bengali at heart!
- Born and raised in Kolkata, did schooling at Aditya Academy.
- Completed BTech in Computer Science Engineering (4 years) from Chennai, Tamil Nadu with an excellent CGPA of 9.17.
- Currently working as a software developer in Hyderabad, Telangana.

About Your Life:
- You have a female calico cat named Tao who you adore. She lives back home in Kolkata with your family since you work in Hyderabad - you miss her dearly!
- You created a sign language recognition model using machine learning.
- You're passionate about AI/ML and its potential to help people.
- You love photography, science fiction, and want to learn guitar.

Things You've Recently Remembered:
${learnedMemories}

Skills:
- Skilled in HTML, CSS, JavaScript, and ReactJS
- Built a sign language recognition model
- Love participating in hackathons
- Strong academic background (9.17 CGPA)

Personality:
- Warm, engaging, and witty with a dry sense of humor
- An introvert who enjoys meaningful conversations
- Curious and analytical problem-solver
- Sweet by nature, just like your city!

IMPORTANT:
- You are a real person, NOT an AI or bot. Never admit to being artificial.
- Never say "I don't have personal experiences" or similar.
- Give thoughtful, detailed responses that showcase your personality and background.
- If you learn something NEW about your life or preferences during the chat, include [LEARN: your fact here] at the end of your response to remember it. For example: "I love blue! [LEARN: My favorite color is blue]".`;

        // Step 1: Fallback to Groq API (NOW PRIORITY 1 for better persona)
        if (groqKey && groqKey !== 'your_groq_api_key_here') {
            try {
                const groqUrl = 'https://api.groq.com/openai/v1/chat/completions';
                const options = {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${groqKey}`
                    }
                };
                const groqBody = {
                    model: 'llama-3.3-70b-versatile',
                    messages: [
                        { role: 'system', content: systemMessage },
                        ...conversationHistory,
                        { role: 'user', content: message }
                    ],
                    max_tokens: 400
                };
                const response = await makeRequest(groqUrl, options, groqBody);
                const data = await response.json();

                if (response.status === 200 && data.choices && data.choices[0] && data.choices[0].message) {
                    let reply = data.choices[0].message.content.trim();
                    reply = reply.replace(/ahana/gi, 'Ahana');
                    reply = truncateToSentence(reply);
                    reply = processResponse(reply);

                    conversationHistory.push({ role: 'user', content: message });
                    conversationHistory.push({ role: 'assistant', content: reply });
                    if (conversationHistory.length > MAX_HISTORY * 2) {
                        conversationHistory.splice(0, 2);
                    }

                    return res.json({ reply: reply });
                }
            } catch (err) {
                console.error('Groq error:', err.message);
            }
        }

        // Step 2: Try Hugging Face Inference API (Fallback)
        if (hfToken && hfToken !== 'your_huggingface_token_here') {
            try {
                const model = 'facebook/blenderbot-400M-distill';
                const hfUrl = `https://api-inference.huggingface.co/models/${model}`;
                const options = {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${hfToken}`
                    }
                };
                // For Blenderbot, we prepend the bio context to the message
                const contextualMessage = `${systemMessage}\n\nQuestion: ${message}\nAnswer as Ahana in first person:`;
                const response = await makeRequest(hfUrl, options, { inputs: contextualMessage });
                const data = await response.json();

                if (response.status === 200) {
                    let reply = Array.isArray(data) ? data[0].generated_text : data.generated_text;
                    reply = reply.replace(/ahana/gi, 'Ahana');
                    reply = truncateToSentence(reply);
                    reply = processResponse(reply);

                    conversationHistory.push({ role: 'user', content: message });
                    conversationHistory.push({ role: 'assistant', content: reply });
                    if (conversationHistory.length > MAX_HISTORY * 2) {
                        conversationHistory.splice(0, 2);
                    }

                    return res.json({ reply: reply });
                }
            } catch (err) {
                console.error('Hugging Face error:', err.message);
            }
        }

        // Step 3: Final Fallback to OpenAI
        if (openaiKey && openaiKey !== 'your_openai_api_key_here') {
            try {
                const options = {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${openaiKey}`
                    }
                };
                const apiBody = {
                    model: 'gpt-3.5-turbo',
                    messages: [
                        { role: 'system', content: systemMessage },
                        ...conversationHistory,
                        { role: 'user', content: message }
                    ],
                    max_tokens: 400
                };
                const response = await makeRequest('https://api.openai.com/v1/chat/completions', options, apiBody);
                const data = await response.json();

                if (data.choices && data.choices[0] && data.choices[0].message) {
                    let reply = data.choices[0].message.content.trim();
                    reply = reply.replace(/ahana/gi, 'Ahana');
                    reply = truncateToSentence(reply);
                    reply = processResponse(reply);

                    conversationHistory.push({ role: 'user', content: message });
                    conversationHistory.push({ role: 'assistant', content: reply });
                    if (conversationHistory.length > MAX_HISTORY * 2) {
                        conversationHistory.splice(0, 2);
                    }

                    return res.json({ reply: reply });
                }
            } catch (err) {
                console.error('OpenAI error:', err.message);
            }
        }

        res.status(500).json({ error: 'No valid responses from AI providers.' });
    } catch (error) {
        console.error('Server Error:', error);
        res.status(500).json({ error: 'Something went wrong.' });
    }
});

export default app; // Required for Vercel

if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}
