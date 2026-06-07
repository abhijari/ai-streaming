# AI Streaming Chat — Monorepo Boilerplate

Production-ready boilerplate for an AI streaming chat app: **Next.js 15** frontend, **Express** API, **PostgreSQL** + **Prisma**, and **Server-Sent Events (SSE)** with mocked token streaming (no OpenAI, auth, LangChain, agents, or RAG).

## Folder structure

```
ai-streaming/
├── package.json              # npm workspaces root
├── docker-compose.yml
├── .env.example
├── README.md
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── next.config.ts
│   ├── src/
│   │   ├── app/              # App Router pages & layout
│   │   ├── components/       # Chat UI, markdown, sidebar
│   │   ├── hooks/            # useChat, useAutoScroll
│   │   ├── lib/              # API client, SSE parser
│   │   └── types/
│   └── public/
└── backend/
    ├── Dockerfile
    ├── package.json
    ├── prisma/
    │   ├── schema.prisma
    │   ├── seed.ts
    │   └── migrations/
    └── src/
        ├── app.ts            # Express app factory
        ├── index.ts          # Server bootstrap
        ├── config/           # Env validation (Zod)
        ├── lib/              # Prisma, logger, SSE helpers
        ├── middleware/       # Validation, errors
        ├── routes/v1/        # Versioned API
        ├── schemas/          # Zod request schemas
        └── services/         # Chat + mock stream
```

## Database schema

| Model | Fields |
|-------|--------|
| **User** | `id`, `createdAt` |
| **Conversation** | `id`, `title`, `userId`, `createdAt` |
| **Message** | `id`, `conversationId`, `role` (user \| assistant \| system), `content`, `createdAt` |

Without authentication, a single demo user (`DEFAULT_USER_ID`, default `demo-user`) owns all conversations.

## API (v1)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health + DB connectivity |
| GET | `/api/v1/conversations` | List conversations |
| POST | `/api/v1/conversations` | Create conversation `{ title? }` |
| GET | `/api/v1/conversations/:id/messages` | Message history |
| POST | `/api/v1/chat` | SSE stream `{ conversationId, message }` |

### SSE events (`POST /api/v1/chat`)

| Event | Payload |
|-------|---------|
| `start` | `{ conversationId }` |
| `token` | `{ content }` — cumulative mocked text |
| `done` | `{ messageId, content }` |
| `error` | `{ message }` |

## Environment variables

Copy root env file:

```bash
cp .env.example .env
cp backend/.env.example backend/.env   # optional; root .env is loaded too
cp frontend/.env.example frontend/.env.local
```

| Variable | Where | Purpose |
|----------|-------|---------|
| `DATABASE_URL` | backend | PostgreSQL connection string |
| `PORT` | backend | API port (default `4000`) |
| `CORS_ORIGIN` | backend | Allowed frontend origin |
| `LOG_LEVEL` | backend | Pino log level |
| `DEFAULT_USER_ID` | backend | Demo user id (no auth) |
| `NEXT_PUBLIC_API_URL` | frontend | Backend base URL |

## Commands — run locally

### 1. Install dependencies

```bash
npm install
```

### 2. Start PostgreSQL

```bash
npm run docker:up
# or: docker compose up -d postgres
```

### 3. Database setup

```bash
cp .env.example .env
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 4. Run dev (API + UI)

```bash
npm run dev
```

- Frontend: http://localhost:3000  
- Backend: http://localhost:4000  
- Health: http://localhost:4000/health  

### Other scripts

```bash
npm run dev:backend
npm run dev:frontend
npm run build
npm run docker:down
```

### Full stack via Docker

```bash
cp .env.example .env
docker compose up --build
```

## Architecture decisions

1. **Monorepo with npm workspaces** — Shared tooling at the root; `frontend` and `backend` deploy and version independently while staying in one repo.

2. **Separate Express API** — Keeps long-lived SSE connections and future AI/provider logic off the Next.js server. Next stays optimized for UI and static/SSR.

3. **API versioning (`/api/v1`)** — Room to evolve contracts without breaking clients.

4. **SSE over POST + `fetch` ReadableStream** — Chat must send a body (`conversationId`, `message`). Native `EventSource` is GET-only; `fetch` + manual SSE framing matches production chat APIs.

5. **Cumulative mock tokens** — Each `token` event carries the full prefix (`"Hello"`, `"Hello there"`, …), matching common LLM streaming APIs and simplifying UI updates (replace assistant bubble content).

6. **Zod validation + centralized errors** — Typed env and request bodies; consistent JSON errors for REST; SSE `error` events when the stream already started.

7. **Prisma + migrations** — Schema as code; Docker backend runs `prisma migrate deploy` on start.

8. **No auth by design** — `DEFAULT_USER_ID` scopes data for local/demo use; swap for real auth later without changing the streaming shape.

9. **Frontend hooks** — `useChat` owns conversation/message state and streaming lifecycle; `useAutoScroll` keeps the latest tokens visible.

10. **Markdown + syntax highlighting** — `react-markdown` + `rehype-highlight` for assistant messages when you plug in real model output.

## Next steps (not in scope)

- Replace `mockTokenStream` with OpenAI/other provider in `chat.service.ts`
- Add authentication and per-user `userId`
- Rate limiting and request IDs on the API
- Redis pub/sub if you scale SSE across multiple API instances
