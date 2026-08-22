# BUBBLE NETWORK ARCHITECTURE DOCUMENTATION

## System Overview

The **BUBBLE Network** platform manages distributed B-Bot companion devices across a cloud mesh. It consists of four distinct operational layers:

1. **Layer 1 — Identity & Access:** Pairings between users, roles, and device identities.
2. **Layer 2 — Social Graph & Recommendation Engine:** Social graph connections, compatibility calculations, and companion profile syncing.
3. **Layer 3 — B-Bot Device Mesh:** Hardware telemetry, digital twin state machines, and command queues.
4. **Layer 4 — Bubble Cloud & Governance:** Central EventBus, firmware rollout engine, incident handling, and audit logging.

---

## Database Schema (SQLite)

```
+-------------------+        +--------------------+        +--------------------+
|       users       |        |  user_preferences  |        |     interests      |
+-------------------+        +--------------------+        +--------------------+
| id (PK)           | 1----1 | id (PK)            |        | id (PK)            |
| username (UQ)     |        | userId (FK)        |        | name (UQ)          |
| displayName       |        | interests (JSON)   |        | category           |
| email (UQ)        |        | favoriteGames      |        | createdAt          |
| passwordHash      |        | favoriteMusic      |        +--------------------+
| role              |        | profileVersion     |                  |
| primaryBbotId(FK) |        +--------------------+                  | 1:N
+-------------------+                                                v
          |                                                +--------------------+
          | 1:N                                            |   user_interests   |
          v                                                +--------------------+
+-------------------+                                      | userId (FK)        |
|    friendships    |                                      | interestId (FK)    |
+-------------------+                                      | weight             |
| id (PK)           |                                      +--------------------+
| userAId (FK)      |
| userBId (FK)      |        +--------------------+        +--------------------+
| status            |        |       bbots        |        |  device_commands   |
| compatibilityScore|        +--------------------+        +--------------------+
+-------------------+        | id (PK)            | 1----N | id (PK)            |
                             | serialNumber (UQ)  |        | deviceId (FK)      |
                             | modelNumber        |        | commandType        |
                             | ownerUserId (FK)   |        | payload (JSON)     |
                             | deviceState        |        | status             |
                             | safetyState        |        +--------------------+
                             | aiState            |
                             | faceExpression     |
                             +--------------------+
```

---

## Event Flow & WebSocket Synchronization

When a device state changes (e.g., battery drain, safety state transition, firmware update, or incident resolution):

```
[Simulation Engine / API Request]
              │
              ▼
    [DeviceService / DB] ──(Persist)──► SQLite Database
              │
              ▼
         [EventBus] ───────► Internal System Listeners
              │
              ▼
   [WebSocket Server] ────(Broadcast JSON)────► Connected Clients (Admin Dashboard / Mobile App)
```

---

## Ron Anomaly Simulation & Safeguard Recovery

1. **Trigger:** `POST /api/simulation/ron` marks the source unit (`RON-SIM-0001`) with `safetyState = 'DISABLED'` and `aiState = 'ANOMALOUS'`.
2. **Propagation:** Controlled transactions transition connected target B-Bot nodes to `ANOMALOUS` safety state.
3. **Incident Creation:** A `CRITICAL` severity incident is created and broadcast via WebSockets to the Incident Center.
4. **Recovery:** Administrative control (`POST /api/simulation/recover`) restores legal `NORMAL` safety safeguards across all affected devices.
