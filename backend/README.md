# Nishant AI

The React widget lives in ../src/components/chat. The existing FastAPI routes, Groq adapter, PDF reader and conversation services are adapted from Nishant Raj’s AiPortfolio project. The old landing page and the old candidate records are excluded.

## Local

Use Python 3.12 or newer. From backend, create a virtual environment and install requirements.txt. Copy .env.example to .env only on a fresh checkout. Set GROQ_API_KEY on the server and use GROQ_MODEL=openai/gpt-oss-120b. For local development use ENVIRONMENT=development.

    python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log

At the site root set VITE_API_BASE_URL=http://127.0.0.1:8000 in .env.development.local. Run npm ci and npm run dev -- --host 127.0.0.1 --port 5197. The launcher is hidden without an API origin. Never put a provider key in a VITE_ variable.

## Render web service

Use root directory backend and the Python runtime.

- Build command — pip install -r requirements.txt
- Start command — python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1 --no-access-log
- Health check path — /health
- Environment — copy the names from .env.example into Render. Supply the API key privately. Set FRONTEND_URL and the CORS_ORIGINS JSON array to the allowed frontend origins without trailing slashes.

On Vercel set VITE_API_BASE_URL to the service's HTTPS origin without /api and rebuild the frontend. Check that /health returns healthy and test a real chat response separately. Health checks do not call the model.

## Data and limits

Run node scripts/chat-profile.mjs at the site root to regenerate the eight JSON sections from public content. Review changes before publishing. Walkthroughs, skills and public project notes are included. LeetCode figures are a dated snapshot. The generator includes reviewed professional notes from Nishant alongside site content. Keep the original handoff outside the repository. Unconfirmed certifications are omitted.

POST /api/chat/stream returns SSE events. POST /api/chat provides a complete reply. DELETE /api/chat/{conversation_id} discards an in-memory conversation. POST /api/recruiter/analyze accepts a job description PDF. DELETE /api/recruiter/context clears the attachment and server-side conversation history. The visible transcript remains until New chat.

Messages and job information can be sent to Groq. Share public job descriptions only. Conversation history is process-local, lost on restart and evicted after 30 minutes of inactivity on subsequent memory access. Keep one worker with this storage. Configure traffic and spending limits before public exposure. Require appropriate abuse protection for the public upload endpoint.

From backend install requirements-dev.txt and run python -m pytest. The contract tests use a fake provider.

## Anonymous quota and statistics

Each running process accepts four model attempts per client IP (IPv6 /64) across both chat routes and PDF analysis. After the fourth, requests return HTTP 429 with Retry-After for 12 hours. Partial counts expire after 12 hours of inactivity. Invalid uploads and blocked prompts do not use attempts. Provider failures and stopped requests can use an attempt. GET /api/chat/quota returns remaining attempts and cooldown seconds.

Use a single worker. Restarts reset these in-memory counters. Shared networks can share a quota. Set Uvicorn's FORWARDED_ALLOW_IPS only to known trusted reverse proxies that sanitize client headers. Verify with two independent client networks on deployment. A provider spending cap and edge request limits remain important for distributed traffic.

GET /api/leetcode refreshes the configured public profile with a five-minute in-memory cache. An upstream failure retains the previous result and allows another check after one minute. The page falls back to the bundled numbers. Refresh updates the displayed stats and the API's active knowledge, without writing repository files. The existing npm run leetcode command updates the bundled fallback manually. Run node scripts/chat-profile.mjs afterwards to refresh the matching offline assistant data.
