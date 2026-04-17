# Todo frontend

Install dependencies once:

```bash
cd frontend
npm install
```

Run the dev server (binds `0.0.0.0` for Codespaces port forwarding):

```bash
npm run dev
```

Optional: point the UI at a different API base URL:

```bash
VITE_API_URL=https://your-forwarded-api-url npm run dev
```

Start the API from the repo root (see [`backend/README.md`](../backend/README.md)) on port **8000** unless you override `VITE_API_URL`.
