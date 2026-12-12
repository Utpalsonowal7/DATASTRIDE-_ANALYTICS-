# Document API

TypeScript, Express 5 (ES modules), MongoDB, Zod request validation, JWT authentication, and local Multer uploads.

Architecture decisions, request-flow diagram, AWS plan, and current limitations are documented in [ARCHITECTURE.md](./ARCHITECTURE.md).

## Setup

1. Install Node.js 20+ and Docker Compose.
2. Copy `.env.example` to `.env` and set a unique `JWT_SECRET`.
3. Start MongoDB: `docker compose up -d mongodb`.
4. Install dependencies: `npm install`.
5. Seed the demo accounts: `npm run seed`.
6. Start in development: `npm run dev` (runs TypeScript with `tsx`).

For a production build, run `npm run build` and then `npm start`.

The API listens on `http://localhost:8000` by default. Uploaded files are stored in `uploads/` (ignored by Git).

## Routes

- `GET /api/health`
- `GET /api/users/directory` — authenticated user directory for sharing documents
- `POST /api/auth/register` — JSON `{ "name", "username", "email", "password" }` validated with Zod
- `POST /api/auth/login` — JSON `{ "email", "password" }` validated with Zod
- `GET /api/auth/me` — returns the current cookie-authenticated user
- `POST /api/auth/logout` — clears the HTTP-only auth cookie
- `GET /api/documents` — authenticated; supports `?search=` and `?type=pdf|csv|txt`
- `POST /api/documents` — Admin or Editor; multipart field `file` (PDF, CSV, or TXT, up to 5 MB)
- `GET /api/documents/:id` and `GET /api/documents/:id/download` — only visible to Admins, owners, or users with a share grant
- `PUT /api/documents/:id/share` — owner or Admin; JSON `{ "userId", "permission": "view" | "edit" }`
- `DELETE /api/documents/:id/share/:userId` — owner or Admin

Login sets an HTTP-only `jwtToken` cookie; the JWT is not returned in the JSON response. The browser sends it automatically for API requests, and the server reads it through `cookie-parser`. Local development uses `SameSite=Lax` and an insecure cookie on localhost; production sets `Secure`. Set `CLIENT_ORIGIN` to the frontend origin. Registration creates a Viewer account, and the request schema rejects unknown fields so a caller cannot select a more privileged role. User roles are `Admin`, `Editor`, and `Viewer`. Roles are fetched from MongoDB on every authenticated request, so a role change applies on the next request. Editors can upload and share their own documents with view access only. Viewers cannot upload or edit, even if an edit grant exists. Inaccessible document IDs return 404 so they cannot be probed through direct requests.

### Demo accounts

Run `npm run seed` after MongoDB is running. The script only seeds users, can be rerun safely, and resets these accounts to the listed credentials and roles each time:

| User | Email | Password | Role |
| --- | --- | --- | --- |
| Alice | `alice@example.com` | `AliceDemo!2026` | Admin |
| Bob | `bob@example.com` | `BobDemo!2026` | Editor |
| Charlie | `charlie@example.com` | `CharlieDemo!2026` | Editor |
| David | `david@example.com` | `DavidDemo!2026` | Viewer |

## Models

Mongoose supplies each model with an `_id` ObjectId primary key and `id` virtual. Both models use `timestamps: true`, which maintains `createdAt` and `updatedAt`. Runtime input schemas are defined with Zod under `src/validations`.

- User: name, username, email, password hash, role, createdAt, updatedAt.
- Document: filename, private storage path, uploadedBy (owner User ObjectId), file type, MIME type, size, direct user grants, createdAt, updatedAt.

## Assumptions and current scope

- Direct user sharing is implemented; group sharing, trash/restore, temporary links, and version history are not implemented yet.
- Seed credentials are for local assessment use only. The seed script refuses to run with `NODE_ENV=production`.
- Upload type validation checks both the filename extension and the client supplied MIME type. It does not inspect file contents, so MIME spoofing remains a limitation.
- Download is an authenticated attachment download; authorized users may save a copy.
