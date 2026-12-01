# Project Prism - Engineering and Debugging Log

## Purpose

Document development challenges, investigations, resolutions,
technical decisions, and lessons learned throughout Project Prism.

## Issue Summary

| ID | Issue | Cycle | Status |
|---|---|---|---|
| PP-001 | Fragmented development environment | 0 | Resolved |
| PP-002 | Vulnerable transitive dependency | 0 | Remediated |
| PP-003 | Session expiration mismatch | 0 | Open |
| PP-004 | Disconnected frontend and backend | 0 | Open |

---

## PP-001 - Fragmented Development Environment

Date: December 1, 2026
Cycle: 0
Status: Resolved

### Problem

Previous coursework existed across multiple local directories,
with source code, dependencies, and configuration stored separately.

### Investigation

- Located existing project directories.
- Verified GitHub synchronization and commit history.
- Compared authentication servers using cmp.
- Verified installed dependencies and environment configuration.

### Resolution

Created a dedicated project-prism-final directory.
Reused existing authentication code and installed dependencies
using the existing package-lock.json.

Preserved previous assignments and excluded private configuration
from Git.

### Lessons Learned

Audit existing implementations before rebuilding.
Maintain an organized project structure and protect credentials.

---

## PP-002 - Vulnerable Transitive Dependency

Date: December 1, 2026
Cycle: 0
Status: Remediated

### Problem

npm ci reported one high-severity vulnerability.

### Root Cause

Express depended on body-parser version 2.3.0,
which was affected by a denial-of-service vulnerability.

Advisory: GHSA-27r3-jxmh-p828

### Investigation

- Ran npm audit.
- Ran npm audit fix --dry-run.
- Inspected the dependency lockfile.
- Verified the proposed version was compatible with Express.

### Resolution

Ran npm audit fix to update body-parser from 2.3.0 to 2.4.0.

### Verification

- npm audit reported zero vulnerabilities.
- Primary dependencies remained unchanged.
- JavaScript syntax validation passed.
- Express server started successfully.
- MySQL connection succeeded.

### Lessons Learned

Investigate security warnings before applying updates.
Understand transitive dependencies and version compatibility.
Perform regression testing following dependency changes.

---

## PP-003 - Session Expiration Mismatch

Date Identified: December 1, 2026
Cycle Identified: 0
Planned Resolution: Cycle 3
Status: Open

### Problem

The existing session cookie expires after one hour.
The final assignment requires browser-session authentication.

### Planned Resolution

Adjust the session cookie configuration and verify
browser-session persistence and logout behavior.

---

## PP-004 - Disconnected Frontend and Backend

Date Identified: December 1, 2026
Cycle Identified: 0
Planned Resolution: Cycle 1
Status: Open

### Problem

Existing website pages are separate from the Express application.

### Planned Resolution

Integrate reusable HTML, CSS, JavaScript, and images into
the final application's public directory.

Establish unified navigation and protected application routes.

