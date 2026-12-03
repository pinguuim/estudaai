require('dotenv').config();

const path = require('node:path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const { extractOfficeText } = require('./src/document-extractors');

const app = express();
const port = Number(process.env.PORT) || 3000;
const model = 'gemini-3-flash-preview';
const publicDirectory = path.join(__dirname, 'public');

app.use(express.json({ limit: '20mb' }));

const geminiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Limite de pedidos atingido. Tenta novamente mais tarde.' }
});

const fileUploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Limite de carregamentos atingido. Tenta novamente mais tarde.' }
});

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024, files: 1 }
});

app.post('/api/extract', fileUploadLimiter, upload.single('file'), async (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Não foi recebido nenhum ficheiro.' });
    }

    try {
        const text = await extractOfficeText(req.file.originalname, req.file.buffer);
        return res.json({ text });
    } catch (error) {
        return res.status(422).json({ error: error.message || 'Não foi possível ler este documento.' });
    }
});

app.post('/api/gemini', geminiLimiter, async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: 'Configura GEMINI_API_KEY no ficheiro .env para ativar o Gemini.' });
    }

    if (!req.body || !Array.isArray(req.body.contents) || req.body.contents.length === 0) {
        return res.status(400).json({ error: 'O pedido não contém mensagens para analisar.' });
    }

    try {
        const query = new URLSearchParams({ key: process.env.GEMINI_API_KEY });
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?${query}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req.body),
                signal: AbortSignal.timeout(60_000)
            }
        );
        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: data.error?.message || 'O Gemini não conseguiu processar o pedido.'
            });
        }

        const text = data.candidates?.[0]?.content?.parts
            ?.filter(part => typeof part.text === 'string')
            .map(part => part.text)
            .join('');
        if (!text) {
            return res.status(502).json({ error: 'O Gemini devolveu uma resposta vazia.' });
        }

        return res.json({ text });
    } catch (error) {
        const status = error.name === 'TimeoutError' ? 504 : 502;
        return res.status(status).json({
            error: status === 504
                ? 'O pedido ao Gemini excedeu o tempo limite.'
                : 'Não foi possível contactar o serviço Gemini.'
        });
    }
});

app.use(express.static(publicDirectory));

app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'O ficheiro excede o limite de 15 MB.' });
    }
    if (error instanceof SyntaxError && 'body' in error) {
        return res.status(400).json({ error: 'O corpo do pedido não contém JSON válido.' });
    }
    return res.status(500).json({ error: 'O servidor não conseguiu processar o pedido.' });
});

app.listen(port, () => {
    console.log(`EstudaIA disponível em http://localhost:${port}`);
});
