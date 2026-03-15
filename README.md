# PaperTrail: AI Dispute Resolver

## Overview

PaperTrail is an AI-powered application designed to help everyday consumers fight unfair bills, tickets, and notices instantly. By uploading a document or taking a photo, our system leverages Google's Gemini 2.5 Flash model to analyze the situation and automatically generate a professional, concise, plain-English legal dispute letter.

## Features

- **Cross-Platform Support**: Built with Expo Router, running seamlessly on iOS, Android, and Web.
- **Smart Document Upload**: Supports drag-and-drop for web users and standard file picking for mobile.
- **Camera Integration**: Built-in camera support to snap photos of physical documents directly within the app.
- **AI Strategy & Drafting**: Generates a 1-sentence strategy summary and a professional 3-paragraph dispute letter.
- **Privacy-First**: AI is strictly prompted to use placeholders (e.g., `[Your Name]`) to prevent hallucination of sensitive personal details.
- **Interactive Chat Refinement**: A built-in chat UI allows users to converse with the AI to tweak the draft (e.g., "Make it sound more formal", "Add my vacation dates").
- **Dynamic 2026 Web UI**: Premium design aesthetics including an interactive Antigravity Cursor Glow on the web version.

## Tech Stack

### Frontend

- **Framework**: React Native with Expo Router (v3)
- **Styling**: Vanilla React Native StyleSheet + Custom Theme Colors
- **Animations**: `react-native-reanimated` for smooth physics-based micro-interactions
- **Icons**: `lucide-react-native`
- **Platform**: Web, iOS, Android

### Backend

- **Framework**: FastAPI (Python)
- **AI Model**: Google GenAI SDK (`gemini-2.5-flash`)
- **Server**: Uvicorn

## Installation & Setup

### Prerequisites

- Node.js & npm/yarn
- Python 3.x
- Expo CLI
- Google Gemini API Key

### Backend Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: .\venv\Scripts\Activate.ps1
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure Environment Variables:
   Create a `.env` file in the `backend` folder and add your Gemini API Key:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   ```
5. Start the server:
   ```bash
   uvicorn main:app --reload
   ```

### Frontend Setup

1. Navigate to the project root:
   ```bash
   cd project
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Expo development server:
   ```bash
   npx expo start
   ```

   - Press `w` to open in web browser.
   - Use Expo Go on your physical device for mobile testing.

## Project Structure

- `/app`: Expo Router file-based routing components (`index.tsx`, `camera.tsx`, `editor.tsx`, `_layout.tsx`).
- `/src/components`: Reusable UI components (e.g., `CursorGlow`, `UploadOptions`).
- `/src/store`: State management Singletons (e.g., `documentStore.ts`).
- `/src/theme`: Color palettes and design tokens.
- `/src/utils`: Helper functions and API logic (`api.ts`).
- `/backend`: Python FastAPI application and AI prompting logic.

## Future Road Map

- Implementing "Send Certified Mail" physical mailing integration.
- Advanced user authentication and saved history.
