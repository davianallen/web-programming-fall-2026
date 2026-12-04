# Project Prism — Engineering and Debugging Log

## Purpose

Document actual development challenges, investigations, resolutions, technical decisions and lessons learned. These records support future technical interview preparation as well as project maintenance.

## Issue summary

| ID | Issue | Identified | Status |
|---|---|---|---|
| PP-001 | Fragmented development environment | Cycle 0 | Resolved |
| PP-002 | Vulnerable transitive dependency | Cycle 0 | Remediated and regression tested |
| PP-003 | Session expiration mismatch | Cycle 0 | Resolved for local MVP |
| PP-004 | Disconnected frontend and backend | Cycle 0 | Resolved |
| PP-005 | Trailing whitespace warning | Cycle 0 | Log corrected; staged check to verify |
| PP-006 | Syntax error during backend refactoring | Cycle 1 | Resolved and regression tested |

## PP-001 — Fragmented development environment

**Date:** December 1, 2026. **Cycle:** 0.

**Problem:** Earlier coursework existed in multiple directories, with source code, dependencies and configuration stored separately.

**Investigation:** Located the local folders, checked Git synchronization and commit history, compared authentication servers using `cmp`, and verified dependencies and environment configuration.

**Resolution:** Created `project-prism-final`, reused existing authentication code and the lockfile, and preserved prior coursework. Private configuration and node_modules were excluded from Git.

**Verification:** Initial foundation committed and pushed as `0a42a17`; the local and remote branches were synchronized at that checkpoint.

**Lesson:** Audit existing implementations before rebuilding. Keep a reproducible directory structure and protect credentials.

## PP-002 — Vulnerable transitive dependency

**Date:** December 1, 2026. **Cycle:** 0.

**Problem:** `npm ci` reported a high-severity vulnerability in body-parser 2.3.0 (advisory GHSA-27r3-jxmh-p828), a transitive dependency of Express.

**Investigation:** Ran `npm audit`, previewed the fix with `npm audit fix --dry-run`, and inspected the dependency lockfile for compatibility.

**Resolution:** Ran `npm audit fix` to update body-parser to 2.4.0 without forcing major dependency changes.

**Verification:** The audit reported zero vulnerabilities at that time, primary dependencies remained unchanged, JavaScript syntax validation passed, the server started, MySQL connected and subsequent authentication regression tests were reported successful.

**Lesson:** Understand dependency trees, preview updates, and test for regressions. A clean audit is not proof of complete application security.

## PP-003 — Session expiration mismatch

**Identified:** December 1, 2026. **Resolution:** Combined Cycles 1–4.

**Problem:** The existing session cookie expired after one hour, while the assignment called for authentication lasting until browser closure or logout.

**Investigation:** Reviewed the express-session cookie configuration and found a one-hour `maxAge`.

**Resolution:** Removed the explicit expiration, retained HTTP-only and SameSite settings, and saved both the account ID and username in the server-side session.

**Verification:** The developer reported completing the consolidated authentication and browser-session tests. Browser session restoration can preserve cookies, and the local in-memory store does not survive a server restart.

**Lesson:** Distinguish browser session cookies from persistent preferences and server-side authorization. Validate behavior against requirements rather than assuming a default is suitable.

## PP-004 — Disconnected frontend and backend

**Identified:** December 1, 2026. **Resolution:** Cycles 1–4.

**Problem:** The existing HTML/CSS/JavaScript pages were separate from the Express application. The initial import also omitted `about_us.css` and `theme.js`.

**Investigation:** Used `find` and Git status to inspect imported files; compared browser output with the intended structure.

**Resolution:** Copied missing assets, introduced the root page route and common navigation, integrated the login and registration forms, and placed protected pages outside the static public directory. A small session API connects the personalized frontend to the backend.

**Verification:** The developer confirmed the public pages, theme persistence, authentication and private-page access worked, followed by successful CRUD and visual testing.

**Lesson:** Verify file imports explicitly. Separate publicly served assets from private resources; enforce access on the server.

## PP-005 — Trailing whitespace warning

**Date:** December 1, 2026. **Cycle:** 0.

**Problem:** `git diff --cached --check` reported `DEBUGGING_LOG.md:133: new blank line at EOF` after the initial log was created. The warning did not prevent the commit or affect application behavior.

**Resolution:** The replacement log ends with a single newline. Run `git diff --cached --check` before the final commit to verify the staged version and identify any unrelated inherited whitespace.

**Lesson:** Use automated quality checks and address formatting warnings before committing when possible. Distinguish nonfunctional warnings from application-breaking errors.

## PP-006 — Syntax error during backend refactoring

**Date:** December 2, 2026. **Cycle:** 1.

**Problem:** The server failed to start after the original profile endpoint was refactored into a protected dashboard route.

**Symptoms:** `node --check auth-server.js` reported `SyntaxError: Unexpected token '}'` at line 264. Repeated startup attempts failed.

**Investigation:** Reviewed the supplied source and surrounding route boundaries. The original profile route's body and final `});` remained after the replacement route and session API. A Terminal Command+D split-pane shortcut occurred around this time, but it did not cause the code error.

**Root cause:** Incomplete replacement of the original route left obsolete logic outside its callback scope and an unmatched closing brace.

**Resolution:** Removed the obsolete block in its entirety, preserving the new middleware, dashboard, marketplace, session API and logout routes. The corrected lower section was supplied for replacement to reduce ambiguity.

**Verification:** The developer reported successful server reconnection and completion of protected-page and authentication tests. Later consolidated CRUD and visual tests were also reported successful.

**Lesson:** A parser's reported line is a clue, not always the root cause. Inspect scope and matching delimiters, remove obsolete code fully, run syntax checks before startup, then repeat functional tests.

## Engineering decisions and interview preparation

- Reuse earlier coursework and existing dependencies instead of rebuilding unnecessarily.
- Use a foreign key and account ID to associate projects with their owners. Enforce ownership in SQL, not only in the interface.
- Use parameterized SQL, validated inputs, password hashing, and separate HTML/API authentication middleware.
- Preserve the tested backend while applying a shared CSS design system in Cycle 5.
- Distribute complete replacement files for larger refactors to reduce partial-copy errors; maintain backups before applying changes.

Strong interview examples are PP-002 (dependency investigation), PP-006 (syntax and scope debugging), and PP-004 (full-stack integration). Explain the actions you personally performed, the assistance used, how you verified results, and what you learned. Do not represent suggested or unperformed work as independent experience.
