# DataStride Secure Document Workspace

React + TypeScript frontend for the Express document API.

## Run locally

1. Start the backend and MongoDB. See `../backend/README.md`.
2. In this folder, run `npm install` and `npm run dev`.
3. Open `http://localhost:5173` and sign in with one of the demo accounts in the backend README.

Vite proxies `/api` requests to `http://localhost:3000`. Set `VITE_API_URL` in `.env` if the API is hosted elsewhere.

Authentication uses the backend's HTTP-only cookie. The frontend never stores or reads the JWT; API requests include cookies automatically.
