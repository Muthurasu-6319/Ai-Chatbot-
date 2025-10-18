Enterprise Code & Document Analyzer

Overview

The Enterprise Code & Document Analyzer is a powerful, AI-driven chat application designed for professional developers and analysts. It integrates the Gemini API to provide deep, context-aware analysis of uploaded codebases (including ZIP archives) and documents.

This application maintains full chat history and uses the document content as persistent context throughout the current session, enabling complex and iterative queries.

Key Features

Contextual Analysis: Upload a ZIP file or a single document (.js, .py, .html, .md, etc.). The AI uses the file content to answer follow-up questions until a new session is started.

Persistent Session History: All conversations are saved locally in your browser, allowing you to resume analysis sessions later.

Advanced UI & UX: Features a responsive, dark-themed, and professional interface with real-time typing indicators and custom modals for alerts.

Large Document Viewer: Use the "View Context" button to open a full-screen modal (Canvas) to inspect the exact content the AI is currently analyzing, especially useful for large or complex files.

Dynamic Language Control: The AI defaults to professional English but can instantly switch to Tanglish when explicitly requested in the chat.

Robust Backend: Node.js/Express backend configured with a 60-second timeout for stable analysis of large file payloads.

Technology Stack

Component

Technology

Description

Frontend

HTML5, JavaScript (Vanilla), Tailwind CSS

Single-file architecture for UI, responsiveness, and client-side logic.

Backend

Node.js, Express.js

Handles file uploads, manages API communication, and applies rate limiting logic.

AI/LLM

Google Gemini API (gemini-2.5-flash-preview)

Powers the analysis, conversation, and contextual memory.

Utilities

multer, adm-zip, axios

Middleware for file handling, ZIP extraction, and API requests.

Setup and Installation

1. Prerequisites

You must have Node.js and npm installed on your system.

2. API Key Configuration

The Gemini API key is currently hardcoded in server.js. For production use, it is highly recommended to use environment variables.

Open server.js.

Replace the placeholder key with your actual Gemini API Key:

const API_KEY = 'YOUR_ACTUAL_GEMINI_API_KEY_HERE'; 


3. Project Initialization

Place package.json, server.js, and index.html in the same directory.

Install the required Node.js packages:

npm install


4. Running the Application

Start the Express server using the script defined in package.json:

npm start


The application will be accessible at:

🚀 Server running at http://localhost:3000


Usage Guide

Start a Session: Click "+ Start New Session" to clear the previous context and conversation.

Upload a File: Click the file icon ($+$ in a box) next to the input field. Select a file (.zip, .js, .py, etc.).

Context Loading: The AI will provide a brief summary of the file. The entire file content is now loaded into the session's context.

Querying: Ask specific questions about the code, suggest improvements, or find vulnerabilities.

Example Query: "What are the dependencies used in the package.json file?"

Viewing Context (Canvas): Click the "View Context" button in the sidebar to open a full-screen viewer showing the complete document/code the AI is using for reference.

Language Switch: To engage in mixed Tamil and English, simply ask: "can you reply in tanglish?". The AI will switch its language for that response.

Contributing

If you find bugs or have suggestions for improvements (like adding syntax highlighting or streaming responses), please open an issue or submit a pull request.