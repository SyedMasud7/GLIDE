# GLIDE Frontend API Integration

How the website talks to the API. Pass 11 made the connection without changing the visual design.

## Runtime configuration

Set `VITE_API_BASE_URL` in `frontend/.env` to the FastAPI origin. Local development uses `http://127.0.0.1:8000` when the variable is omitted.

The centralized client in `frontend/src/lib/api/client.ts` prefixes requests with the existing `/api/v1` contract, sends bearer tokens from separate individual and organisation storage slots, parses FastAPI errors, and removes an invalid token after a 401 response, which returns the user to sign-in. Requests stop after 30 seconds, or two minutes for resume work.

## Session and isolation

`AuthProvider` restores each stored session through the backend `/auth/{context}/session` endpoint before rendering protected routes. Portal switching is allowed only when that portal has a valid restored token. Individual and organisation requests pass different tokens and route guards remain portal-specific.

## Connected areas

- Auth, session restoration, logout, and account registration.
- Individual profile/settings, career targets, resume upload and analysis.
- Career matching, skill gaps, readiness, learning, certifications, projects, pathway, and next-best-move endpoints.
- Market pulse, role/skill signals, and role forecast endpoints.
- Organisation profile/settings and all six organisation intelligence endpoints.
- ATS resume draft and export, Career Simulator scenarios, and portfolio editing and publishing.

Organisation intelligence is rendered as anonymized/reference data as defined by Pass 10. The backend remains authoritative; no employee records, private individual profiles, salary claims, or fabricated workforce counts are created by the frontend.

## UI behavior

Existing screens retain their layout and styling. Connected screens show loading, empty, and request-error states. Browser storage holds the session token, display preferences and Copilot chat history. Chat history is not saved to the account. Goals are saved to the account; goals from older versions stay in the browser until the user moves them. Browser storage is not used as proof of authentication or ownership.
