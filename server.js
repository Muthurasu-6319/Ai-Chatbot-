const express = require('express');
const multer = require('multer');
const AdmZip = require('adm-zip');
const path = require('path');
const axios = require('axios');
const util = require('util');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

// Set Express JSON body limit higher for large chat histories/file contexts
app.use(express.static('public'));
app.use(express.json({ limit: '10mb' })); 

// --- Gemini API Setup ---
// Replace the placeholder with your actual API key if running outside the Canvas environment.
const API_KEY = 'AIzaSyC_c5SS9TTLA8dUGMnH-iNhjq12upZL8VA'; 
const CHAT_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;

// --- Extract Text from ZIP (Internal Helper) ---
function extractTextFromZip(buffer) {
  const zip = new AdmZip(buffer);
  const entries = zip.getEntries();
  const texts = [];
  const MAX_CHAR_PER_FILE = 20000;
  // Allowed file types for text extraction
  const textTypes = ['.txt', '.md', '.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.json', '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.sh', '.xml', '.yml', '.yaml'];

  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const ext = path.extname(entry.entryName).toLowerCase();
    
    // Accept only specified text file types
    if (textTypes.includes(ext)) {
      try {
        let text = entry.getData().toString('utf8');
        if (text.length > MAX_CHAR_PER_FILE) {
          text = text.slice(0, MAX_CHAR_PER_FILE) + `\n[CONTENT TRUNCATED AFTER ${MAX_CHAR_PER_FILE} CHARACTERS]`;
        }
        texts.push(`### File: ${entry.entryName}\n\n${text}`);
      } catch (e) {
        console.error(`Error reading ${entry.entryName}: ${e.message}`);
        texts.push(`### File: ${entry.entryName}\n[ERROR: Could not read file content.]`);
      }
    }
  }
  
  if (texts.length === 0) {
    return 'No recognizable text files found in the archive.';
  }
  
  // Return extracted content
  return texts.join('\n\n---\n\n');
}

// --- File Upload Endpoint (for ZIP and single files) ---
app.post('/api/upload-file', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    let content = '';
    const fileName = req.file.originalname;
    const ext = path.extname(fileName).toLowerCase();

    if (ext === '.zip') {
      content = extractTextFromZip(req.file.buffer);
    } else {
      // For non-ZIP files
      content = req.file.buffer.toString('utf8');
      if (content.length > 50000) { // Max size for a single file
          content = content.slice(0, 50000) + `\n[CONTENT TRUNCATED AFTER 50000 CHARACTERS]`;
      }
      content = `### File: ${fileName}\n\n${content}`;
    }

    if (!content || content.includes('No recognizable text files found')) {
      return res.status(200).json({ ok: true, context: content, analysis: content });
    }

    // Default instruction for initial analysis (always in English)
    const initialPrompt = `Analyze the provided file content thoroughly. Provide a brief (2-3 sentence) summary of what this code/document is about. Use professional and encouraging tone. The response MUST be in English.`;

    // First API call: to get the analysis summary
    const response = await axios.post(CHAT_API_URL, { 
      contents: [{ parts: [{ text: content }] }, { parts: [{ text: initialPrompt }] }]
    }, { 
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000 // Set timeout to 60 seconds (60000 ms)
    });

    const analysis = response.data.candidates?.[0]?.content?.parts?.[0]?.text || 'No analysis could be generated.';
    
    // Send full file content as context
    res.json({ ok: true, context: content, analysis: analysis });
    
  } catch (err) {
    // Check for common timeout error codes
    let errorMessage = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT' ? 
                       'API request timed out (60 seconds exceeded). Try reducing file size or simplifying the query.' : 
                       err.message;

    console.error('File Upload/Analysis Error:', util.inspect(err.response?.data || errorMessage, { depth: 5 }));
    res.status(500).json({ error: 'Error analyzing file content: ' + errorMessage });
  }
});

// --- Chat Endpoint (To manage the conversation) ---
app.post('/api/chat', async (req, res) => {
  try {
    // Receive the dynamically generated systemInstruction from the frontend
    const { messages, fileContext, systemInstruction } = req.body; 
    
    // Fallback instruction 
    let finalSystemInstruction = systemInstruction || "You are a professional AI assistant. Respond in English by default. Only switch to Tanglish if explicitly requested.";

    if (fileContext) {
        // We ensure the file context is prepended to the system instruction
        finalSystemInstruction = `--- ANALYZED FILE CONTENT START ---\n${fileContext}\n---\n\nMaintain context from the file content above. Answer questions strictly based on this content. If the information is not present, state clearly that it cannot be found in the provided files. \n\n${finalSystemInstruction}`;
    }

    // Map client structure to API structure
    const apiContents = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
    }));

    const payload = {
      contents: apiContents,
      systemInstruction: { parts: [{ text: finalSystemInstruction }] }
    };

    const response = await axios.post(CHAT_API_URL, payload, { 
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000 // Set timeout to 60 seconds (60000 ms)
    });

    const text = response.data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a reply.';
    res.json({ ok: true, reply: text });
    
  } catch (err) {
    // Check for common timeout error codes
    let errorMessage = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT' ? 
                       'API request timed out (60 seconds exceeded). Please simplify your query or context.' : 
                       err.message;

    console.error('Chat API Error:', util.inspect(err.response?.data || errorMessage, { depth: 5 }));
    res.status(500).json({ error: 'Chat failed: ' + errorMessage });
  }
});

app.listen(3000, () => console.log('🚀 Server running at http://localhost:3000'));
