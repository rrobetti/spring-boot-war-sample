# task-manager

A deliberately small, offline Task Management application for testing a pinned
Spring/Jakarta and JavaScript stack in a **standard WAR on external Tomcat**.
This is a controlled compatibility fixture, **not a production application**.

## Stack and prerequisites

| Backend / build | Exact version |
|---|---|
| OpenJDK | 21 |
| Maven | 3.9.8 |
| External Apache Tomcat | 10.1.55 |
| Spring Boot | 3.5.14 |
| Spring Framework / MVC | 6.2.18 |
| Spring Security | 6.5.10 |
| Spring Data JPA | 3.5.11 |
| Hibernate ORM / Validator | 6.6.49.Final / 8.0.3.Final |
| H2 | 2.3.232 |

| Local frontend | Exact version / actual use |
|---|---|
| jQuery | 3.6.0 — DOM, events and AJAX |
| jQuery UI | 1.13.0 — due-date picker |
| Bootstrap | 5.3.8 — layout, forms and native modal |
| DataTables + Bootstrap 5 integration | 1.13.11 — search, sort and pagination |
| TinyMCE (open source) | 5.10.9 — rich-text descriptions |
| Moment.js | 2.29.4 — date/time display |
| D3.js | 3.5.17 — status bar chart |
| Semantic UI | 2.2.7 — isolated labels and statistics components |

All distributions are committed under `src/main/resources/static/vendor/`.
No CDN, Node.js, npm, API key or external service is needed to build or run.
Maven needs repository access on the first build (or a populated local cache).
The only additional application library is OWASP Java HTML Sanitizer 20261110.1,
used for server-side rich-text sanitisation.

```text
pom.xml
src/main/java/com/example/taskmanager/
  config/ controller/ service/ repository/ entity/ dto/ exception/
src/main/resources/
  application.properties
  static/index.html
  static/css/  static/js/  static/vendor/
  META-INF/licenses/
src/test/
```

## Build and verification

Set `JAVA_HOME` to OpenJDK 21 and put Maven 3.9.8 on `PATH`. Enforcer rejects
other Java major versions and other Maven versions.

```bash
java -version
mvn -version
mvn clean package
mvn dependency:tree
mvn help:effective-pom
```

Output: `target/task-manager.war`. Tests supply separate test-only database
credentials and do not require your deployment credentials. There is no Boot
executable repackaging and no embedded Tomcat in `WEB-INF/lib`.

See [DEPENDENCY-VERIFICATION.md](DEPENDENCY-VERIFICATION.md) for measured versions,
build/test results, WAR inspection, external-server results and known advisories.

## Deploy to Tomcat 10.1.55

Tomcat must use Java 21. Before starting **the Tomcat JVM**, set both environment
variables; neither has a default:

```bash
export JAVA_HOME=/path/to/openjdk-21
export H2_USERNAME=taskuser
read -rs -p 'H2 password: ' H2_PASSWORD; echo
export H2_PASSWORD
cp target/task-manager.war "$CATALINA_BASE/webapps/task-manager.war"
"$CATALINA_HOME/bin/catalina.sh" run
```

Alternatively, export a password using your environment's secret-injection
mechanism. Do not put credentials in the WAR, POM, source control or JVM command
line. Missing, empty or whitespace-only variables fail startup with an error
identifying the variable, never its value. Datasource username/password system
properties do not replace the required operating-system environment variables.

For a systemd-managed Tomcat, an interactive shell export is **not inherited**.
Use `sudo systemctl edit tomcat` (adjust the service name):

```ini
[Service]
EnvironmentFile=/etc/task-manager/database.env
```

Create that file outside the repository, owned by root with mode `0600`, containing
`H2_USERNAME=...` and `H2_PASSWORD=...` with your actual values, following systemd
environment-file quoting rules. Then run `sudo systemctl daemon-reload` and
`sudo systemctl restart tomcat`. Other service managers likewise must inject both
variables into the JVM environment. No Tomcat application configuration is needed.

Open <http://localhost:8080/task-manager/>. Spring Security supplies the login page:
**`admin` / `admin123`**, an intentionally public **test-only** account, held
in memory with BCrypt encoding.

Renaming the WAR changes its context path without source changes. Static URLs,
AJAX requests, redirects and creation `Location` headers respect that context.
Do not set a fixed application context path or server port.

### Database lifecycle

H2 is exclusively embedded and in memory (`jdbc:h2:mem:taskdb`), with no files or
console. Hibernate creates the schema and loads 15 sample tasks. Clean shutdown
drops the schema; restart/redeployment creates and seeds it again. All edits are
temporary. Do not deploy two copies in the same JVM against the same named
database for shared-data testing.

## REST API

All endpoints require the authenticated session cookie. JSON DTOs, not entities,
are exchanged. List search, sorting and status/priority filtering are performed
by the browser's DataTables instance.

| Method | Path (relative to application context) | Result |
|---|---|---|
| GET | `/api/csrf` | Current `token`, `headerName` |
| GET | `/api/tasks` | Task array |
| GET | `/api/tasks/{id}` | Task |
| POST | `/api/tasks` | 201, task and `Location` |
| PUT | `/api/tasks/{id}` | 200, replaced task fields |
| DELETE | `/api/tasks/{id}` | 204 |
| GET | `/api/tasks/statistics` | `total` and counts keyed by `TODO`, `IN_PROGRESS`, `DONE` |

Input fields: `title` (required, nonblank, at most 150 characters),
`description` (optional HTML, at most 100,000 characters), `status` (`TODO`, `IN_PROGRESS`, `DONE`),
`priority` (`LOW`, `MEDIUM`, `HIGH`), `dueDate` (optional ISO `YYYY-MM-DD`).
Output additionally includes generated `id`, `createdAt` and `updatedAt`
(server-local ISO date-times). Invalid requests return 400, missing tasks 404,
unauthenticated API requests 401 and authenticated CSRF failures 403.
Errors have a consistent JSON shape with status, message, path and timestamp.

### curl session and CSRF example

The following uses Python 3 only to read JSON/HTML in this optional CLI example;
Python is not an application prerequisite.

```bash
BASE=http://localhost:8080/task-manager
COOKIE=$(mktemp)
LOGIN=$(curl -fsS -c "$COOKIE" "$BASE/login")
TOKEN=$(printf '%s' "$LOGIN" | python3 -c \
  'import re,sys; print(re.search(r"name=\"_csrf\"[^>]*value=\"([^\"]+)\"",sys.stdin.read())[1])')
read -rs -p 'Test account password: ' LOGIN_PASSWORD; echo
printf '%s' "$LOGIN_PASSWORD" | curl -fsS -b "$COOKIE" -c "$COOKIE" -o /dev/null \
  --data-urlencode username=admin --data-urlencode password@- \
  --data-urlencode "_csrf=$TOKEN" "$BASE/login"
unset LOGIN_PASSWORD
CSRF=$(curl -fsS -b "$COOKIE" "$BASE/api/csrf")
TOKEN=$(printf '%s' "$CSRF" | python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')
HEADER=$(printf '%s' "$CSRF" | python3 -c 'import json,sys; print(json.load(sys.stdin)["headerName"])')
curl -fsS -b "$COOKIE" "$BASE/api/tasks"
curl -i -b "$COOKIE" -H "$HEADER: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Compatibility test","description":"<p>Hello</p>","status":"TODO","priority":"MEDIUM","dueDate":null}' \
  "$BASE/api/tasks"
# Replace 16 below with the id returned by POST.
curl -fsS -b "$COOKIE" "$BASE/api/tasks/16"
curl -fsS -b "$COOKIE" -X PUT -H "$HEADER: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Verified","description":"<p>Done</p>","status":"DONE","priority":"LOW","dueDate":null}' \
  "$BASE/api/tasks/16"
curl -i -b "$COOKIE" -X DELETE -H "$HEADER: $TOKEN" "$BASE/api/tasks/16"
curl -fsS -b "$COOKIE" "$BASE/api/tasks/statistics"
curl -i -b "$COOKIE" -X POST -H "$HEADER: $TOKEN" "$BASE/logout"
rm -f "$COOKIE"
```

Fetch a fresh token after login/session changes. The browser does this
automatically. CSRF protection is not disabled for the API.

## Browser acceptance checklist

- [ ] Open `/task-manager/` and log in with the test account.
- [ ] Check that 15 samples, summary counts and the status chart appear.
- [ ] Create, inspect, edit and delete a task; cancel a delete as well.
- [ ] Open the jQuery UI date picker and save an optional due date.
- [ ] Use TinyMCE formatting and its link dialog inside the Bootstrap modal;
      save and reopen the rich description. Check keyboard navigation/focus.
- [ ] Search, sort, paginate and filter by status and priority in DataTables.
- [ ] Check Moment's formatted dates and timestamps.
- [ ] Verify D3 chart and Semantic UI statistics/labels update after changes.
- [ ] Check blank/oversized titles show errors and unsuccessful requests notify.
- [ ] Log out and confirm the application/API is protected again.
- [ ] In developer tools, confirm no JavaScript errors and all resources are
      served locally, including TinyMCE plugins, skin, theme and icons.
- [ ] Disconnect external networking after deployment and repeat CRUD.
- [ ] Redeploy and confirm the database resets to 15 samples.
- [ ] Repeat at another context path (rename WAR, deploy one copy at a time).

## Compatibility, licensing and security

Bootstrap is the layout framework. Semantic UI uses only its standalone label
and statistic CSS, without its global reset/site styles or JavaScript. jQuery is
loaded once; the UI bridges jQuery UI plugin names and uses Bootstrap 5's native
modal API with its focus trap disabled for TinyMCE auxiliary dialogs. D3 uses
v3 APIs and TinyMCE uses v5's local open-source plugins. A same-origin-only
`Permissions-Policy: unload=(self)` header permits the legacy editor's unload
handler in modern Chromium; vendor code is not patched and console messages
are not suppressed. Responses explicitly use UTF-8.

Task titles and plain text are escaped. A server-side OWASP allowlist sanitises
rich HTML; scripts, styles, handlers, embeds and unsafe URL schemes are removed.
TinyMCE is not the security boundary. Do not add a raw-HTML rendering path or
disable sanitisation.

All software is free/open source; no Tiny Cloud, premium plugins or DataTables
Editor are used. See [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) for exact
licences, upstream URLs, obligations and corresponding-source availability.
Licence texts, notices and redistributable copyleft sources are included in the
WAR's `META-INF/licenses/`. Preserve them when redistributing.

Pinned legacy versions have known vulnerabilities; see the dependency report.
No automatic upgrades were made to the mandatory stack. Use an isolated test
network, synthetic data and throwaway credentials only. The shared demo account,
in-memory storage, unbounded list API and deliberately minimal UI are unsuitable
for production. Use HTTPS if accessed over a network. No production-hardening
or comprehensive vulnerability assessment is claimed.

## Troubleshooting and definition of done

* **Enforcer failure:** confirm the Maven process itself uses Java 21 / Maven 3.9.8.
* **Startup fails:** check the Tomcat JVM receives both nonblank H2 environment
  variables; restarting your shell does not restart a system service.
* **404:** check WAR filename/context, deployment logs and the trailing `/`.
* **401 / redirect:** log in and retain the session cookie.
* **403 on writes:** retrieve a fresh CSRF token for the current session.
* **Missing editor/datepicker:** inspect local asset requests and browser console;
  do not replace missing resources with a CDN.
* **Data disappeared:** expected after restart/redeployment.

Completion requires the exact-version build and automated tests to pass, a
standard inspected WAR with only H2 and no embedded Tomcat, all eight frontend
libraries used locally, CRUD/authentication/CSRF working, startup failure tests
for missing credentials, and packaged notices/sources. External-Tomcat smoke
results and any remaining manual acceptance work are recorded in the dependency
verification report; automated API tests alone do not prove browser acceptance.
