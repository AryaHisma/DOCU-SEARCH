# Docu-Search

A React + Node + Tailwind document search application with Ollama AI summary support.

## Features
- Upload PDF documents
- Search document content by keyword
- Download uploaded files
- Generate AI summaries using Ollama
- Simple JSON index for fast local search

## Folder structure
- `/server` — Express backend, PDF parsing, storage, Ollama summary API
- `/client` — React app with Tailwind UI

## Setup
1. Install dependencies:
   ```bash
   cd /home/arya/Docu-Search
   npm install
   npm install --prefix client
   ```

2. Start Ollama locally:
   ```bash
   ollama serve
   ```

3. Run the app in development:
   ```bash
   npm run dev
   ```

4. Open the frontend at http://localhost:5173

## Environment variables
Create a `.env` file in `/home/arya/Docu-Search` if you want to override defaults:

```bash
PORT=3000
OLLAMA_API_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama2
```

## Production build
```bash
npm run build
npm start
```

## Notes
- Uploaded PDFs are stored in `/server/uploads`
- The index is stored in `/server/index.json`
- Ollama must be running locally for summary generation
