# AI Assistant Chat

A conversational AI chat interface built with Vue 3 that supports multiple LLM models, voice recording, and text-to-speech playback.

## Features

- **Multi-model chat** — Switch between Llama 3.2, Gemma, Qwen 2.5, and other models
- **Streaming responses** — Real-time SSE streaming of AI replies
- **Voice recording** — Record audio directly in the browser (speech-to-text)
- **Text-to-speech** — Configurable TTS engine (Default / Piper) with speed control
- **Conversation history** — Browse and resume past conversations
- **Markdown rendering** — AI responses are rendered as formatted Markdown
- **Prompt personas** — Choose from 6 system prompt presets (General, English teacher, Psychologist, French teacher, etc.)
- **Configurable token limits** — Fast (2048), Balanced (4096), or Slow (8192) response lengths
- **Docker support** — One-command deployment

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Vue 3 (Composition API, `<script setup>`) |
| Language | TypeScript |
| Bundler | Vite 7 |
| UI Library | Ant Design Vue 4 |
| State Management | Pinia 3 |
| Routing | Vue Router 4 |
| Markdown | markdown-it |
| Dates | dayjs |
| Testing | Vitest + vue-test-utils |
| Styles | SCSS |

## Prerequisites

- Node.js `^20.19.0 \|\| >=22.12.0`
- yarn (or npm)
- A backend API server (see Configuration)

## Getting Started

### Local Development

```bash
# Install dependencies
yarn

# Start dev server
yarn dev

# The app will be available at http://localhost:8000
```

### Docker

```bash
# Build and start containers
./build.sh

# Or manually:
docker-compose up --force-recreate --build -d
```

The app will be available at `http://localhost:3000` (Docker maps host `3000` → container `8000`).

## Configuration

Copy `.env.example` to `.env` and adjust the API URL if needed:

```env
VITE_API_BASE_URL=http://localhost:3003/api
```

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3003/api` | Backend API base URL |

## Scripts

| Command | Description |
|---|---|
| `yarn dev` | Start development server (port 8000) |
| `yarn build` | Production build |
| `yarn preview` | Preview production build |
| `yarn type-check` | Run Vue/TypeScript type checking |
| `yarn test:unit` | Run unit tests with Vitest |

## API Endpoints

The frontend expects a backend server at `VITE_API_BASE_URL` with the following endpoints:

| Method | Path | Description |
|---|---|---|
| GET | `/conversations` | List all conversations |
| GET | `/chat/{uuid}?limit=10` | Fetch conversation messages |
| GET | `/chat/last-user-message/{uuid}` | Fetch last user message |
| POST | `/chat/stream` | Stream text chat response (SSE) |
| POST | `/chat/audio/stream` | Stream audio chat response (SSE) |
| POST | `/chat/voice` | Generate TTS audio |
| GET | `/chat/voice-generate-{tts}?message=...&speed=...` | TTS audio URL |

## Project Structure

```
src/
├── App.vue                        # Root layout component
├── main.ts                        # App entry point
├── assets/
│   └── main.scss                  # Global styles
├── config/
│   └── env.ts                     # Environment variables
├── interfaces/
│   ├── chat.interface.ts          # Chat types (Prompt, Tokens, ChatMessage, etc.)
│   ├── conversation.interface.ts  # Conversation types
│   └── table.interface.ts         # Generic table column type
├── router/
│   └── index.ts                   # Route definitions (/ and /chat/:id?)
├── services/
│   ├── chat.service.ts            # Chat API calls
│   └── conversation.service.ts    # Conversation API calls
├── stores/
│   ├── chat.store.ts              # Active chat session state
│   └── conversation.store.ts      # Conversation history state
├── utils/
│   └── date-formater.ts           # Date formatting utility
└── views/
    ├── Chat.vue                   # Chat interface
    └── Home.vue                   # Conversation list
```

## Usage

1. Open the app — you'll see a list of past conversations
2. Click **New** to start a fresh chat
3. Select a **model**, **token limit**, **prompt persona**, **TTS engine**, and **speed** from the dropdowns
4. Type a message or click the microphone button to record audio
5. Press **Send** or **Enter** to submit
6. AI responses stream in real-time with optional TTS playback
