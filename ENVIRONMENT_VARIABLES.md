# Environment Variables

## Required Variables

### AUTH_TOKEN
Authentication token for PDF generation requests.
```bash
AUTH_TOKEN="your_secure_auth_token_here"
```

### ADMIN_SECRET
Secret key for admin endpoints.
```bash
ADMIN_SECRET="your_admin_secret_here"
```

## Optional Variables

### NODE_ENV
Environment mode (default: development)
```bash
NODE_ENV="production"
```

### PORT
Server port (default: 3000)
```bash
PORT="8080"
```

## Quick Setup

1. Generate secure tokens:
```bash
AUTH_TOKEN="$(openssl rand -hex 32)"
ADMIN_SECRET="$(openssl rand -base64 32)"
```

2. Set in your deployment platform (Railway, Replit, etc.)

3. Test your service:
```bash
curl -X POST https://your-service.com/generate-pdf \
  -H "X-API-Key: your_auth_token_here" \
  -H "Content-Type: application/json" \
  -d '{"html": "<h1>Test</h1>"}'
```
