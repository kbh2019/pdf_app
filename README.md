# HTML to PDF Service

A small Node.js HTTP service that turns an HTML string into a PDF using Puppeteer.

This is a personal portfolio project: a single authenticated endpoint, input limits, and a Docker image that can run Chromium in a container. It is not a hosted product.

## Requirements

- Node.js 22.12 or later
- Chromium (bundled with Puppeteer locally; provided by the Docker image)

## Setup

```bash
cp .env.example .env
# Set AUTH_TOKEN to a long random value, for example:
# openssl rand -hex 32
npm install
npm start
```

The process reads `AUTH_TOKEN` from the environment. It will not start if that value is missing or shorter than 16 characters.

## API

### `GET /health`

Unauthenticated liveness check.

```bash
curl -s http://localhost:3000/health
```

### `POST /generate-pdf`

Requires `AUTH_TOKEN` via `X-API-Key` or `Authorization: Bearer`.

Request body:

```json
{
  "html": "<h1>Hello World</h1><p>This is a test.</p>"
}
```

```bash
curl -X POST http://localhost:3000/generate-pdf \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $AUTH_TOKEN" \
  -d '{"html": "<h1>Hello World</h1><p>This is a test.</p>"}' \
  --output output.pdf
```

`example.html` is a self-contained sample you can send as the `html` field.

### `GET /admin/health`

Optional. Enabled only when `ADMIN_SECRET` is set. Send that value in `X-Admin-Secret`.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `AUTH_TOKEN` | yes | — | API token for PDF generation |
| `ADMIN_SECRET` | no | unset | Enables `/admin/health` |
| `CORS_ORIGIN` | no | empty (CORS disabled) | Comma-separated allowed origins |
| `PORT` | no | `3000` | Listen port |
| `TRUST_PROXY` | no | `0` | Set `1` behind a reverse proxy |
| `MAX_HTML_BYTES` | no | `1000000` | Max HTML payload size |
| `MAX_CONCURRENT_PDFS` | no | `2` | In-flight Chromium jobs |
| `PDF_TIMEOUT_MS` | no | `15000` | Chromium timeouts |
| `RATE_LIMIT_WINDOW_MS` | no | `900000` | Rate-limit window |
| `RATE_LIMIT_MAX` | no | `100` | Max requests per IP per window |
| `PUPPETEER_EXECUTABLE_PATH` | no | Puppeteer default | Path to Chromium |
| `PUPPETEER_NO_SANDBOX` | no | enabled | Set `0` to keep the Chromium sandbox |

## Behavior notes

- JavaScript is disabled in the page used for printing.
- Network requests other than `about:`, `data:`, and `blob:` URLs are aborted, so remote images, fonts, and `file://` resources are not loaded.
- `--no-sandbox` is on by default because Chromium typically cannot sandbox inside Docker. Turn it off with `PUPPETEER_NO_SANDBOX=0` on hosts that support a sandbox.

## Docker

```bash
docker build -t html-to-pdf-service .
docker run --rm -p 3000:3000 -e AUTH_TOKEN="$(openssl rand -hex 32)" html-to-pdf-service
```

`Dockerfile` and `railway.json` are included for container deploys. Configure secrets in the platform, not in the repo.

## Scripts

```bash
npm test
npm run lint
npm start
```

## License

MIT
