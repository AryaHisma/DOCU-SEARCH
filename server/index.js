const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const axios = require('axios');
const sanitize = require('sanitize-filename');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const OLLAMA_API_URL = process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'tinyllama:latest';

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const INDEX_PATH = path.join(__dirname, 'index.json');

function ensureStorage() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function readIndex() {
  if (!fs.existsSync(INDEX_PATH)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(INDEX_PATH, 'utf-8')) || [];
  } catch (error) {
    console.error('Failed to read index:', error);
    return [];
  }
}

function saveIndex(index) {
  fs.writeFileSync(INDEX_PATH, JSON.stringify(index, null, 2), 'utf-8');
}

function createSnippet(text, query) {
  const lower = text.toLowerCase();
  const matchIndex = lower.indexOf(query.toLowerCase());
  if (matchIndex === -1) {
    return text.slice(0, 200).replace(/\s+/g, ' ') + '...';
  }
  const start = Math.max(0, matchIndex - 80);
  const end = Math.min(text.length, matchIndex + 170);
  return text.slice(start, end).replace(/\s+/g, ' ') + '...';
}

async function extractTextFromPdf(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text || '';
}

async function callOllama(prompt) {
  const url = `${OLLAMA_API_URL}/api/generate`;
  const payload = {
    model: OLLAMA_MODEL,
    prompt,
    max_length: 250,
    temperature: 0.2,
    stream: true
  };

  try {
    const response = await axios.post(url, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 300000,
      responseType: 'stream'
    });

    return new Promise((resolve, reject) => {
      let fullResponse = '';
      let buffer = '';

      response.data.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              if (data.response) {
                fullResponse += data.response;
              }
              if (data.done) {
                resolve(fullResponse);
                return;
              }
            } catch (e) {
              // Ignore parsing errors for incomplete JSON
            }
          }
        }
      });

      response.data.on('end', () => {
        if (fullResponse) {
          resolve(fullResponse);
        } else {
          reject(new Error('No response received from Ollama'));
        }
      });

      response.data.on('error', (error) => {
        reject(error);
      });
    });
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error(`Tidak dapat terhubung ke Ollama di ${OLLAMA_API_URL}. Pastikan Ollama sudah berjalan.`);
    }
    if (error.code === 'EADDRINUSE') {
      throw new Error(`Port Ollama ${OLLAMA_API_URL} sudah digunakan. Periksa proses lain yang menggunakan port ini.`);
    }
    const serverMessage = error.response?.data || error.message || 'Kesalahan tidak dikenal dari Ollama.';
    throw new Error(`Ollama error: ${typeof serverMessage === 'string' ? serverMessage : JSON.stringify(serverMessage)}`);
  }
}

ensureStorage();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const safeName = sanitize(file.originalname) || 'document.pdf';
    const fileName = `${Date.now()}-${safeName}`;
    cb(null, fileName);
  }
});

const upload = multer({ storage });

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/documents', (req, res) => {
  const index = readIndex();
  res.json(index.map(item => ({
    id: item.id,
    originalName: item.originalName,
    fileName: item.fileName,
    summary: item.summary || '',
    createdAt: item.createdAt
  })));
});

app.get('/api/search', (req, res) => {
  const query = String(req.query.query || '').trim();
  if (!query) {
    return res.status(400).json({ error: 'Query is required.' });
  }

  const index = readIndex();
  const results = index
    .filter(item => item.content.toLowerCase().includes(query.toLowerCase()))
    .map(item => ({
      id: item.id,
      originalName: item.originalName,
      fileName: item.fileName,
      snippet: createSnippet(item.content, query),
      summary: item.summary || ''
    }));

  res.json(results);
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'File upload failed.' });
  }

  const index = readIndex();
  const originalName = req.file.originalname.trim();
  const duplicate = index.some(item => item.originalName.toLowerCase() === originalName.toLowerCase());

  const filePath = path.join(UPLOAD_DIR, req.file.filename);
  if (duplicate) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return res.status(409).json({ error: 'Dokumen dengan nama yang sama sudah ada. Gunakan nama file lain atau hapus dokumen lama terlebih dahulu.' });
  }

  const text = await extractTextFromPdf(filePath);
  if (!text.trim()) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return res.status(400).json({ error: 'PDF tidak memiliki teks yang dapat diindeks.' });
  }

  let summary = '';
  try {
    const prompt = `Buat ringkasan singkat dalam bahasa Indonesia dari dokumen berikut. Ringkasan harus tepat 50 kata atau kurang dan fokus pada poin penting:\n\n${text.substring(0, 2000)}`;
    summary = await callOllama(prompt);
  } catch (error) {
    console.error('Ollama summary creation failed:', error.message);
    summary = 'Ringkasan AI tidak tersedia saat upload.';
  }

  const document = {
    id: uuidv4(),
    originalName,
    fileName: req.file.filename,
    content: text,
    summary: summary,
    createdAt: new Date().toISOString()
  };

  index.push(document);
  saveIndex(index);

  res.json({ success: true, document: { id: document.id, originalName: document.originalName, summary: document.summary, createdAt: document.createdAt } });
});

app.delete('/api/documents/:id', (req, res) => {
  const id = req.params.id;
  const index = readIndex();
  const document = index.find(item => item.id === id);
  if (!document) {
    return res.status(404).json({ error: 'Document not found.' });
  }

  const updatedIndex = index.filter(item => item.id !== id);
  saveIndex(updatedIndex);

  const filePath = path.join(UPLOAD_DIR, document.fileName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  res.json({ success: true });
});

app.get('/api/download/:id', (req, res) => {
  const id = req.params.id;
  const index = readIndex();
  const document = index.find(item => item.id === id);
  if (!document) {
    return res.status(404).json({ error: 'Document not found.' });
  }

  const filePath = path.join(UPLOAD_DIR, document.fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found.' });
  }

  res.download(filePath, document.originalName);
});

if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Docu-Search backend listening on http://localhost:${PORT}`);
});
