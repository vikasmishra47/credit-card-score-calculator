# Audit: are cloudgateway, userms, and credit all used?

## 1. VERDICT

Yes. All three services are on the live path: the UI proxy (5173) forwards `/users` and `/score` to cloudgateway (8080), which routes those calls to userms (8082) and credit (8081). `POST /score/calculate` also makes credit call userms directly. Kafka, email, and Splunk are present in credit but were not triggered by these HTTP calls.

At the start of this audit, 8080, 5173, 3306, 6379, and 9092 were already listening. 8081 and 8082 were not. userms and credit were started with JDK 17 (`C:\Users\vikas\.jdks\ms-17.0.20.1`) and `--spring.profiles.active=dev`, the same style as the already-running gateway. The jars dated 14:44 failed to start (userms: missing `BCryptPasswordEncoder` bean in that jar; credit: `JsonDeserializer` "not both" plus `UnknownHostException: your-splunk-server`). `mvnw -DskipTests package` repackaged `target/` from current classes. No source file was edited. The gateway process was left as already started, with dev profile and gateway route debug on the command line.

## 2. Request flow table

| UI screen / action | URL | Gateway route | Target service | Verified? | Evidence |
| --- | --- | --- | --- | --- | --- |
| Status ping, Users lookup, Console "User email" | `GET /users/1` | `userms` → `http://localhost:8082`, `Path=/users/**` | userms | yes | Gateway log: `Mapping [Exchange: GET http://localhost:8080/users/1] to Route{id='userms', uri=http://localhost:8082, ... Paths: [/users/**]}`. Body `localuser@example.com` from both `:8080` and `:8082` (HTTP 200). |
| Users register | `POST /users/register` | same `userms` route | userms | yes | Gateway log maps `POST /users/register` to `Route{id='userms', uri=http://localhost:8082}`. HTTP 200 body `{"username":"audit930","email":"audit930@example.com","role":"USER"}`. New row `userms.users` id 3. |
| Users login | `POST /users/login?username&password` | same `userms` route | userms | yes | Gateway log maps `POST /users/login?username=audit930&password=***` to `Route{id='userms', uri=http://localhost:8082}`. HTTP 200, `Authorization` header present (token masked). Plaintext passwords for existing users `localuser` and `uitest930` are not in the repo, so login used the new user. |
| Dashboard, Status, Console "Average" | `GET /score/average` | `credit` → `http://localhost:8081`, `Path=/score/**` | credit | yes | Gateway log maps `GET /score/average` to `Route{id='credit', uri=http://localhost:8081}`. Before calculate, `:8080` and `:8081` both returned `738.5555555555555`. After the new row, `:8080` and `:5173` both returned `735.0`. |
| Dashboard, Console "History" | `GET /score/history/1` | same `credit` route | credit | yes | Gateway log maps `GET /score/history/1` to `Route{id='credit', uri=http://localhost:8081}`. `:8080` and `:8081` returned the same JSON list (7 history items, scores 744 … 710). |
| Dashboard, Calculate "get score" | `GET /score/1` | same `credit` route | credit | yes | Gateway log maps `GET /score/1` to `Route{id='credit', uri=http://localhost:8081}`. Before calculate, `:8080` and `:8081` both returned `{"userId":1,"score":710,"date":"2026-09-30"}`. After calculate, `:8080` returned `{"userId":1,"score":703,"date":"2026-09-30"}`. |
| Calculate, Console "Calculate" | `POST /score/calculate` | same `credit` route | credit, then userms on 8082 (not via the gateway) | yes | Gateway log maps `POST /score/calculate` to `Route{id='credit', uri=http://localhost:8081}`. HTTP 200 `{"userId":1,"score":703,"date":"2026-09-30"}`. MySQL `creditdb.credit_scores` id 10. Redis key `localuser@example.com` changed from score 710 to score 703. `netstat` showed credit PID 10636 ESTABLISHED to port 8082. |
| Calculate refresh | `PUT /score/refresh` | `credit` route (code) | credit | no | Called from `credit-ui/src/pages/Calculate.jsx` line 96 via `scoreApi.js` line 20. Not sent in this audit because `refreshCreditScores` adds 1 to every stored score (`CreditScoreService.java` lines 129-132). |
| Status / Console via the dev server | `GET http://localhost:5173/score/average` and `GET http://localhost:5173/users/1` | proxy to `:8080`, then the routes above | credit and userms | yes | After calculate, both UI URLs matched the gateway: `735.0` and `localuser@example.com`, HTTP 200. Gateway logged a second pair of those paths at 17:15:12 when both the proxy and `:8080` were called. |

UI call sites (static):

- Dashboard `credit-ui/src/pages/Dashboard.jsx` lines 67-69: `GET /score/average`, `GET /score/history/{userId}`, `GET /score/{userId}` (`scoreApi.js` lines 4-12).
- Calculate `credit-ui/src/pages/Calculate.jsx` lines 64, 76, 96: `POST /score/calculate`, `GET /score/{userId}`, `PUT /score/refresh`.
- Users `credit-ui/src/pages/Users.jsx` lines 55, 78, 109: `POST /users/register`, `POST /users/login`, `GET /users/{id}` (`userApi.js` lines 4-23).
- Status `credit-ui/src/pages/Status.jsx` line 64: `GET /users/1` and `GET /score/average`.
- Console presets `credit-ui/src/pages/Console.jsx` lines 10-16: the same four URLs.
- Axios base URL is empty (`client.js` lines 3-4 and 111-112). Vite proxies `/users` and `/score` to `http://localhost:8080` and strips `Origin` (`vite.config.js` lines 6-28).

## 3. Service-by-service usage

### cloudgateway (8080)

Routes, from `cloudgateway/cloudgateway/src/main/resources/application.properties` lines 4-12. There is no `RouteLocator` bean and no gateway filter on either route.

| Id | Predicate | URI |
| --- | --- | --- |
| `userms` | `Path=/users/**` | `http://localhost:8082` |
| `credit` | `Path=/score/**` | `http://localhost:8081` |

Security:

- Profile `dev` (`DevGatewaySecurityConfig.java` lines 15-24): every exchange is permitted, CSRF disabled. This is the profile that is running. Live calls returned 200 with no token.
- Any other profile (`GatewaySecurityConfig.java` lines 16-26): `/users/login` and `/users/register` are public; `/users/**` and `/score/**` require authentication. The class comment (lines 11-13) says `oauth2Login` is not enabled, so those protected routes have no login and respond 401. NOT VERIFIED at runtime, because the running process is `dev`.

CORS (`CorsConfig.java` lines 13-17): credentials allowed, only origin `http://allowed-origin.com`, all headers and methods. The Vite proxy drops `Origin` so browser calls never present `http://localhost:5173` to this filter (`vite.config.js` lines 4-14). A browser calling `:8080` directly would not match the allow-list. NOT VERIFIED with a browser `Origin` header in this audit.

`GET /nope` through the gateway returned HTTP 404 (no route). `GET /score/batch` returned HTTP 400 because it is forwarded to credit and then hits `GET /score/{userId}` with a non-numeric id (see unused endpoints below).

### userms (8082)

Controller `UserController.java`, base path `/users`:

| Method | Path | Request | Response | Auth |
| --- | --- | --- | --- | --- |
| POST | `/users/register` | JSON `User` body | `UserDTO` or 400 | public on every profile (`SecurityConfig.java` line 36) |
| POST | `/users/login` | query `username`, `password` | `UserDTO` plus `Authorization: Bearer …`, or 401 | public on every profile |
| GET | `/users/{userId}` | path id | email plain text, or 404 | dev: public (`DevSecurityConfig.java` lines 20-24). Otherwise JWT required (`SecurityConfig.java` lines 36-38, `JwtAuthenticationFilter.java` lines 29-41) |

All three endpoints are called by the UI. None of the controller methods are unused.

Running profile is `dev` (`Started UsermsApplication`, log `The following 1 profile is active: "dev"` was the credit line; userms log: `Tomcat started on port 8082` and `Started UsermsApplication in 7.985 seconds`). Login and `GET /users/1` succeeded without a token.

Redis, Kafka, and mail are on the userms classpath (`userms/userms/pom.xml` lines 106-136) and Redis auto-config boots (startup log: `Bootstrapping Spring Data Redis repositories` … `Found 0 Redis repository interfaces`). No Java class in `userms/userms/src` uses `RedisTemplate`, `KafkaTemplate`, `@KafkaListener`, or `JavaMailSender`. `jjwt` (`pom.xml` lines 144-148) has no `io.jsonwebtoken` import. `AuthServerConfig.java` line 16 is `@Profile("legacy-oauth")` and is not loaded by the `dev` process.

### credit (8081)

Controller `CreditScoreController.java`, base path `/score`:

| Method | Path | Body / path | Response | UI caller |
| --- | --- | --- | --- | --- |
| GET | `/score/{userId}` | path | `CreditScoreDTO` | Dashboard, Calculate |
| POST | `/score/calculate` | `CreditScoreDTO` (`userId`, `score`, `date`) | `CreditScoreDTO` | Calculate, Console |
| PUT | `/score/{userId}` | path + body | `CreditScoreDTO` | none |
| DELETE | `/score/{userId}` | path | void | none |
| GET | `/score/history/{userId}` | path | `List<ScoreHistoryDTO>` | Dashboard, Console |
| POST | `/score/batch` | `List<CreditScoreDTO>` | list | none |
| GET | `/score/average` | none | `double` | Dashboard, Status, Console |
| PUT | `/score/refresh` | none | void | Calculate (not invoked in this run) |

`DevSecurityConfig.java` lines 16-24 permits every request on profile `dev`. That is the running profile (`The following 1 profile is active: "dev"`, `Started CreditApplication in 8.792 seconds`). Without `dev`, this is the only `SecurityFilterChain`, so Spring Security's default chain would protect every route. NOT VERIFIED off the dev profile.

MySQL: working. `CreditScoreRepository` is used by get, history, average, and calculate (`CreditScoreService.java` lines 67, 77, 106, 123). Side effect: `creditdb.credit_scores` id 10, `user_id=1`, `email_id=NULL`, `score=703`, `date=2026-09-30`.

Redis: written, not read, on the HTTP paths that were called. `calculateCreditScore` (`CreditScoreService.java` lines 74-76) does `redisTemplate.opsForValue().set(emailId, entity)`. After the call, `redis-cli GET localuser@example.com` changed from score 710 to score 703. The read and the logs `Fetching from DB` / `Fetched from Redis` are only in `getCreditScoreByEmailId` (lines 42-50). Credit's log has zero of those lines for this run.

Kafka: listener is up, producer was not called. Log: `group_id: partitions assigned: [credit-score-updates-0]`. Consumer group `group_id` on topic `credit-score-updates` stayed `CURRENT-OFFSET 0` / `LOG-END-OFFSET 0` before and after calculate. `sendToKafka` (lines 58-60) is only called from `getCreditScoreByEmailId` (line 51), which no controller method calls.

Email: placeholder, not triggered. `EmailService.sendEmail` (`EmailService.java` lines 25-31) is only called from the Kafka listener (`KafkaConsumerConfig.java` lines 68-72). Mail host is `smtp.gmail.com` with placeholder `your-email@gmail.com` (`credit/credit/src/main/resources/application.properties` lines 13-18).

Splunk: placeholder, not attached on this run. `SplunkConfig.setupLogger` returns immediately when the host contains `your-splunk` (`SplunkConfig.java` lines 40-42). The successful process log has zero `splunk` / `HttpAppender` lines. The earlier 14:44 jar did try the appender and logged `UnknownHostException: your-splunk-server`.

## 4. Inter-service communication

Credit does call userms, and that call works on this machine.

- Client: `UserManagementClient.java` lines 18-31. URL is `${userms.base-url:http://localhost:8082/users}` plus `/{userId}`. The property is set to `http://localhost:8082/users` (`application.properties` line 94). That host is `localhost`, so it resolves without service discovery. There is no `user-management-service` hostname in current source.
- The call does not go through the gateway.
- Triggered by `calculateCreditScore` (`CreditScoreService.java` line 75), which is `POST /score/calculate`. Also by `getCreditScoreByEmailId` (line 43), which is only reached from the hourly cron (`CreditScoreCronJobService.java` lines 25-32), not from a controller.
- This run: `POST /score/calculate` with `{"userId":1,"score":703,"date":"2026-09-30"}` returned HTTP 200. Redis was then keyed by `localuser@example.com`, which is the body of `GET /users/1`. `netstat` showed the credit JVM (PID 10636, `credit-0.0.1-SNAPSHOT.jar`) ESTABLISHED to `127.0.0.1:8082`. No `UnknownHostException` in the credit log.
- The WebClient sends no `Authorization` header. That succeeds only while userms is on `dev`. Off `dev`, `GET /users/{userId}` requires a JWT (`SecurityConfig.java` lines 36-38) and this client would get 401.
- The saved MySQL row still has `email_id` NULL, because `convertToEntity` sets only `userId`, `score`, and `date` (`CreditScoreService.java` lines 145-150).

## 5. Unused or misleading pieces

- Credit HTTP methods with no UI caller: `PUT /score/{userId}`, `DELETE /score/{userId}`, `POST /score/batch` (`CreditScoreController.java` lines 36-57). `credit-ui/src` has no `batch` or delete call.
- `GET /score/batch` is not a mapping. It falls through to `GET /score/{userId}` and returned HTTP 400 through the gateway.
- `getCreditScoreByEmailId` is the only method that reads Redis, writes Kafka, and looks up the user for a score read. No controller calls it. The UI's `GET /score/{id}` uses `getCreditScoreByUserId` (`CreditScoreService.java` lines 66-68), which is MySQL only.
- Kafka topic name matches on both sides: `credit-score-updates` (`CreditScoreService.java` line 35 and `KafkaConsumerConfig.java` line 68). The payload types do not: the producer sends `NotificationDTO` (`creditScore`, `emailId`); the listener method takes `FinancialDataDTO` (`userId`, `creditScore` as double, `transactionAmount`, `emailId`, `transactionType`). `spring.kafka.consumer.group-id=claim-group` (`application.properties` line 28) is not the live group. The listener annotation sets `groupId = "group_id"`, and that is the group Kafka reported.
- `lastUpdated` is never set when a score is saved, but the cron selects `findByLastUpdatedBefore` (`CreditScoreRepository.java` lines 53 and `CreditScoreCronJobService.java` lines 25-28). The cron did not fire during this audit (it runs at minute 0 of each hour; the process started at 17:12). Whether it would select rows is NOT VERIFIED.
- Splunk properties (`application.properties` lines 71-75) point at `your-splunk-instance`. The code URL is a different placeholder, `http://your-splunk-server:8088/services/collector`, and it bails out (`SplunkConfig.java` lines 40-42).
- `AuthServerConfig` loads only with profile `legacy-oauth`.
- `spring-cloud-gateway` is not a dependency of userms or credit. Unused declarations that are on the classpath: userms Redis, Kafka, mail, and `jjwt`; credit `java-jwt`, `jjwt`, OAuth2 client/resource-server artifacts, and `com.claim:demo` (`credit/credit/pom.xml` lines 142-146). No `com.claim` import exists under `credit/credit/src`. userms `pom.xml` lines 157-161 keep a plain jar with classifier `exec` so credit can depend on `com.claim:demo`, but credit source does not use that jar's classes.
- No project PDF was found outside `credit-ui/node_modules`. PDF-versus-code differences are NOT VERIFIED.
- Login puts the password in the query string (`UserController.java` line 36). Gateway TRACE logging then wrote that full URL. The password is not copied into this report.

## 6. Gaps and recommendations

Not applied. Ordered by what would make the three services, and the messaging around them, match what the UI and the credit code appear to promise.

1. `credit/credit/src/main/java/com/ms/credit/controller/CreditScoreController.java` line 25 calls `getCreditScoreByUserId`, not `getCreditScoreByEmailId`. The Redis read, Kafka send, and email listener therefore never run for Dashboard or `GET /score/{id}`. Point the read API at `getCreditScoreByEmailId`, or call `sendToKafka` from `calculateCreditScore`, if those systems are supposed to be part of a normal request.
2. `CreditScoreService.java` lines 145-150 never set `emailId` or `lastUpdated`. `getCreditScoreByEmailId` then looks up MySQL by email (`line 47`) and the hourly job looks up `lastUpdated` (`CreditScoreCronJobService.java` lines 25-28). Persist both fields when saving.
3. `KafkaProducerConfig` / `sendToKafka` emit `NotificationDTO`, while `KafkaConsumerConfig.java` lines 46-72 consume `FinancialDataDTO` on the same topic `credit-score-updates`. Make one DTO the contract. Also pick one consumer group: annotation `group_id` versus `application.properties` line 28 `claim-group`.
4. `UserManagementClient.java` lines 27-31 call `http://localhost:8082` with no token. That matches `userms.base-url` and works in `dev`. Off `dev`, `SecurityConfig.java` lines 36-38 will reject `GET /users/{id}`. Send a service credential, or permit that one GET for the credit service.
5. `CorsConfig.java` line 16 allows only `http://allowed-origin.com`. Local UI traffic works because `vite.config.js` lines 11-14 delete `Origin`. A production browser calling the gateway needs the real UI origin on that list, or the same proxy in front of the gateway.
6. `GatewaySecurityConfig.java` lines 23-26 marks `/users/**` and `/score/**` authenticated and does not enable a login. Outside `dev` those routes 401 even after userms has issued a JWT, unless a gateway filter is added that accepts that JWT.
7. `EmailService.java` lines 25-31 and `application.properties` lines 16-18 use placeholder Gmail credentials. Even after Kafka is fixed, mail will fail until those values are real. `SplunkConfig.java` lines 40-42 intentionally no-ops on the placeholder host.
8. Drop or stop auto-configuring unused libraries: userms Redis/Kafka/mail (`userms/userms/pom.xml` lines 106-136) and credit's unused `com.claim:demo`, `jjwt`, and OAuth artifacts (`credit/credit/pom.xml`). They make startup connect to Redis and Kafka from userms even though no application class uses them.

## 7. Test data created

Left in place. Nothing was deleted.

- `userms.users` id `3`, username `audit930`, email `audit930@example.com`, role `USER`. Password not recorded here.
- `creditdb.credit_scores` id `10`, `user_id=1`, `email_id=NULL`, `score=703`, `date=2026-09-30`.
- Redis key `localuser@example.com` overwritten. Previous value was a `CreditScore` JSON with score `710`. Current value is the same shape with score `703`.
- Kafka topic `credit-score-updates` was not written. Offsets stayed 0.

Pre-existing rows that were only read: users id 1 `localuser` and id 2 `uitest930`; credit score ids 1-9.
