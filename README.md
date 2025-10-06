# HTML to PDF Service

Convert HTML to PDF with a simple API call. Built with Node.js and Puppeteer.

## What it does

Send HTML → Get PDF back. That's it.

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Start the service:
```bash
npm start
```

3. Convert HTML to PDF:
```bash
curl -X POST http://localhost:3000/generate-pdf \
  -H "Content-Type: application/json" \
  -d '{"html": "<h1>Hello World</h1><p>This is a test.</p>"}' \
  --output output.pdf
```

## API

### POST `/generate-pdf`
Converts HTML to PDF.

**Request:**
```json
{
  "html": "<h1>Hello World</h1><p>This is a test.</p>"
}
```

**Response:** PDF file

### GET `/health`
Health check endpoint.

## Environment Variables

See [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) for setup details.

## Deploy

Works on Railway, Heroku, or any Node.js platform. Just set your environment variables and deploy.
