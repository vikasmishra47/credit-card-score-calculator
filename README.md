# credit-card-score-calculator
# Credit Score Analysis Tool

A microservices-based credit score application built with **Spring Boot 3**, **Spring Cloud Gateway** and a **React + Tailwind CSS** dashboard. Users register and sign in with JWT, a credit score is calculated and stored, and the score history and average can be viewed in the browser.

> Learning project. It is not affiliated with any bank. See [Credits](#credits).

---

## 1. Overview and architecture

The browser never talks to the backend services directly. Every request goes through the API gateway, which routes it to the right service.

```mermaid
flowchart LR
    B[Browser<br/>React UI :5173] -->|/users, /score| G[API Gateway<br/>:8080]
    G -->|/users/**| U[User Service<br/>userms :8082]
    G -->|/score/**| C[Credit Service<br/>credit :8081]
    C -->|REST via WebClient| U
    U --> M1[(MySQL<br/>userms DB)]
    C --> M2[(MySQL<br/>creditdb)]
    C --> R[(Redis)]
    C --> K[[Kafka<br/>credit-score-updates]]
```

| Component | Port | Responsibility |
|---|---|---|
| **React UI** (`credit-ui`) | 5173 | Dashboard, forms, charts, API console. Uses a Vite dev proxy to reach the gateway |
| **API Gateway** (`cloudgateway`) | 8080 | Single entry point. Routes `/users/**` to userms and `/score/**` to credit |
| **User Service** (`userms`) | 8082 | Register, login (JWT), user lookup |
| **Credit Service** (`credit`) | 8081 | Calculate score, score history, average, batch and refresh operations. Calls the user service over REST |
| **MySQL** | 3306 | Persistent data |
| **Redis** | 6379 | Cache (calculated scores are written to Redis) |
| **Kafka** | 9092 | Messaging (topic `credit-score-updates`) |

**Tech stack:** Java 17, Spring Boot 3.3, Spring Cloud Gateway, Spring Security, JWT, Spring Data JPA, MySQL, Redis, Kafka, Log4j2, React 18, Vite, Tailwind CSS, Recharts.

## 2. Prerequisites

| Tool | Version | Check |
|---|---|---|
| JDK | 17 or newer | `java -version` |
| Docker Desktop | recent | `docker --version` |
| Node.js | 18 or newer | `node -v` |
| Git | any | `git --version` |

Maven is not required. Each service ships with the Maven wrapper (`mvnw` / `mvnw.cmd`).

> If your default `java` is older than 17, set `JAVA_HOME` to a JDK 17 install in every terminal before starting a service (see [step 5](#5-start-the-services)).

## 3. Infrastructure (MySQL, Redis, Kafka)

Start everything with Docker Compose from the repository root:

```bash
docker compose up -d
```

Compose creates the `creditdb` database only. **Create the `userms` database yourself:**

```bash
docker compose exec mysql mysql -uroot -proot -e "CREATE DATABASE IF NOT EXISTS userms;"
```

(`root` / `root` is the throwaway default of the Compose container. Change it through `MYSQL_ROOT_PASSWORD` if you like.)

**Ports already in use?** If MySQL, Redis or Kafka are already installed or running on your machine, Compose cannot bind ports 3306, 6379 or 9092. Either stop the existing services or point the apps at the ones you already have (adjust the datasource URL, Redis host and Kafka bootstrap servers in each service's `application.properties`). Tables are created automatically on first start (`spring.jpa.hibernate.ddl-auto=update`).

## 4. Environment variables

No secrets are stored in the repository. Copy `.env.example` for reference and set these variables in the terminal (or IDE run configuration) of **each** service.

| Variable | Required | Used by | Description |
|---|---|---|---|
| `DB_PASSWORD` | Yes | userms, credit | MySQL password. No default on purpose |
| `DB_USERNAME` | No | userms, credit | MySQL user. Defaults to `root` |
| `JWT_SECRET` | Yes outside `dev` | userms | Signing key for tokens (use 32+ random characters) |
| `MAIL_USERNAME` | No | credit | Gmail address for score-update emails |
| `MAIL_PASSWORD` | No | credit | Gmail **app password** (not your normal password) |
| `SPLUNK_HEC_TOKEN` | No | credit | Splunk HTTP Event Collector token. Splunk logging is skipped while it is a placeholder |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No | userms | Only needed if you enable Google OAuth login |

Windows PowerShell:

```powershell
$env:DB_PASSWORD = "your-mysql-password"
$env:JWT_SECRET  = "replace-with-a-long-random-string-32-chars-min"
```

macOS / Linux:

```bash
export DB_PASSWORD="your-mysql-password"
export JWT_SECRET="replace-with-a-long-random-string-32-chars-min"
```

The variables only live in the terminal window where you set them, so repeat this for every service.

## 5. Start the services

Open **four terminals** and start in this order. Wait for `Started ...Application` before moving on.

**Windows (PowerShell)**

```powershell
# 0) In every terminal: use JDK 17 and set the variables from step 4
$env:JAVA_HOME = "C:\path\to\jdk-17"
$env:Path = "$env:JAVA_HOME\bin;" + $env:Path

# 1) User service, port 8082
cd userms\userms
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"

# 2) Credit service, port 8081
cd credit\credit
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"

# 3) Gateway, port 8080
cd cloudgateway\cloudgateway
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"

# 4) React UI, port 5173
cd credit-ui
npm install
npm run dev
```

**macOS / Linux:** same steps, but use `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`.

Open **http://localhost:5173**. Quick health check:

```bash
curl http://localhost:8080/score/average
```

> **`dev` profile is for local use only.** It permits every request without a token. Never deploy with it. Without `dev`, everything except register and login needs `Authorization: Bearer <token>`.

## 6. Using the app

Do this in the UI (**Users** and **Calculate** pages) or with `curl`. Request field names come from the DTO classes in the source (`userms` and `credit`). The bodies below are examples, so adjust them if your DTOs differ.

1. **Register a user**
   ```bash
   curl -X POST http://localhost:8080/users/register \
     -H "Content-Type: application/json" \
     -d '{"username":"demo","email":"demo@example.com","password":"secret123"}'
   ```
2. **Confirm the user id**
   ```bash
   curl http://localhost:8080/users/1
   ```
   The response is the user's email. Try ids until you find yours.
3. **Sign in**
   ```bash
   curl -X POST "http://localhost:8080/users/login?username=demo&password=secret123"
   ```
   The response contains the JWT. Send it as `Authorization: Bearer <token>` on later calls when not using the `dev` profile. **Tokens expire after 10 minutes.**
4. **Record a score**
   ```bash
   curl -X POST http://localhost:8080/score/calculate \
     -H "Content-Type: application/json" \
     -d '{"userId":1}'
   ```
   Example response: `{"userId":1,"score":710,"date":"2026-09-30"}`
5. **Open the dashboard** at http://localhost:5173: average score, latest score, score gauge, history chart and table.

### Dashboard pages

| Page | What it does |
|---|---|
| Dashboard | Average, latest score, gauge, history chart and table |
| Calculate | Calculate a score, fetch a score, refresh all scores (asks for confirmation) |
| Users | Register, login, look up a user |
| Status | Architecture view with live up/down indicators for each service |
| Console | Send any request and inspect the response |

## 7. API reference

All calls go through the gateway at `http://localhost:8080`.

### User service (`/users`)

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/users/register` | Create a user | Public |
| POST | `/users/login?username=&password=` | Returns a JWT | Public |
| GET | `/users/{userId}` | Returns the user's email | Token |

### Credit service (`/score`)

| Method | Path | Description |
|---|---|---|
| GET | `/score/{userId}` | Get a user's score |
| POST | `/score/calculate` | Calculate and store a score |
| PUT | `/score/{userId}` | Update a user's score |
| DELETE | `/score/{userId}` | Delete a user's score data |
| GET | `/score/history/{userId}` | Score history for a user |
| POST | `/score/batch` | Calculate scores for multiple users |
| GET | `/score/average` | Average score across all users |
| PUT | `/score/refresh` | Recalculate and update **every** stored score |

### Score bands (scale 300 to 850)

| Score | Band |
|---|---|
| below 580 | Poor |
| 580 to 669 | Fair |
| 670 to 739 | Good |
| 740 to 799 | Very Good |
| 800 and above | Excellent |

### Security notes

- Passwords and keys are read from environment variables. Do not commit real values. `.env` files are git-ignored.
- Login sends the username and password as query parameters, which is fine for local testing but not for production. Use a request body over HTTPS instead.
- The gateway's CORS configuration allows only a placeholder origin. The React dev server avoids this through its Vite proxy. If you deploy the UI on its own origin, add that origin to the gateway CORS config.
- Keep dependencies current. Do not pin old Log4j versions (2.14.1 is affected by Log4Shell).
- `PUT /score/refresh` changes every stored score. Use it deliberately.

### Known limitations

- Scores are calculated with a simple demonstration formula, not a real credit-bureau model.
- Redis is written on calculate, but reading scores back from the cache is not wired into any endpoint.
- The Kafka producer and listener use different payload types, so the email notification flow is not active. Email and Splunk are placeholders until real credentials are set.
- Some endpoints (`PUT`/`DELETE /score/{userId}`, `POST /score/batch`) have no screen in the UI.

### Troubleshooting

| Problem | Cause and fix |
|---|---|
| `Port 8080/8081/8082/5173 already in use` | The service is already running. Stop it (Ctrl + C in its terminal) or free the port |
| `Unsupported class file major version` / `invalid target release: 17` | Wrong JDK. Set `JAVA_HOME` to JDK 17 |
| `Access denied for user` / DB connection error | `DB_PASSWORD` not set in **that** terminal, or wrong password |
| `Unknown database 'userms'` | Create it (step 3). Compose only creates `creditdb` |
| `Port is already allocated` in Docker Compose | MySQL, Redis or Kafka already run locally. Stop them or reuse them |
| 401 Unauthorized | Not using the `dev` profile and no token. Sign in and send `Authorization: Bearer <token>` |
| 401 after a few minutes | Token expired (10 minutes). Sign in again |
| 403 on POST/PUT from the browser | CORS origin rejected by the gateway. Use `npm run dev` (Vite proxy) instead of calling the gateway from another origin |
| 503 / 404 through the gateway | userms or credit is not running yet. Start them before the gateway |
| Kafka connection warnings | Kafka container is not up. Run `docker compose ps` |
| `npm` errors on install or start | Node older than 18. Upgrade Node |
| Dashboard shows "Backend not reachable" | Backend not started or wrong order. Check with `curl http://localhost:8080/score/average` |

## Project structure

```text
.
├── cloudgateway/cloudgateway   # Spring Cloud Gateway (8080)
├── credit/credit               # Credit service (8081)
├── userms/userms               # User service (8082)
├── credit-ui                   # React + Vite + Tailwind dashboard (5173)
├── docker-compose.yml          # MySQL, Redis, Kafka
└── .env.example                # Names of required environment variables
```

## Credits

Based on the "Credit Score Analysis Tool" prototype by [faizanGeek](https://github.com/faizanGeek/CreditScoreAnalysisTool) and an educational walkthrough by GenZ Career. In this repository I set the project up locally, fixed dependency and configuration issues for Spring Boot 3, moved secrets to environment variables, and added the React dashboard. Project and client names in the original material are fictional.

## License

No license has been chosen yet. Add a `LICENSE` file (for example MIT) before others reuse the code.
