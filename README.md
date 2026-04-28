# AI Friend Finder

AI Friend Finder is an experimental social product prototype where AI learns a user's communication style first, then helps screen and warm up new connections before real people start chatting.

The current in-app brand copy is mainly Chinese and uses the name `虾聊 / FriendShrimp`, but the repo-level name stays `AI Friend Finder` for clarity.

## What It Does

Instead of showing users a giant people list, the product follows this path:

1. A user registers and verifies their email.
2. The user chats with their own AI companion.
3. The system builds a profile from real conversation signals such as interests, rhythm, communication style, and social preference.
4. When the user is ready, AI agents start exploring candidate matches first.
5. Agent-to-agent conversations evaluate compatibility, momentum, and whether the connection is worth escalating.
6. Only when both users agree does the app unlock human-to-human chat.

## Current Features

- Email verification registration and password reset
- JWT-based auth
- AI chat with profile learning
- Learning progress and readiness scoring
- AI-generated profile summaries and avatar recommendations
- Agent-driven match discovery and warm-up conversations with per-round transcript storage
- Invite / accept / reject connection flow
- Human chat after both sides accept
- Self-service password change in settings
- Admin dashboard for usage, prompts, model presets, audit data, and global matching controls
- Admin user detail view with match list, AI-to-AI rounds, user-to-AI chat, and human chat logs
- Chinese-first product copy with basic i18n structure

## Tech Stack

### Frontend

- React 18
- Vite
- React Router
- Redux Toolkit
- MUI

### Backend

- Node.js
- Express
- better-sqlite3
- JWT
- Nodemailer

### Data

- SQLite

## Project Structure

```text
.
├── src/                  # React app
│   ├── pages/            # Auth, dashboard, chat, matches, connections, settings, admin
│   ├── store/            # Redux slices
│   ├── services/         # Frontend API layer
│   ├── i18n/             # Translation and language context
│   └── theme/            # Theme system
├── server/               # Express API and SQLite bootstrap
│   ├── routes/           # auth / ai-agent / matches / admin
│   ├── services/         # AI, email, avatars, token estimation, profile autofill
│   └── db.js             # Schema bootstrap and database helpers
├── deploy/               # Deployment helper scripts
├── index.html            # Vite entry HTML
├── package.json
└── AIREADME.md           # Internal handoff notes for AI coding agents
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Create local environment config

```bash
cp .env.example .env
```

Fill in the required values:

- `JWT_SECRET`: required for login sessions
- `ARK_BASE_URL`, `ARK_API_KEY`, `ARK_MODEL`: required for AI features
- `SMTP_*`, `MAIL_FROM`: required for email verification and password reset

### 3. Start development

```bash
npm run dev
```

This starts:

- the Express API server on `http://localhost:3002` by default
- the Vite frontend dev server

The frontend proxies `/api/*` requests to the local backend through `vite.config.js`.

## Available Scripts

- `npm run dev`: start frontend and backend together
- `npm run dev:server`: start backend only
- `npm run dev:client`: start frontend only
- `npm run reset:demo-data`: reseed the local demo database
- `npm run test:matching`: run the matching-system smoke script
- `npm run build`: build the frontend
- `npm run preview`: preview the production frontend build

## Important Notes

- The live application database is `friendshrimp.db` in the project root.
- The app bootstraps and extends schema automatically in `server/db.js`.
- The backend dev server does not hot reload. If you change files under `server/`, restart `npm run dev:server` or `npm run dev`.
- The matching system is a backend scheduler controlled globally from the admin page, not a per-user front-end switch.
- Server startup now runs one bootstrap matching pass so local demo data is not left in a cold-start state.
- Admin accounts are excluded from normal matching flow even though they can inspect the system from the dashboard.
- Normal users do not see backend-only telemetry such as shrimp-jump seconds; those controls and diagnostics stay in admin.
- This repository currently mixes product naming such as `AI Friend Finder`, `FriendShrimp`, and `虾聊`. If you plan to open source it publicly, align naming before publishing screenshots or docs.
- The UI copy is mostly Chinese right now. That is expected.

## Admin And Matching Notes

- `src/pages/Admin/Admin.jsx` is the operational control surface for the global matching system.
- The admin page can pause/resume the global system, manually run a full matching cycle, refresh live data, and clear all matches while paused.
- User detail now combines four kinds of context: profile summary, user-to-shrimp chat, AI-to-AI match rounds, and human direct messages.
- AI round transcripts are stored in `agent_match_turns`; older rows may still reflect older prompt behavior, while new rounds follow the current prompt/fallback rules.

## Recommended Open Source Cleanup

Before publishing the repository, make sure you do not commit:

- `.env`
- `friendshrimp.db` and other local SQLite data files
- `.vercel/`
- `dist/`
- `node_modules/`

This repository already ignores those local/generated files through `.gitignore`.

## Where To Read First

If you are trying to understand the product quickly, start here:

1. `server/routes/agent.js`
2. `server/routes/match.js`
3. `server/services/matchingSystem.js`
4. `server/services/ai.js`
5. `src/pages/Chat/Chat.jsx`
6. `src/pages/Matches/Matches.jsx`
7. `src/pages/Connections/Connections.jsx`
8. `src/pages/Admin/Admin.jsx`

## AI Handoff Notes

The repo also includes `AIREADME.md`, which is an internal handoff-oriented guide written for future AI coding sessions. Human contributors usually do not need it first, but it is helpful for preserving project context across coding threads.
