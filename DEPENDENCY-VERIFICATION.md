# Dependency verification

Verification date: 2026-12-04. This application deliberately preserves the
requested versions for **isolated compatibility testing, not production**.

## Build and automated verification results

The final complete `mvn clean package` was executed using OpenJDK 21 and Maven
3.9.8 and succeeded:

| Test class | Tests | Failures / errors / skipped |
|---|---:|---|
| DatabaseEnvironmentInitializerTest | 17 | 0 / 0 / 0 |
| HtmlSanitizerTest | 14 | 0 / 0 / 0 |
| SecurityIntegrationTest | 57 | 0 / 0 / 0 |
| TaskApiIntegrationTest | 28 | 0 / 0 / 0 |
| TaskRepositoryTest | 6 | 0 / 0 / 0 |
| **Total** | **122** | **0 / 0 / 0** |

Coverage includes context startup and 15 samples, H2 persistence and timestamps,
CRUD and statistics, invalid input/calendar dates, server-side sanitisation,
form authentication, session/logout, unauthenticated/forbidden API responses,
CSRF, local frontend resources, UTF-8 and non-root context paths. Credential
tests cover missing, empty and whitespace-only variables for both bootstrap
paths, rejecting datasource/property lookalikes and confirming OS precedence.
Test credentials live only in `src/test/resources`; they are not packaged.

Artifact: **`target/task-manager.war`**, **111,982,296 bytes** (approximately
106.8 MiB). SHA-256:
`cab771a9bdf21e83c6374e1c03ca1fae3cd9733f1d87638ed8bde7619d2b3f27`.
The size intentionally includes corresponding-source archives, including
Hibernate, AspectJ and TinyMCE, rather than relying on a future source offer.
Maven dependency-tree and effective-POM reports were regenerated under `target/`.

Secret scanning passed for authored files and all packaged vendor/legal/source
files. An independent static code review reported no significant findings.
**CodeQL could not complete**: two attempts failed in its infrastructure while
running `git diff`, with a Git timeout/SIGPIPE before analysis began. No clean
CodeQL result is claimed; rerun that analysis in an environment able to process
the initial vendor/source-distribution diff.

### WAR inspection

The final ZIP was inspected directly:

* **67** application JARs in `WEB-INF/lib`, including every backend version
  listed below and only the H2 database driver.
* **No** Tomcat or Servlet-implementation JARs in `WEB-INF/lib`, no executable
  Boot loader, no test configuration and no duplicate ZIP entry names.
* **206** local vendor resource files, including DataTables' Bootstrap 5
  integration, jQuery UI images and the complete free TinyMCE distribution.
* **207** files at WAR-root `META-INF/licenses/`, including notices,
  redistribution instructions, exact dependency inventories and source archives.
* Manifest reports Maven WAR Plugin 3.4.0, `Build-Jdk-Spec: 21`,
  `Implementation-Title: task-manager` and version 1.0.0.
* Maven's resolved tree and inspected JAR filenames agree on the mandatory
  versions; no conflicting mandatory versions or other database drivers occur.

### External Tomcat and browser results

The generated standard WAR was actually deployed to external **Apache Tomcat
10.1.55 on OpenJDK 21**, not an embedded server. Both `/task-manager/` and an
alternate `/alternate-board/` context were exercised.

Real session-cookie and CSRF requests verified login/logout, CRUD, 400/404
responses, HTML sanitisation, status statistics and UTF-8 Unicode roundtrips.
The clean-browser run verified local TinyMCE initialisation, rich Unicode
content, link-dialog keyboard focus, date picker and create/update/delete with
chart transitions `(6,5,5)` → `(5,5,6)` → `(5,5,5)`. Counts returned to 15.
Moment timestamps and Semantic components rendered correctly. DataTables search,
ascending/descending sort, next-page navigation, status filtering, priority
filtering and combined filters were exercised against the loaded dataset.
Final navigation/editor usage produced **zero console
errors or warnings**, **zero remote requests** and **zero failed resources**;
the generated login page emitted only a browser autocomplete suggestion.

External deployment also failed clearly in four independent OS-environment
cases: missing username, empty username, missing password with a valid username,
and empty password with a valid username. The failed application did not become
available. To verify the lifecycle rather than just deleting test data, a task
was created (total 16), the final WAR/JVM was restarted, and the database returned
to 15 samples with five tasks per status and the added title absent.

## Resolution and active usage

The project inherits Spring Boot's 3.5.14 dependency management. Its BOM supplies
all requested Spring, Hibernate and H2 versions without individual overrides.
The sole mandatory-version override is `tomcat.version=10.1.55`: Boot otherwise
manages 10.1.54. The Tomcat starter **and** `tomcat-embed-el` are provided; the
latter is explicitly provided because the validation starter also introduces it.
No Spring Boot executable-WAR repackage goal is configured.

| Technology | Requested | Resolved / packaged | Verification / active use |
|---|---|---|---|
| OpenJDK | 21 | 21 | Maven JVM; Enforcer `[21,22)`; Java compiler release 21 |
| Maven | 3.9.8 | 3.9.8 | Maven distribution; Enforcer exact `[3.9.8]` |
| External Tomcat | 10.1.55 | 10.1.55 (provided) | Distribution version and Maven tree; external servlet container |
| Spring Boot | 3.5.14 | 3.5.14 | Effective POM / tree; application auto-configuration |
| Spring Framework | 6.2.18 | 6.2.18 | Tree `spring-core`, context, transactions and related modules |
| Spring MVC | 6.2.18 | 6.2.18 | Tree `spring-webmvc`; REST controllers and static resources |
| Spring Security | 6.5.10 | 6.5.10 | Tree security modules; form login, sessions, BCrypt and CSRF |
| Spring Data JPA | 3.5.11 | 3.5.11 | Tree; repository operations |
| Hibernate ORM | 6.6.49.Final | 6.6.49.Final | Tree; entity persistence and generated schema |
| Hibernate Validator | 8.0.3.Final | 8.0.3.Final | Tree; `@Valid` request DTO and entity validation |
| H2 | 2.3.232 | 2.3.232 | Tree; in-memory database |
| jQuery | 3.6.0 | 3.6.0 | Verified npm distribution and source header; AJAX/DOM/events |
| jQuery UI | 1.13.0 | 1.13.0 | `jquery-ui-dist` distribution/header; date picker |
| Bootstrap | 5.3.8 | 5.3.8 | Distribution/header; layout/forms/native modals |
| DataTables | 1.13.11 | 1.13.11 | `datatables.net` distribution/header; table/search/sort/pages |
| DataTables Bootstrap 5 integration | 1.13.11 | 1.13.11 | `datatables.net-bs5` distribution; Bootstrap styling |
| TinyMCE | 5.10.9 | 5.10.9 | Distribution/source release; local rich-text editor |
| Moment.js | 2.29.4 | 2.29.4 | Distribution/header; due dates and timestamps |
| D3.js | 3.5.17 | 3.5.17 | Distribution/header; v3 scales, axes and SVG chart |
| Semantic UI | 2.2.7 | 2.2.7 | `semantic-ui-css` distribution; label/statistic components |

Every requested version matches; none was silently substituted. OWASP Java HTML
Sanitizer **20261110.1** is an additional necessary server-side HTML safety
dependency, not a replacement frontend framework. The initially considered
20240325.1 sanitizer was rejected because of known XSS advisories; it is not
packaged. The selected version returned no advisory matches.

### Reproduce verification

Run with Java 21 and Maven 3.9.8:

```bash
mvn clean package
mvn dependency:tree -DoutputFile=target/dependency-tree.txt
mvn help:effective-pom -Doutput=target/effective-pom.xml
jar tf target/task-manager.war
unzip -l target/task-manager.war 'WEB-INF/lib/*' '*static/vendor/*' 'META-INF/licenses/*'
```

`src/main/resources/META-INF/licenses/frontend-provenance.json` records upstream
archive URLs, exact registry versions/integrity values, SHA-256 archive hashes
and individual packaged-file hashes. Assets were verified against npm registry
integrity metadata; npm is not used by the application build. Original headers
are preserved. The backend licence inventory records resolved Maven coordinates.
All runtime JavaScript/CSS/theme/plugin/skin resources are inside the WAR.

## Compatibility choices

* Jakarta Servlet, Persistence and Validation APIs only; no legacy Java EE API
  implementation is introduced.
* Bootstrap 5 uses its native JavaScript modal API. jQuery is loaded once and
  jQuery UI widgets are bridged explicitly. TinyMCE auxiliary dialogs are not
  blocked by Bootstrap's modal focus trap.
* Semantic UI is intentionally limited to its standalone label and statistic
  styles, avoiding global site/reset rules. These components require no remote
  fonts or images. jQuery UI's referenced images are included.
* TinyMCE uses the local silver theme, default icons, oxide skin and free plugins.
  The full open-source distribution is present, with no premium components.
  The application explicitly allows same-origin unload handlers through
  `Permissions-Policy: unload=(self)` for modern browser compatibility with this
  legacy version, without changing its distribution or suppressing console errors.
* UTF-8 response encoding is enforced, including on external Tomcat; this is
  covered by security integration tests and Unicode roundtrip smoke checks.
* D3 code uses v3 APIs, not modern modular D3 APIs.
* Rich text is rebuilt conservatively before entering the legacy editor, and
  independently sanitised by an OWASP allowlist at the server boundary.
* Plain-text fields are escaped. User-supplied image/media/embed elements,
  handlers, unsafe protocols and styles are not retained.

## Known security findings

Advisory lookup is a point-in-time dependency review, not proof of exploitability
or a comprehensive penetration test. The required advisory tool was used before
adding dependencies; exact-version GitHub Advisory Database queries supplemented
its results. No mandatory dependency was upgraded. Several advisories concern
features not used here; that reduces exposure but does not make the versions safe.

| Component | Findings at the pinned version | Application exposure / disposition |
|---|---|---|
| Spring MVC 6.2.18 | XSS, resource handling/cache/path traversal, multipart smuggling, open redirect, SSE fragment corruption and XSLT path restrictions; see identifiers below | No JSP, XSLT views, SSE or versioned-resource configuration is used. Retained as required; not declared fixed. |
| Spring Expression 6.2.18 | Algorithmic denial of service through SpEL expressions (fixed upstream in 6.2.19) | User input is not evaluated as SpEL. Retained as required. |
| Spring Data Commons 3.5.11 | Unbounded property-path and property-lookup caches (fixed upstream in 3.5.12) | Sorting/filtering happens in the browser; repository property names are fixed in Java rather than supplied by clients. Retained as Boot-managed transitive. |
| Tomcat 10.1.55 | Rewrite valve control-flow/URL decoding, container authentication/authorization, HTTP/2 SNI validation | External server remains affected. No RewriteValve or container-managed authentication is configured by this app. Retained as required. |
| Jackson Databind 2.21.2 (Boot-managed transitive) | Polymorphic validation/annotation bypasses, DNS/path deserialisation and resource-exhaustion issues | Input is a fixed DTO without polymorphic/default typing, DNS/path/XML temporal fields or JSON views. No automatic managed-version override; retained and documented. |
| Jackson Core 2.21.2 (Boot-managed transitive) | Unbounded invalid-token error construction, numeric-input regex backtracking and async parser number-length bypass | No async/DataInput parser is explicitly configured. These remain known dependency risks; no automatic managed-version override. |
| jQuery UI 1.13.0 | `GHSA-h6gj-6jjq-h8g9`, checkboxradio refresh XSS | Only datepicker is used, not checkboxradio refresh. Retained as required. |
| TinyMCE 5.10.9 | Multiple editor XSS advisories, including protected comments, media, `data-mce-*`, noneditable regex, noscript, iframe and SVG handling | Unresolved upstream in the mandated version. Server-side sanitisation and restricted editor input/plugins reduce exposure, not a guarantee of immunity. |
| Moment 2.29.4 | `GHSA-4p3w-j4w9-5jqw`, crafted locale path traversal | Browser distribution only, no Node locale loading. Retained as required. |
| Other queried mandatory libraries | No matches returned for exact versions of Boot starter, Security, Data JPA, Hibernate ORM/Validator, H2, jQuery, Bootstrap, DataTables, D3 and Semantic UI | “No matches” is not a security guarantee. |

Spring MVC advisory identifiers (links give current affected ranges):

* [GHSA-j9f9-w8pj-32f8](https://github.com/advisories/GHSA-j9f9-w8pj-32f8) — SSE fragments.
* [GHSA-pc63-qcmh-9cmg](https://github.com/advisories/GHSA-pc63-qcmh-9cmg) — XSLT.
* [GHSA-cjpg-rgq5-fr37](https://github.com/advisories/GHSA-cjpg-rgq5-fr37) — multipart.
* [GHSA-957g-f97v-vppc](https://github.com/advisories/GHSA-957g-f97v-vppc) — JSP form tags.
* [GHSA-72pg-x5f8-j25j](https://github.com/advisories/GHSA-72pg-x5f8-j25j) — versioned-resource traversal.
* [GHSA-h3qp-gqrc-q736](https://github.com/advisories/GHSA-h3qp-gqrc-q736) — redirects.
* [GHSA-3chg-m5w7-qfv5](https://github.com/advisories/GHSA-3chg-m5w7-qfv5) — JavaScriptUtils XSS.
* [GHSA-mq64-j8f9-9gcj](https://github.com/advisories/GHSA-mq64-j8f9-9gcj) — resource cache disclosure.
* [GHSA-x23c-287f-qqv5](https://github.com/advisories/GHSA-x23c-287f-qqv5) — resource DoS.

Tomcat identifiers:
[GHSA-9xv2-5v5q-p794](https://github.com/advisories/GHSA-9xv2-5v5q-p794),
[GHSA-gcx9-497g-6cp6](https://github.com/advisories/GHSA-gcx9-497g-6cp6),
[GHSA-h3x4-894j-xpx5](https://github.com/advisories/GHSA-h3x4-894j-xpx5),
[GHSA-hcjr-322h-429r](https://github.com/advisories/GHSA-hcjr-322h-429r),
[GHSA-5v3h-fjv2-54fg](https://github.com/advisories/GHSA-5v3h-fjv2-54fg),
[GHSA-h792-v28v-ppgr](https://github.com/advisories/GHSA-h792-v28v-ppgr).
The advisory tool additionally reported HTTP/2 no-authority/SNI validation
affecting 10.1.53–10.1.57.

Jackson high-severity identifiers:
[GHSA-cxp5-3px4-pw24](https://github.com/advisories/GHSA-cxp5-3px4-pw24),
[GHSA-wv8q-qhhj-9h54](https://github.com/advisories/GHSA-wv8q-qhhj-9h54),
[GHSA-q4xh-88c3-wmh7](https://github.com/advisories/GHSA-q4xh-88c3-wmh7),
[GHSA-rmj7-2vxq-3g9f](https://github.com/advisories/GHSA-rmj7-2vxq-3g9f),
[GHSA-j3rv-43j4-c7qm](https://github.com/advisories/GHSA-j3rv-43j4-c7qm).
Additional medium-severity annotation/deserialisation findings:
`GHSA-gx83-3vf8-gh7j`, `GHSA-wjgm-6hv5-3cvf`, `GHSA-vvgp-rfg2-7rr6`,
`GHSA-5gvw-p9qm-jgwh`, `GHSA-mhm7-754m-9p8w`, `GHSA-3pjw-73gf-8qr5`,
`GHSA-5hh8-q8hv-fr38`, `GHSA-9fxm-vc8v-hj55`, `GHSA-5jmj-h7xm-6q6v`,
`GHSA-hgj6-7826-r7m5`, `GHSA-rcqc-6cw3-h962`.

TinyMCE identifiers and full frontend findings are preserved with affected
ranges, severities and upstream links in the WAR's
`META-INF/licenses/frontend-advisories.json` and `FRONTEND-NOTICES.txt`:
`GHSA-vg35-5wq7-3x7w`, `GHSA-v98h-vmpc-fpqv`, `GHSA-q742-qvgc-gc2f`,
`GHSA-9hcv-j9pv-qmph`, `GHSA-w9jx-4g6g-rp7x`, `GHSA-438c-3975-5x3f`,
`GHSA-5359-pvf2-pw78`.

## Licensing

No paid dependency or commercial extension is required.
[THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) covers the runtime graph,
provided/test dependencies and redistribution obligations. The WAR contains
licence texts/notices and corresponding copyleft sources under
`META-INF/licenses/`. TinyMCE is the LGPL open-source edition; DataTables Editor
and Tiny Cloud/premium plugins are absent. Source archives increase WAR size
deliberately to meet redistribution obligations without a future source offer.
