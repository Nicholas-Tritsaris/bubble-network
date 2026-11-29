# BUBBLE NETWORK — FULL-STACK B-BOT CLOUD PLATFORM

BUBBLE NETWORK is a fictional technology platform inspired by the Bubble ecosystem and B-Bots from *Ron's Gone Wrong*. It provides an internal enterprise cloud platform for managing millions of distributed companion robots, real-time telemetry, social matching, staged firmware rollouts, and simulated safety safeguard anomaly propagation.

> **Note:** This project is a technical reconstruction inspired by the fictional Bubble ecosystem. All software propagation, safety safeguard failures, and "Ron Anomaly" simulations operate strictly inside this application's isolated digital twin environment.

---

## Architecture Overview

```
                     ┌───────────────────────┐
                     │     BUBBLE CLIENT     │
                     │   Web Administration   │
                     └───────────┬───────────┘
                                 │
                                 │ HTTPS / WebSocket
                                 ▼
                     ┌───────────────────────┐
                     │      API GATEWAY      │
                     └───────────┬───────────┘
                                 │
          ┌──────────────────────┼──────────────────────┐
          │                      │                      │
          ▼                      ▼                      ▼
  ┌───────────────┐      ┌───────────────┐      ┌───────────────┐
  │ User Service  │      │ Device Service│      │ Social Service│
  └───────────────┘      └───────────────┘      └───────────────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 ▼
                        ┌──────────────────┐
                        │  BUBBLE CLOUD    │
                        └────────┬─────────┘
                                 │
             ┌───────────────────┼──────────────────┐
             │                   │                  │
             ▼                   ▼                  ▼
      ┌─────────────┐     ┌─────────────┐    ┌─────────────┐
      │ SQLite DB   │     │ Event Bus   │    │ WebSockets  │
      └─────────────┘     └─────────────┘    └─────────────┘
                                 │
                                 ▼
                       ┌────────────────────┐
                       │  B-BOT SIMULATOR   │
                       └─────────┬──────────┘
                                 │
             ┌───────────────────┼────────────────────┐
             │                   │                    │
             ▼                   ▼                    ▼
         B-BOT 001           B-BOT 002            RON-SIM-0001
```

### Technology Stack
* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React
* **Backend:** Node.js, Express, TypeScript, `ws` (WebSocket Gateway)
* **Database:** SQLite via `better-sqlite3` with WAL mode & foreign keys
* **Authentication:** JWT (JSON Web Tokens) with role-based access control (`USER`, `SUPPORT`, `OPERATOR`, `ADMIN`, `SUPER_ADMIN`)
* **Testing:** Vitest & Playwright

---

## Core Features

1. **B-Bot Digital Twin & Avatar System:**
   * Dynamic `<BbotAvatar />` component rendering digital face expressions (`happy`, `sad`, `confused`, `thinking`, `excited`, `warning`, `error`, `sleeping`).
   * State machine enforcing valid status transitions (`ACTIVE`, `IDLE`, `OFFLINE`, `UPDATING`, `ERROR`, `LOCKED`, `MAINTENANCE`).

2. **Algorithmic Friendship Matching Engine:**
   * `FriendshipRecommendationService` scores compatibility (0–100%) based on shared interests, games, music, and mutual social graph proximity with natural language explanations.

3. **Simulation Engine & Ron Anomaly Propagation:**
   * Server-side simulation loop generating realistic telemetry heartbeats, battery drain, and connection events.
   * Controlled simulation for the "Ron Anomaly" (`POST /api/simulation/ron`) demonstrating safeguard propagation across mesh nodes, incident logging, and administrative recovery controls.

4. **Firmware Release & Staged Rollout:**
   * Stage OS releases, configure supported B-Bot models, deploy phased percentage rollouts (e.g. 1% → 10% → 50% → 100%), and trigger rollbacks.

5. **Admin Command Center & User Companion App:**
   * Admin console for network health overview, topology graph, device commands queue, incident response, and audit logs.
   * User companion interface (`/my-bot`) for managing companion personalization and interest cloud syncing.

---

## Local Development & Setup

### Prerequisites
* **Node.js**: `v20.x` or higher
* **npm**: `v10.x` or higher

### Quick Start

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Database Migration & Seeding:**
   ```bash
   npm run db:seed
   ```
   This creates 100 users, 250 interests, 100 B-Bots (including `RON-SIM-0001`), 150 friendships, 10 firmware versions, and sample incidents.

3. **Start Development Server:**
   ```bash
   npm run dev
   ```
   * Web Console: `http://localhost:3000`
   * Backend API: `http://localhost:3001/api`
   * WebSocket Gateway: `ws://localhost:3001/ws`

4. **Demo Account Credentials:**
   * **Admin:** `admin@bubble.local` / `Bubble2026!`
   * **Operator:** `operator@bubble.local` / `Bubble2026!`
   * **Support:** `support@bubble.local` / `Bubble2026!`
   * **Barney (Ron Owner):** `demo@bubble.local` / `Bubble2026!`

---

## CLI Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs backend server and frontend Vite app concurrently |
| `npm run build` | Compiles TypeScript, builds Vite client dist, and server bundles |
| `npm run start` | Starts production server serving built static assets |
| `npm run test` | Runs Vitest unit test suite |
| `npm run db:seed` | Populates SQLite database with full deterministic dataset |
| `npm run db:reset` | Wipes database and runs seed script |
