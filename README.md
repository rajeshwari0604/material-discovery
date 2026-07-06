# 🧪 OpenMatDiscoverer — AI-Powered Material Discovery Platform

> An intelligent chat platform for automated material discovery, powered by local LLMs via Ollama. Ask questions about molecules, polymers, and material properties — all scoped strictly to materials science.

---

## 📸 Overview

OpenMatDiscoverer is a full-stack web application that provides a conversational AI interface tailored exclusively for **materials science**. Users can sign up, log in, and engage in multi-session conversations with an AI assistant that specializes in discovering and designing new materials, molecules, and polymers.

---

## 🗂️ Project Structure

```
material-discovery/
├── material-discovery-frontend/
│   └── frontend/          # React + TypeScript + Vite frontend
├── material-discovery-backend/
│   └── backend/           # Node.js + Express + MongoDB backend
└── README.md
```

---

## 🚀 Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 18 | UI framework |
| TypeScript | Type safety |
| Vite | Build tool & dev server |
| Tailwind CSS | Styling |
| React Router DOM | Client-side routing |
| Axios | HTTP requests |
| Bootstrap / React-Bootstrap | Component library |

### Backend
| Technology | Purpose |
|---|---|
| Node.js + Express | REST API server |
| MongoDB + Mongoose | Database & ODM |
| Ollama (`qwen2.5:1.5b`) | Local LLM inference |
| JWT | Authentication tokens |
| bcryptjs | Password hashing |
| Zod | Input validation |
| dotenv | Environment configuration |

---

## ✨ Features

- 🔐 **User Authentication** — Signup, signin, and password change with JWT-based auth
- 💬 **Multi-Session Chat** — Create and switch between up to 10 conversation sessions per user
- 🤖 **AI Materials Assistant** — Powered by a local Ollama LLM scoped to materials science queries
- 🛡️ **Topic Guardrails** — Automatically refuses off-topic requests (jokes, history, weather, etc.)
- 🗄️ **Persistent History** — All Q&A sessions are stored in MongoDB per user
- ⚡ **Configurable LLM** — Model, temperature, context window all tunable via `.env`

---

## 🛠️ Prerequisites

Before running this project, make sure you have the following installed:

- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/try/download/community) (running locally on port `27017`)
- [Ollama](https://ollama.com/) with a supported model pulled:
  ```bash
  ollama pull qwen2.5:1.5b
  ```

---

## ⚙️ Setup & Installation

### 1. Clone the Repository

```bash
git clone https://github.com/rajeshwari0604/material-discovery.git
cd material-discovery
```

---

### 2. Backend Setup

```bash
cd material-discovery-backend/backend
npm install
```

Create a `.env` file in `material-discovery-backend/backend/`:

```env
JWT_SECRET=your_jwt_secret_here
HASH_SECRET=10
OLLAMA_MODEL=qwen2.5:1.5b
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_KEEP_ALIVE=5m
OLLAMA_NUM_PREDICT=256
OLLAMA_TEMPERATURE=0.2
OLLAMA_TOP_P=0.85
OLLAMA_TOP_K=40
OLLAMA_NUM_CTX=1024
```

Start the backend server:

```bash
npm run dev
```

The backend runs on **http://localhost:8081**

---

### 3. Frontend Setup

```bash
cd material-discovery-frontend/frontend
npm install
npm start
```

The frontend runs on **http://localhost:5173** (Vite default)

---

## 📡 API Reference

### Auth Routes — `/api/auth`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/signup` | Register a new user | ❌ |
| `POST` | `/signin` | Login and receive JWT | ❌ |
| `POST` | `/changepass` | Update password | ❌ |
| `POST` | `/isauthorized` | Check token validity | ✅ |

### Query Routes — `/api/query`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/llmquery` | Send a materials science query to the LLM | ✅ |
| `POST` | `/createNewSession` | Create a new chat session | ✅ |
| `POST` | `/getSessionDetails` | Fetch messages for a session | ✅ |
| `POST` | `/getAllSessions` | Fetch all session metadata | ✅ |

---

## 🗃️ Database Schema

### User
```
email         String (unique)
name          String
password      String (hashed)
sessionData   Map<sessionId, Question[]>  (max 10 sessions)
sessionQuestions  [{ sessionId, question }]
createdAt     Date
updatedAt     Date
```

### Question
```
question    String
answer      String
userId      ObjectId → User
sessionId   String
createTime  Date
```

---

## 🤖 LLM Configuration

The AI assistant uses [Ollama](https://ollama.com/) for local inference. You can configure the model behavior via environment variables:

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_MODEL` | `qwen2.5:1.5b` | Model name to use |
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Ollama server URL |
| `OLLAMA_KEEP_ALIVE` | `5m` | How long to keep model in memory |
| `OLLAMA_NUM_PREDICT` | `256` | Max tokens per response |
| `OLLAMA_TEMPERATURE` | `0.2` | Response randomness (0=deterministic) |
| `OLLAMA_TOP_P` | `0.85` | Nucleus sampling threshold |
| `OLLAMA_TOP_K` | `40` | Top-K sampling |
| `OLLAMA_NUM_CTX` | `1024` | Context window size |

The system prompt restricts the AI to **materials science only**. Off-topic queries are automatically refused.

---

## 📁 Key Files

```
backend/
├── index.js                    # Express app entry point (port 8081)
├── db/schema.js               # Mongoose models (User, Question)
├── routes/AuthRouter.js       # Authentication endpoints
├── routes/QueryRouter.js      # LLM query & session management
└── middlewares/authMiddleware.js  # JWT verification middleware

frontend/
├── index.html                 # App shell
├── src/                       # React source files
├── assets/                    # Static assets (icons, SVGs)
├── vite.config.mts            # Vite configuration
└── tailwind.config.js         # Tailwind CSS config
```

---

## 🔒 Security Notes

- **Never commit your `.env` file** — it contains `JWT_SECRET` and other sensitive values
- Passwords are hashed using `bcryptjs` with a configurable salt rounds value (`HASH_SECRET`)
- JWT tokens are required for all protected routes
- The `.gitignore` already excludes `node_modules/`, `.env`, and build artifacts

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the ISC License.

---

*Built with ❤️ for the materials science community*
