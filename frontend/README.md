# DataStride Secure Document Workspace

React + TypeScript frontend for the Express document API.

## Run locally

1. Start the API and MongoDB from the repository root. See `../README.md`.
2. In this folder, run `npm install` and `npm run dev`.
3. Open `http://localhost:5173` and sign in with one of the demo accounts in the root README.

Vite proxies `/api` requests to `http://localhost:8000`.

Authentication uses the backend's HTTP-only cookie. The frontend never stores or reads the JWT; API requests include cookies automatically.
