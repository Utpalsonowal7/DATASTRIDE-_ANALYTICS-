# Architecture

This is an implementation-time design record. It separates what currently works from planned assessment features that are not yet built.

## 1. Components and request flow

The React + TypeScript client sends requests to Express 5. Vite proxies `/api` to Express in development. Express parses cookies and JSON, authenticates the user, applies role and document checks, validates input with Zod, and uses Mongoose for MongoDB access. Multer writes uploads to local disk. The API returns metadata or streams an authorized download.

```mermaid
flowchart LR
    B[Browser<br/>React + TypeScript] -->|HTTP-only cookie| E[Express 5 API]
    E --> C[Cookie parsing and authentication]
    C --> V[Zod validation]
    V --> A[Role and document access checks]
    A -->|metadata and grants| M[(MongoDB / Mongoose)]
    A -->|upload bytes| F[Local uploads/]
    F -->|authorized download| B
    A -->|JSON response| B
```

Login sets an HTTP-only `jwtToken` cookie; JavaScript never receives the JWT. On reload, the client calls `/api/auth/me`. For every protected request, the API verifies the cookie and reloads the user from MongoDB. Files are not exposed as a public static directory: the API checks access before streaming them.

## 2. Data model and discovery

MongoDB currently stores two collections:

- **User**: `_id`, name, username, email, password, role (`Admin`, `Editor`, `Viewer`), and timestamps. Password selection is disabled by default. The comparison method uses bcrypt, but the current schema lacks the save hook that hashes passwords; seeded login is therefore blocked until this is fixed.
- **Document**: `_id`, filename, local relative path, owner (`uploadedBy`), file type, MIME type, byte size, direct user grants (`view` or `edit`), and timestamps. Bytes live on disk; MongoDB stores metadata and the file pointer.

Admins list all documents. Other users list documents they own or that have a grant for their ID. Search and type filters are combined with this access condition. Direct ID requests use the access middleware too and return 404 when inaccessible. Indexes cover owner, `sharedWith.user`, and filename. For growth, add pagination and compound owner/date and grant/date indexes; replace case-insensitive substring regex search with prefix or indexed search. Move grants into a separate collection if grant arrays grow large. Groups, versions, trash, and link records are future models.

## 3. Authorization

`auth.middleware.ts` verifies the cookie and loads the current user. The JWT's role claim is not trusted for authorization, so a database role change applies on the next API request. `authorizeRoles` restricts uploads to Admins and Editors. `requireDocumentAccess` checks each document against the current role, ownership, and direct grants. Admins can access all documents; Editors can upload and manage their own; Viewers cannot upload or share, and an edit grant cannot elevate a Viewer.

Document routes apply authentication at router level and action-specific middleware to protected routes. Express cannot prevent a future route from omitting a check, so this convention needs review and automated tests covering every role/action, guessed IDs, and revoked grants. A shared policy helper should remain the required path for any new resource route.

## 4. Temporary links

Temporary links are **not implemented**. The design is a `ShareLink` record with a hash of a cryptographically random token, document ID, creator, expiry, and revocation time. On every request the API would check expiry/revocation and allow only that document's view/download. Ending a link sets `revokedAt`; it does not rely on a long-lived presigned URL. A recipient can still save or copy delivered bytes; view-only cannot prevent that. Leaked links remain usable until expiry or revocation, so tokens must be unguessable, short-lived, omitted from logs/referrers, and revocable.

## 5. Trash and versions

Trash, restore, permanent deletion, and version history are **not implemented**. Planned soft delete fields are `deletedAt`, `deletedBy`, and `purgeAt`; the bytes, grants, and version history remain so restore can reinstate them unchanged. Viewers and editors would see only a tombstone; owners and Admins could read trashed content or restore it. A scheduled idempotent worker would purge items after seven days, including every stored version and link.

Each version should have its own storage key, uploader, size, type, and timestamp; all versions reuse the parent document's access check. MongoDB and file storage cannot share a transaction, so permanent deletion should record intent first and let a retryable worker remove bytes and metadata.

## 6. Role and group changes

Roles are reloaded on every authenticated request, so existing cookies do not preserve old privileges. The admin role-change API/UI is not implemented. Groups are also absent. The planned group grant is combined with direct grants at request time, with the most generous permission capped by the user's role. Membership removal must be checked immediately or invalidate any cache synchronously.

## 7. Partial failures and concurrency

Multer writes a first upload before metadata is saved. The controller removes the file if the MongoDB write fails, but a process crash can leave an orphan; a reconciliation job should compare disk objects with records. Version uploads should use unique temporary keys, then persist a version and atomically mark it current. Concurrent uploads need atomic sequence allocation or optimistic concurrency, and must retain both completed versions. Delete jobs should record intent and retry storage cleanup. These paths need failure-injection tests.

## 8. AWS deployment

Run the API in ECS Fargate behind an Application Load Balancer and MongoDB Atlas hosted in AWS. Put bytes in a private S3 bucket with public access blocked and encryption enabled. Authorize every download before streaming from S3; short-lived presigned URLs trade immediate revocation for scale. Keep secrets in Secrets Manager, use task IAM roles with least privilege, TLS, backups, and CloudWatch logs/metrics. CI should build and scan immutable images, deploy through staged service updates, and run controlled index/schema migrations. Never put secrets in source, images, or frontend bundles.

## 9. Multiple API copies

Cookie JWTs are stateless, so sticky sessions are unnecessary. Copies must share compatible JWT keys and cookie settings, and MongoDB already shares metadata. Local `uploads/` breaks because another copy may not have the file; S3 fixes that. Concurrent version numbering needs database coordination. Future caches, rate limits, queues, and scheduled workers must use shared services such as Redis or a managed queue. Key rotation must allow old tokens to expire or verify against a short key ring.

## 10. Scope and next work

Implemented: cookie login/logout/current-user, bcrypt password hashing on save, roles, local PDF/CSV/TXT uploads up to 5 MB, authenticated download, filtered visible-document listing, direct sharing/revocation, and the React workspace. Not implemented: role-management UI, authorization test suite, groups, trash, versions, temporary links, audit log, content inspection, and malware scanning. Existing users seeded before the hash hook was added must be reseeded because their stored passwords are plain text. Next: verify seeded login and add authorization tests before expanding data-changing features. This is an assessment prototype, not production-ready storage.

## Threat-model note

- Guessed document IDs: checked per request; inaccessible documents return 404.
- Viewer privilege escalation: role checks block upload/share and override edit grants.
- MIME/extension spoofing: both headers are checked; file contents are not inspected.
- Stolen cookie: HTTP-only, SameSite=Lax, Secure in production; no early token revocation store yet.
- Upload crash: ordinary DB failures clean up files; crash orphan reconciliation is still needed.
- Group, trash, version, and temporary-link attacks remain unhandled until those features exist.
