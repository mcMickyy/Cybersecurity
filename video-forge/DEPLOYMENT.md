# VideoForge AI — deployment notes

## API backend on Render

A Node server is in `backend/server.js`. Deploy as a Render Web Service:
- Repository: `https://github.com/mcMickyy/Cybersecurity`
- Branch: `main`
- Root directory: `video-forge/backend`
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/healthz`

Add secret in Render → Environment:
- `AITUNNEL_API_KEY` = newly rotated AITUNNEL key (do not use the exposed key from the chat)
- `ALLOWED_ORIGIN` = public frontend origin (optional; leave unset to allow all origins)

The frontend's “Подключение генератора” field accepts the backend base URL.

## Frontend

Serve `index.html` as static files. GitHub Pages must be enabled for this repository/path or use Render Static Site.
