# Credit Score Analysis Tool

[![CI](https://github.com/vikasmishra47/credit-card-score-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/vikasmishra47/credit-card-score-calculator/actions/workflows/ci.yml)
[![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.0-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring Cloud Gateway](https://img.shields.io/badge/Spring%20Cloud%20Gateway-4.1.2-6DB33F?logo=spring&logoColor=white)](https://spring.io/projects/spring-cloud-gateway)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![Kafka](https://img.shields.io/badge/Apache%20Kafka-3.8.0-231F20?logo=apachekafka&logoColor=white)](https://kafka.apache.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A local credit-score workspace: register users, record scores, and review history through a React UI backed by three Spring Boot microservices.

The browser talks only to Spring Cloud Gateway. The gateway forwards user calls to the user service and score calls to the credit service. MySQL stores accounts and scores. Redis caches a score after it is recorded. Kafka receives a notification when a score is read through the email lookup path.

## Architecture

```mermaid
flowchart TB
    UI["React + Vite UI (:5173)"] -->|"/users/** & /score/**"| GW["Spring Cloud Gateway (:8080)"]
    GW -->|"/users/**"| USERMS["User Service - userms (:8082)<br/>Auth, BCrypt, JWT"]
    GW -->|"/score/**"| CREDIT["Credit Service (:8081)<br/>Scoring, History, Cron, Mail"]
    CREDIT -->|"WebClient GET /users/{id}"| USERMS
    USERMS --> DB1[("MySQL: userms.users")]
    CREDIT --> DB2[("MySQL: creditdb.credit_scores")]
    CREDIT --> REDIS[("Redis 7 Cache")]
    CREDIT --> KAFKA[["Apache Kafka<br/>topic: credit-score-updates"]]
```

## Request & Event Flow

```mermaid
sequenceDiagram
    autonumber
    actor U as User (React UI)
    participant GW as Cloud Gateway (:8080)
    participant US as userms (:8082)
    participant CS as credit (:8081)
    participant R as Redis (:6379)
    participant DB as MySQL (:3306)
    participant K as Kafka (:9092)

    U->>GW: POST /users/login?username=...&password=...
    GW->>US: Forward login request
    US->>DB: Verify BCrypt password
    US-->>U: 200 OK + Authorization: Bearer JWT (10m)

    U->>GW: POST /score/calculate (Bearer JWT)
    GW->>CS: Forward score payload
    CS->>US: GET /users/{userId} (resolve email)
    US-->>CS: user email
    CS->>R: Cache latest CreditScore by email
    CS->>DB: Insert row into credit_scores
    CS-->>U: 200 OK (saved CreditScoreDTO)

    Note over CS,K: Reading via email path publishes event to credit-score-updates topic
    CS->>K: Publish NotificationDTO
```

## Database Schema

```mermaid
erDiagram
    USERS {
        BIGINT id PK
        VARCHAR username
        VARCHAR password
        VARCHAR email
        VARCHAR role
    }
    CREDIT_SCORES {
        INT id PK
        INT user_id FK
        VARCHAR email_id
        BIGINT score
        VARCHAR date
        DATETIME last_updated
    }
    USERS ||--o{ CREDIT_SCORES : "referenced by user_id & email"
```

## What you can do

- Register a user and sign in. Passwords are stored with BCrypt. A successful login returns a JWT in the `Authorization` header. Tokens expire after 10 minutes.
- Look up a user by id. The response is the user's email as plain text.
- Record a credit score for an existing user, then load the latest score, the history, and the average of every stored score.
- Refresh every stored score. That operation adds 1 to each score.
- Watch service health from the Status page and send raw requests from the API console.

Scores use the 300–850 scale:

| Band | Range |
| --- | --- |
| Poor | under 580 |
| Fair | 580–669 |
| Good | 670–739 |
| Very Good | 740–799 |
| Excellent | 800 and above |

## Tech stack

| Piece | Technology |
| --- | --- |
| User service | Spring Boot 3.3, Spring Security, JPA, Auth0 Java JWT |
| Credit service | Spring Boot 3.3, Spring Security, JPA, WebClient, Spring Mail, Spring Kafka, Spring Data Redis |
| Gateway | Spring Cloud Gateway 4.1, Spring WebFlux Security |
| UI | React 18, Vite 5, React Router 7, Axios, Tailwind CSS, Recharts |
| Data | MySQL 8, Redis 7, Apache Kafka 3.8 |
| Runtime | Java 17, Node.js 18 or newer |

## Repository layout

```
CreditScoreAnalysisTool-master/
├── userms/userms/            User accounts, register, login, JWT
├── credit/credit/            Scores, history, average, cache, Kafka
├── cloudgateway/cloudgateway Spring Cloud Gateway on port 8080
├── credit-ui/                React interface on port 5173
├── docker-compose.yml        MySQL, Redis, and Kafka
├── .env.example              Variable names with empty values
└── README.md
```

Each Java module has its own `pom.xml` and Maven wrapper (`mvnw` / `mvnw.cmd`). There is no parent Maven build.

## Prerequisites

Install these before the later steps:

1. **JDK 17.** `JAVA_HOME` must point at that JDK. Check with `java -version`.
2. **Docker Desktop** (or another engine that runs Docker Compose), for MySQL, Redis, and Kafka.
3. **Node.js 18 or newer** and npm, for the UI. Check with `node -v`.
4. **Git**, if you are cloning the repository.

Mail, Splunk, and Google OAuth are optional. The services start with empty or placeholder values for those.

## Step 1. Get the code

```bash
git clone <your-repository-url>
cd CreditScoreAnalysisTool-master
```

If you already have the folder, open a terminal in the repository root (the directory that contains `docker-compose.yml`).

## Step 2. Start MySQL, Redis, and Kafka

From the repository root:

```powershell
docker compose up -d
```

Wait until MySQL and Kafka report healthy:

```powershell
docker compose ps
```

`creditscore-mysql`, `creditscore-redis`, and `creditscore-kafka` should be running. The first Kafka start can take a minute.

Compose creates the database `creditdb` and publishes these ports:

| Service | Host port |
| --- | --- |
| MySQL 8 | 3306 |
| Redis 7 | 6379 |
| Kafka | 9092 |

The root password defaults to `root`. Override it by setting `MYSQL_ROOT_PASSWORD` in the environment before `docker compose up`. If you change it, use the same value as `DB_PASSWORD` in the next step.

## Step 3. Create the user database

Compose creates `creditdb` only. The user service expects a second database named `userms`. Create it once:

```powershell
docker exec -it creditscore-mysql mysql -uroot -proot -e "CREATE DATABASE IF NOT EXISTS userms;"
```

If you set `MYSQL_ROOT_PASSWORD` to something other than `root`, pass that password after `-p` with no space, for example `-pMySecret`.

Hibernate (`ddl-auto=update`) creates the `users` table in `userms` and the `credit_scores` table in `creditdb` the first time each service starts. You do not need to run SQL scripts for the tables.

## Step 4. Set environment variables

Copy the example file if you want a local reference, then set the variables in each terminal that starts a Java service. Do not commit real values. `.env` is listed in `.gitignore`.

```powershell
copy .env.example .env
```

Required for a local run:

| Variable | Used by | What to set |
| --- | --- | --- |
| `DB_USERNAME` | userms, credit | MySQL user. Defaults to `root` when unset. |
| `DB_PASSWORD` | userms, credit | MySQL password. No default. The service refuses to start if this is missing. Use `root` when you kept the Compose default. |
| `JWT_SECRET` | userms | HMAC key used to sign login tokens and to validate them. With the `dev` profile, a local-only default is used when this is unset. Set a long random value before any shared use. |

Optional. Leave them empty for a local demo:

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MAIL_USERNAME` | credit | Gmail SMTP username. Defaults to `your-email@gmail.com`. |
| `MAIL_PASSWORD` | credit | SMTP password. Defaults to empty so the app can start without mail. |
| `SPLUNK_HEC_TOKEN` | credit | Splunk HTTP Event Collector token. Defaults to `your-hec-token`. |
| `GOOGLE_CLIENT_ID` | credit | Google OAuth client id. Defaults to `your-client-id`. |
| `GOOGLE_CLIENT_SECRET` | credit | Google OAuth client secret. Defaults to `your-client-secret`. |

PowerShell, in each service terminal before you start that service:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "root"
$env:JWT_SECRET = "replace-with-a-long-random-string"
```

`JWT_SECRET` is required in the userms terminal. The credit terminal needs `DB_PASSWORD`. The gateway terminal does not use these variables.

Command Prompt:

```cmd
set DB_PASSWORD=root
set JWT_SECRET=replace-with-a-long-random-string
```

bash:

```bash
export DB_PASSWORD=root
export JWT_SECRET=replace-with-a-long-random-string
```

IntelliJ IDEA: **Run > Edit Configurations > Environment variables**. Add `DB_PASSWORD=root` on userms and credit. Add `JWT_SECRET=...` on userms. Add mail, Splunk, or Google variables on the credit configuration only when you use those integrations.

## Step 5. Start the backend

Start the three services in this order, each in its own terminal. `JAVA_HOME` must point at JDK 17.

The `dev` profile turns off authentication on every service so you can click through the UI and call the APIs locally. Use it only on your own machine. On any other profile, register and login are public, and every other `/users` and `/score` route requires a bearer token.

### 5a. User service (port 8082)

```powershell
cd userms\userms
$env:DB_PASSWORD = "root"
$env:JWT_SECRET = "replace-with-a-long-random-string"
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Wait until the log shows that Tomcat started on port 8082.

### 5b. Credit service (port 8081)

```powershell
cd credit\credit
$env:DB_PASSWORD = "root"
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Wait until the log shows port 8081. The credit service calls userms at `http://localhost:8082/users` when a score is calculated, so userms must already be up.

### 5c. Gateway (port 8080)

```powershell
cd cloudgateway\cloudgateway
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Wait until the log shows port 8080.

Gateway routes:

| Path | Forwarded to |
| --- | --- |
| `/users/**` | `http://localhost:8082` |
| `/score/**` | `http://localhost:8081` |

On macOS or Linux, use `./mvnw` instead of `.\mvnw.cmd`.

## Step 6. Start the UI

In a fourth terminal, from the repository root:

```powershell
cd credit-ui
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

The Vite dev server proxies `/users` and `/score` to the gateway on port 8080 and strips the browser `Origin` header on the way. The gateway CORS allow-list accepts only a placeholder origin, so the page must call those relative paths. Do not point the browser at `http://localhost:8080` directly.

More UI detail lives in [credit-ui/README.md](credit-ui/README.md).

## Step 7. Use the app

Work through the pages in this order. The credit service looks the user up in userms when you record a score, so the user has to exist first.

### 7a. Register a user

Open **Users** and submit the register form, or call the API:

```powershell
curl -X POST http://localhost:8080/users/register `
  -H "Content-Type: application/json" `
  -d "{\"username\":\"alex\",\"password\":\"choose-a-password\",\"email\":\"alex@example.com\",\"role\":\"USER\"}"
```

The response is the username, email, and role. It does not include the numeric id. On an empty database the first user is id `1`.

### 7b. Confirm the user id

```powershell
curl http://localhost:8080/users/1
```

A successful lookup returns the email as plain text, for example `alex@example.com`. Use that same id when you record a score.

### 7c. Sign in

On the Users page, sign in with the same username and password. The UI reads the bearer token from the `Authorization` response header and keeps it in `localStorage`. Later calls send `Authorization: Bearer <token>`.

```powershell
curl -D - -X POST "http://localhost:8080/users/login?username=alex&password=choose-a-password"
```

The token is in the response header and expires after 10 minutes. Sign in again after it expires. With the `dev` profile you can use the score pages without a token.

### 7d. Record a score

Open **Calculate**, or:

```powershell
curl -X POST http://localhost:8080/score/calculate `
  -H "Content-Type: application/json" `
  -d "{\"userId\":1,\"score\":710,\"date\":\"2026-09-30\"}"
```

`userId` must already exist in userms. `score` is a whole number. The UI accepts 300 through 850. `date` is `YYYY-MM-DD`.

### 7e. Read the dashboard

Open **Dashboard** and load user id `1`. The page requests:

- `GET /score/1` for the latest score
- `GET /score/history/1` for the chart and table
- `GET /score/average` for the average of every stored score

History comes back as a list of `{ "userId", "scores": [{ "score", "date" }] }`. The dashboard flattens that into one date-sorted table.

### 7f. Check status and try the console

**Status** pings `GET /users/1` and `GET /score/average` every 10 seconds and shows whether the gateway reached each service. MySQL, Redis, and Kafka are listed for context and are not probed from the browser.

**Console** sends `GET`, `POST`, `PUT`, and `DELETE` to `/users` and `/score` with the saved token attached. Presets cover average, history, user email, and calculate.

## API reference

Call these paths on the gateway (`http://localhost:8080`) or through the UI proxy.

Interactive **Swagger / OpenAPI** docs are also exposed when each service is running:
- **User service (`userms`):** `http://localhost:8082/swagger-ui.html` (`/v3/api-docs`)
- **Credit service (`credit`):** `http://localhost:8081/swagger-ui.html` (`/v3/api-docs`)

### Users

| Method | Path | Body / query | Result |
| --- | --- | --- | --- |
| `POST` | `/users/register` | JSON `{ "username", "password", "email", "role" }` | `{ "username", "email", "role" }` |
| `POST` | `/users/login` | Query `username` and `password` | User JSON, plus `Authorization: Bearer <token>` |
| `GET` | `/users/{userId}` | | Email as plain text, or 404 |

### Scores

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| `POST` | `/score/calculate` | `{ "userId", "score", "date" }` | Saved score. Looks up the user in userms and caches by email. |
| `GET` | `/score/{userId}` | | Latest score for that user |
| `PUT` | `/score/{userId}` | `{ "userId", "score", "date" }` | Updates the latest row for that user |
| `DELETE` | `/score/{userId}` | | Deletes score rows for that user |
| `GET` | `/score/history/{userId}` | | List of history objects |
| `POST` | `/score/batch` | JSON array of score objects | Saves the list without the user lookup |
| `GET` | `/score/average` | | Average of every stored score. Empty data returns `NaN`. |
| `PUT` | `/score/refresh` | | Adds 1 to every stored score |

Example history item:

```json
{
  "userId": 1,
  "scores": [
    { "score": 710, "date": "2026-09-30" }
  ]
}
```

## How the pieces connect

**User service** owns the `users` table in the `userms` database. Register hashes the password. Login checks it and signs a JWT with HMAC-256 using `jwt.secret`. `GET /users/{id}` returns only the email, which is what the credit service stores and caches against.

**Credit service** owns `credit_scores` in `creditdb`. Calculating a score calls userms, writes Redis under the email, and inserts the row. Reading a score by the email path publishes a message on the Kafka topic `credit-score-updates`. A listener in the same service consumes that topic. An hourly job looks for rows whose `last_updated` is older than 24 hours.

**Gateway** is the only public HTTP entry for the UI. Outside the `dev` profile it allows `/users/login` and `/users/register` and requires authentication for other `/users` and `/score` routes.

**UI pages**

| Route | Page |
| --- | --- |
| `/` | Dashboard: gauge, average, history chart and table |
| `/calculate` | Record a score or refresh all scores |
| `/users` | Register, sign in, look up an email |
| `/status` | Gateway, userms, and credit reachability |
| `/console` | Manual HTTP client for the same APIs |

## Production build of the UI

```powershell
cd credit-ui
npm run build
npm run preview
```

`npm run build` writes static files to `credit-ui/dist`. The Vite proxy exists only for `npm run dev`. A production host must forward `/users` and `/score` to the gateway on the same origin as the page.

## Optional integrations

These are wired in configuration and are not required to register users or store scores.

- **Gmail.** Set `MAIL_USERNAME` and `MAIL_PASSWORD` (an app password). Host is `smtp.gmail.com` on port 587 with STARTTLS. `EmailService` sends through Spring Mail when something calls it.
- **Splunk.** Set `SPLUNK_HEC_TOKEN` and replace `splunk.hec.uri` and `splunk.hec.index` in `credit/credit/src/main/resources/application.properties`. Connection failures are caught so a missing Splunk server does not stop startup.
- **Google OAuth.** Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The properties are present, and the security filter chains do not enable `oauth2Login`. Sign-in for this app is the username and password endpoint on userms.

## Security notes

- Keep the `dev` profile on a private machine. It permits every request on userms, credit, and the gateway.
- Replace `JWT_SECRET` before anyone else can reach userms. The `dev` default is `dev-only-change-me-please-use-32-plus-characters`.
- Do not commit `.env`, database passwords, SMTP passwords, Splunk tokens, or OAuth secrets.
- The gateway CORS filter allows only `http://allowed-origin.com`. The local UI avoids that by proxying through Vite.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| userms or credit exits immediately | `DB_PASSWORD` is set in that terminal, and it matches the MySQL root password. |
| userms cannot connect, unknown database `userms` | Run the `CREATE DATABASE` command in Step 3, then start userms again. |
| Credit calculate fails for a new user | userms is running, and `GET /users/{id}` returns that user's email. |
| UI says the backend is not reachable | Gateway is on 8080, userms on 8082, and credit on 8081, all with the `dev` profile. |
| Browser calls to port 8080 return 403 | Use the UI on port 5173, or call the gateway with curl. Direct browser calls send an `Origin` the gateway rejects. |
| Login works, then later calls return 401 | The token lifetime is 10 minutes. Sign in again. |
| Port already in use | Another copy of the service is still running. Stop it, or free 8080, 8081, 8082, 5173, 3306, 6379, or 9092. |
| `mvnw` cannot find Java | `JAVA_HOME` points at a JDK 17 installation, and a new terminal was opened after you set it. |
| Docker containers are not healthy | `docker compose logs mysql` and `docker compose logs kafka`. Kafka needs the start period in the health check before it answers. |

Stop the infrastructure when you are finished:

```powershell
docker compose down
```

`docker compose down -v` also deletes the MySQL volume, which removes users and scores.

## License

This project is licensed under the [MIT License](LICENSE).
