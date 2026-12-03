const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const app = express();
const port = Number(process.env.API_PORT || process.env.PORT) || 5000;
const buildDirectory = path.join(__dirname, '..', 'build');
const buildIndex = path.join(buildDirectory, 'index.html');

app.disable('x-powered-by');
const maxImageBytes = 3 * 1024 * 1024;
const supportedImageTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

function isValidImage(image) {
    if (image === undefined) return true;
    if (
        !image ||
        typeof image !== 'object' ||
        !supportedImageTypes.has(image.mimeType) ||
        typeof image.data !== 'string' ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data) ||
        image.data.length % 4 !== 0
    ) {
        return false;
    }

    return Buffer.byteLength(image.data, 'base64') <= maxImageBytes;
}

app.use(express.json({ limit: '9mb' }));
app.use('/api/generate', rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
    },
}));

app.post('/api/generate', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const image = req.body?.image;
    const rawHistory = req.body?.history;

    if (!prompt && !image) {
        return res.status(400).json({ error: 'A prompt or image is required.' });
    }

    if (prompt.length > 12000) {
        return res.status(400).json({ error: 'The prompt must be 12,000 characters or fewer.' });
    }

    if (!isValidImage(image)) {
        return res.status(400).json({ error: 'Use a PNG, JPEG, or WebP image up to 3 MB.' });
    }

    if (rawHistory !== undefined && !Array.isArray(rawHistory)) {
        return res.status(400).json({ error: 'The conversation history is invalid.' });
    }

    const history = rawHistory || [];
    if (
        history.length > 12 ||
        history.some((message) => (
            !message ||
            !['user', 'model'].includes(message.role) ||
            typeof message.text !== 'string' ||
            message.text.length > 12000 ||
            !isValidImage(message.image)
        ))
    ) {
        return res.status(400).json({ error: 'The conversation history is invalid.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(503).json({ error: 'The server is missing its Gemini API key.' });
    }

    try {
        const ai = new GoogleGenAI({ apiKey });
        const contents = history.map((message) => ({
            role: message.role,
            parts: [
                ...(message.text ? [{ text: message.text }] : []),
                ...(message.image ? [{ inlineData: message.image }] : []),
            ],
        }));
        contents.push({
            role: 'user',
            parts: [
                ...(prompt ? [{ text: prompt }] : []),
                ...(image ? [{ inlineData: image }] : []),
            ],
        });

        const result = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
            contents,
            config: {
                maxOutputTokens: 4096,
                tools: [{ googleSearch: {} }],
            },
        });

        const text = result.text?.trim();
        if (!text) {
            console.error('Gemini returned no text for the prompt.');
            return res.status(502).json({ error: 'Gemini returned an empty response.' });
        }

        return res.json({ text });
    } catch (error) {
        console.error('Gemini request failed:', error);
        return res.status(502).json({ error: 'Gemini could not generate a response. Check the server logs.' });
    }
});

app.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'The request is too large. Use an image up to 3 MB.' });
    }
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'The request body must be valid JSON.' });
    }

    console.error('Request failed:', error);
    return res.status(500).json({ error: 'The server could not process the request.' });
});

app.use(express.static(buildDirectory));
app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/') && fs.existsSync(buildIndex)) {
        return res.sendFile(buildIndex);
    }

    return next();
});

app.listen(port, () => {
    console.log(`Gemini server listening on http://localhost:${port}`);
});
