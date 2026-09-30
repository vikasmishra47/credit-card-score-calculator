# Credit Score Analysis UI

React 18 interface for the Credit Score Analysis Tool. The browser talks to Spring Cloud Gateway through the Vite dev server, so the gateway CORS allow-list is never involved.

## Prerequisites

- Node.js 18 or newer
- Gateway on port 8080, userms on 8082, and the credit service on 8081
- Run the backend with the Spring `dev` profile for local use without a token. On any other profile, sign in from User Management. The UI stores the bearer token and sends `Authorization: Bearer <token>` on later calls.

## Install

```bash
cd credit-ui
npm install
```

## Run the dev server

```bash
npm run dev
```

Open http://localhost:5173.

## How the proxy works

`vite.config.js` forwards two paths to the gateway:

- `/users` → `http://localhost:8080`
- `/score` → `http://localhost:8080`

Page code uses relative URLs such as `/score/average`. The axios instance and the empty `API_BASE_URL` live in `src/api/client.js`. Do not call `localhost:8080` from the browser.

The proxy removes the browser `Origin` header before the request reaches the gateway. The gateway rejects every origin except a placeholder, including `http://localhost:5173`, which would otherwise turn POST and PUT calls into HTTP 403.

## Production build

```bash
npm run build
npm run preview
```

`npm run build` writes static files to `credit-ui/dist`. The Vite proxy exists only for `npm run dev`. A production host needs to forward `/users` and `/score` to the gateway on the same origin.

## Try it

Register a user before calculating a score. The credit service looks that user up.

```json
{
  "username": "alex",
  "password": "choose-a-password",
  "email": "alex@example.com",
  "role": "USER"
}
```

The register response is `{ "username", "email", "role" }` and does not include the numeric id. On an empty database the first user is usually id 1. Confirm with lookup, which calls `GET /users/1` and returns the email as plain text.

Then submit:

```json
{
  "userId": 1,
  "score": 710,
  "date": "2026-09-30"
}
```

Open the dashboard and load user id 1. History comes back as a list of `{ "userId", "scores": [{ "score", "date" }] }` and the page flattens it into one date-sorted table.

Login is `POST /users/login?username=...&password=...`. The token is read from the `Authorization` response header and kept in localStorage. This service expires tokens after 10 minutes.

Score bands on the 300–850 scale:

- Poor: under 580
- Fair: 580–669
- Good: 670–739
- Very Good: 740–799
- Excellent: 800 and above
