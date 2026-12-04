# Third-party licenses and corresponding source

Audit: 2026-12-04; Maven application `com.example.taskmanager:task-manager:1.0.0`,
Spring Boot **3.5.14**, Java 21. This is a redistribution inventory, not legal
advice or a security certification. No proprietary dependency or mandatory
license fee was identified in the components listed here. Commercial support,
premium plugins and trademarks are not granted by their open-source licenses.

## Evidence and distribution

The complete, exact-version dependency-by-dependency matrix is
[`backend/inventory.json`](src/main/resources/META-INF/licenses/backend/inventory.json):
**67 compile/runtime**, **4 provided**, and **27 test** artifacts. Every record
contains its full Maven coordinate, scope, direct/transitive status, upstream
license declarations, selected redistribution license, mandatory-fee status,
obligations, exact official binary/POM/**source URL**, binary SHA-256, and paths
and SHA-256 values for the packaged legal texts. All 98 source URLs were checked
successfully. The matrix includes starters and small transitive API jars, not
just major frameworks. Source URLs refer to the exact version, not `latest`.

The inventory was checked using Maven dependency-plugin 3.8.1 and
license-maven-plugin 2.7.0. License declarations were compared with actual jar
LICENSE/NOTICE material and copyleft release sources; Maven metadata alone is
not the license grant. Upstream jar legal files, including nested shaded-library
licenses, are preserved verbatim in unique `backend/<group>.<artifact>-<version>/jar/`
directories. Missing notices were obtained from official source releases/source
jars; `backend/text-provenance.json` records their origins. SnakeYAML's exact
source-jar copyright header is accompanied by the standard Apache-2.0 text
already obtained from another official Apache-2.0 distribution; it is not a
substituted library version.

The POM places this document, the project LICENSE and all license/source material
at **WAR-root `META-INF/licenses/`**, excluding duplicate copies from
`WEB-INF/classes`. Keep that directory with every redistribution. Source
archives deliberately increase the WAR size and are not application classes.

## Backend runtime matrix

Each artifact named in a grouped row has that row's exact version and license.
The linked JSON supplies an individual official source URL and obligations for
**each** artifact. All rows have **no mandatory paid license**.

| Maven group | Artifacts | Exact version | Selected license / additional obligations |
|---|---|---|---|
| `org.springframework.boot` | spring-boot-starter-web, spring-boot-starter, spring-boot, spring-boot-autoconfigure, spring-boot-starter-logging, spring-boot-starter-json, spring-boot-starter-security, spring-boot-starter-data-jpa, spring-boot-starter-jdbc, spring-boot-starter-validation | 3.5.14 | Apache-2.0 |
| `org.springframework` | spring-web, spring-beans, spring-webmvc, spring-context, spring-expression, spring-aop, spring-jdbc, spring-orm, spring-tx, spring-aspects, spring-core, spring-jcl | 6.2.18 | Apache-2.0; bundled ASM BSD-3-Clause and other subcomponent notices retained |
| `org.springframework.security` | spring-security-config, spring-security-web, spring-security-core, spring-security-crypto | 6.5.10 | Apache-2.0 |
| `org.springframework.data` | spring-data-jpa, spring-data-commons | 3.5.11 | Apache-2.0 |
| `ch.qos.logback` | logback-classic, logback-core | 1.5.32 | EPL-2.0 selected from EPL-2.0 OR LGPL-2.1; full source included |
| `org.apache.logging.log4j` | log4j-to-slf4j, log4j-api | 2.24.3 | Apache-2.0 |
| `org.slf4j` | jul-to-slf4j, slf4j-api | 2.0.17 | MIT |
| `org.yaml` | snakeyaml | 2.4 | Apache-2.0 |
| `com.fasterxml.jackson.core` | jackson-databind, jackson-core | 2.21.2 | Apache-2.0 |
| `com.fasterxml.jackson.core` | jackson-annotations | 2.21 | Apache-2.0 |
| `com.fasterxml.jackson.datatype` | jackson-datatype-jdk8, jackson-datatype-jsr310 | 2.21.2 | Apache-2.0 |
| `com.fasterxml.jackson.module` | jackson-module-parameter-names | 2.21.2 | Apache-2.0 |
| `io.micrometer` | micrometer-observation, micrometer-commons | 1.15.11 | Apache-2.0 |
| `com.zaxxer` | HikariCP | 6.3.3 | Apache-2.0 |
| `org.hibernate.orm` | hibernate-core | 6.6.49.Final | LGPL-2.1-or-later; full corresponding source/build files and LGPL text included; permit library replacement |
| `jakarta.persistence` | jakarta.persistence-api | 3.1.0 | EDL-1.0/BSD-3-Clause selected from EDL OR EPL-2.0 |
| `jakarta.transaction` | jakarta.transaction-api | 2.0.1 | EPL-2.0 selected; full source included |
| `org.jboss.logging` | jboss-logging | 3.6.3.Final | Apache-2.0 |
| `org.hibernate.common` | hibernate-commons-annotations | 7.0.3.Final | Apache-2.0, **not** Hibernate ORM's LGPL |
| `io.smallrye` | jandex | 3.2.0 | Apache-2.0 |
| `com.fasterxml` | classmate | 1.7.3 | Apache-2.0 |
| `net.bytebuddy` | byte-buddy | 1.17.8 | Apache-2.0 plus bundled ASM BSD-3-Clause |
| `org.glassfish.jaxb` | jaxb-runtime, jaxb-core, txw2 | 4.0.6 | EDL-1.0/BSD-3-Clause |
| `org.eclipse.angus` | angus-activation | 2.0.3 | EDL-1.0/BSD-3-Clause |
| `com.sun.istack` | istack-commons-runtime | 4.1.2 | EDL-1.0/BSD-3-Clause |
| `jakarta.inject` | jakarta.inject-api | 2.0.1 | Apache-2.0 |
| `org.antlr` | antlr4-runtime | 4.13.0 | BSD-3-Clause |
| `org.aspectj` | aspectjweaver | 1.9.25.1 | EPL-2.0 **AND** BSD-3-Clause **AND** Apache-1.1; full source includes modified BCEL and bundled ASM |
| `org.hibernate.validator` | hibernate-validator | 8.0.3.Final | Apache-2.0 |
| `jakarta.validation` | jakarta.validation-api | 3.0.2 | Apache-2.0 |
| `jakarta.annotation` | jakarta.annotation-api | 2.1.1 | EPL-2.0 selected; full source included |
| `com.h2database` | h2 | 2.3.232 | MPL-2.0 selected from MPL-2.0 OR EPL-1.0; full source included |
| `com.googlecode.owasp-java-html-sanitizer` | owasp-java-html-sanitizer | 20261110.1 | Apache-2.0 selected from Apache-2.0 OR BSD-2-Clause; complete COPYING retained |
| `jakarta.xml.bind` | jakarta.xml.bind-api | 4.0.4 | EDL-1.0/BSD-3-Clause |
| `jakarta.activation` | jakarta.activation-api | 2.1.4 | EDL-1.0/BSD-3-Clause |

Shaded components are not additional Maven edges. Spring's own license
identifies ASM **9.9.1**, CGLIB **3.3**, JavaPoet **1.13.0** and Objenesis **3.5**;
Byte Buddy's parent POM identifies ASM **9.9**. Their applicable notices are
preserved alongside the containing jars. AspectJ's license explicitly covers
modified Apache BCEL **5.1** and ASM under its bundled additional licenses.
The sanitizer's BSD-3-Clause AntiSamy carve-outs concern upstream **test sources
only**, not its distributed runtime jar.

## Copyleft corresponding source and replacement rights

Actual, unmodified upstream release trees—not merely source-classifier jars or
a promise to supply source—are distributed in
[`backend/source/`](src/main/resources/META-INF/licenses/backend/source/).
`provenance.json` records exact official download URLs, byte sizes and SHA-256:

| Covered component | Included full source archive | Official tag |
|---|---|---|
| Hibernate ORM 6.6.49.Final | `hibernate-orm-6.6.49.Final.tar.gz` | [hibernate/hibernate-orm:6.6.49](https://github.com/hibernate/hibernate-orm/tree/6.6.49) |
| Logback classic/core 1.5.32 | `logback-1.5.32.tar.gz` | [qos-ch/logback:v_1.5.32](https://github.com/qos-ch/logback/tree/v_1.5.32) |
| AspectJ 1.9.25.1 | `aspectj-1.9.25.1.tar.gz` | [eclipse-aspectj/aspectj:V1_9_25_1](https://github.com/eclipse-aspectj/aspectj/tree/V1_9_25_1) |
| H2 2.3.232 | `h2-2.3.232.tar.gz` | [h2database/h2database:version-2.3.232](https://github.com/h2database/h2database/tree/version-2.3.232) |
| Jakarta Annotations 2.1.1 | `jakarta.annotation-api-2.1.1.tar.gz` | [jakartaee/common-annotations-api:2.1.1](https://github.com/jakartaee/common-annotations-api/tree/2.1.1) |
| Jakarta Transactions 2.0.1 | `jakarta.transaction-api-2.0.1.tar.gz` | [jakartaee/transactions:2.0.1](https://github.com/jakartaee/transactions/tree/2.0.1) |

These archives contain the covered source, license headers, build descriptors,
scripts and upstream build instructions. Hibernate includes `build.gradle`,
`hibernate-core/hibernate-core.gradle`, Gradle wrapper/configuration and
`README.adoc`; Logback and Jakarta APIs include their Maven POMs; AspectJ includes
its multi-module build and wrapper; H2 includes its build tools and instructions.
Follow the archived upstream instructions and supported toolchains to rebuild;
build dependencies may require network access. The source archives themselves
do not make an offline, bit-for-bit reproducible toolchain promise.

No upstream library is modified by this application. Retain the source archives
and notices when forwarding this WAR. If modifying covered libraries, supply
their corresponding modified source and preserve/mark changes as required.
EDL-1.0 is a **permissive BSD-style** license, not a copyleft source-disclosure
requirement; selecting it for the dual-licensed Persistence API avoids imposing
EPL obligations on that API.

Hibernate is dynamically linked as a separate `WEB-INF/lib/hibernate-core-6.6.49.Final.jar`.
Recipients may unpack the WAR, replace that jar with an interface-compatible
modified build, repackage and redeploy on Tomcat. There is no application-imposed
prohibition on modification or reverse engineering for debugging such changes.
Do not add contractual or technical restrictions preventing those LGPL rights.
The complete LGPL-2.1 text is in `backend/standard/LGPL-2.1.txt`; the GPL-2.0
reference text is also supplied. TinyMCE has analogous browser-library
replacement rights and its own full source archive (below).

## License obligation key

* **Apache-2.0:** retain license/copyright/NOTICE attribution; identify changed
  upstream files; observe patent terms; no trademark/endorsement grant.
* **MIT / BSD / EDL:** retain copyright, permission/conditions and disclaimer;
  BSD-3-Clause/EDL additionally prohibit unauthorized name-based endorsement.
* **EPL-2.0 / MPL-2.0:** retain notices and furnish covered source under that
  license; identify covered modifications. Separate application files do not
  automatically become covered library source.
* **LGPL-2.1-or-later:** retain notices/license and provide corresponding covered
  source/build files; preserve modification, replacement/relinking and
  reverse-engineering-for-debugging rights. The application's own Apache-2.0
  license does not relicense third-party libraries.
* **Apache-1.1:** preserve its specific copyright/acknowledgment conditions and
  restrictions on names/endorsement; AspectJ's complete terms are packaged.

The actual bundled upstream license texts prevail over this short summary.

## Frontend distributions

All rows below have **no mandatory paid license** for the listed open-source
distribution. No TinyMCE premium plugin, paid cloud service, Bootstrap commercial
theme or proprietary DataTables Editor is included.

| Component | Exact version | License | Official source / applicable obligations |
|---|---|---|---|
| jQuery (including Sizzle) | 3.6.0 | MIT | [jquery/jquery:3.6.0](https://github.com/jquery/jquery/tree/3.6.0); preserve jQuery and bundled Sizzle notices |
| jQuery UI | 1.13.0 | MIT | [jquery/jquery-ui:1.13.0](https://github.com/jquery/jquery-ui/tree/1.13.0); retain license/copyright |
| Bootstrap | 5.3.8 | MIT | [twbs/bootstrap:v5.3.8](https://github.com/twbs/bootstrap/tree/v5.3.8); retain license/copyright |
| Popper (in Bootstrap bundle) | 2.11.8 | MIT | [floating-ui/floating-ui:v2.11.8](https://github.com/floating-ui/floating-ui/tree/v2.11.8); retain bundled notice |
| DataTables core and Bootstrap 5 integration | 1.13.11 | MIT | [DataTables/DataTablesSrc:1.13.11](https://github.com/DataTables/DataTablesSrc/tree/1.13.11), [Dist-DataTables-Bootstrap5:1.13.11](https://github.com/DataTables/Dist-DataTables-Bootstrap5/tree/1.13.11); retain both distributions' notices |
| TinyMCE Community | 5.10.9 | LGPL-2.1-or-later | [tinymce/tinymce:5.10.9](https://github.com/tinymce/tinymce/tree/5.10.9); source/build files in `tinymce-5.10.9-source.tar.gz`, LGPL and GPL reference texts in `tinymce-5.10.9/`; permit modified library replacement and debugging/reverse engineering |
| Moment.js | 2.29.4 | MIT | [moment/moment:2.29.4](https://github.com/moment/moment/tree/2.29.4); retain license/copyright |
| D3 v3 | 3.5.17 | BSD-3-Clause | [d3/d3:v3.5.17](https://github.com/d3/d3/tree/v3.5.17); preserve copyright, conditions/disclaimer; no endorsement |
| Semantic UI | 2.2.7 | MIT | [Semantic-Org/Semantic-UI:2.2.7](https://github.com/Semantic-Org/Semantic-UI/tree/2.2.7); retain license/copyright |

See `META-INF/licenses/frontend-provenance.json` and `FRONTEND-NOTICES.txt` for
the installed files, official origins, integrity hashes and TinyMCE rebuilding
and replacement instructions. The frontend source archive and original notices
are shipped with the WAR, not dependent on external source availability.

**Security is separate from licensing.** The deliberately pinned historical
frontend versions have known advisories, including jQuery UI, Moment and
TinyMCE; see `frontend-advisories.json`. The managed Jackson 2.21.2 dependencies
also require review of known DoS/polymorphism-related advisories. This license
audit is not a claim that those versions are safe. The optional sanitizer is
**20261110.1**, not vulnerable predecessor 20240325.1; no obsolete shim jars are
included in this inventory.

## Provided, test and build-only software

These are not application runtime jars in the external-container WAR. Their
exact coordinates, official source URLs, licenses and legal files are separately
identified by `scope` in the same inventory; they do not justify adding embedded
Tomcat to the deployment.

| Scope | Artifacts / exact versions | License |
|---|---|---|
| Provided | spring-boot-starter-tomcat 3.5.14; tomcat-embed-core, tomcat-embed-websocket, tomcat-embed-el 10.1.55 | Apache-2.0 |
| Test | spring-boot-starter-test, spring-boot-test, spring-boot-test-autoconfigure 3.5.14; spring-test 6.2.18; spring-security-test 6.5.10 | Apache-2.0 |
| Test | json-path 2.9.0; json-smart, accessors-smart 2.5.2; assertj-core 3.27.7; awaitility 4.2.2; opentest4j 1.3.0; apiguardian-api 1.1.2; byte-buddy-agent 1.17.8; objenesis 3.3; jsonassert 1.5.3; android-json 0.0.20131108.vaadin1; xmlunit-core 2.10.4 | Apache-2.0 |
| Test | asm 9.7.1; hamcrest 3.0 | BSD-3-Clause |
| Test | junit-jupiter, junit-jupiter-api, junit-jupiter-params, junit-jupiter-engine 5.12.2; junit-platform-commons, junit-platform-engine 1.12.2 | EPL-2.0 |
| Test | mockito-core, mockito-junit-jupiter 5.17.0 | MIT |

JUnit's EPL applies if redistributing the test libraries themselves; their
individual exact source URLs are included. Their sources are not required for
the application WAR, which does not distribute test binaries.

Maven **3.9.8** and Apache Maven plugins are Apache-2.0 build tooling, not shipped
runtime dependencies. The audit used dependency-plugin **3.8.1** and
license-maven-plugin **2.7.0** (Apache-2.0). The explicitly configured
enforcer-plugin **3.5.0** and inherited compiler/resources/war/surefire plugins
are likewise build-only; their tool dependencies are not represented as
application dependencies. JDK **21** and external Tomcat **10.1.55** are supplied
by the deployment environment, not this WAR. Tomcat is Apache-2.0; JDK terms
depend on the selected vendor/distribution (for example OpenJDK GPL-2.0 with
Classpath Exception), so the application's Apache license must not be used
as a blanket claim about an installed JDK or container.
