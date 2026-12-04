# Project Prism — MVP V1.0

**DSCI 4370 — Web Programming | Georgia State University | Fall 2026**

Project Prism is a database-backed creative project marketplace designed to connect clients with photographers and videographers. Members can post creative requests for graduations, weddings, events, brand shoots and other media projects, and explore requests posted by other members. This classroom MVP is also a foundation for a future portfolio project.

## Features

- Eight public and protected website pages.
- Account registration and login with bcrypt password hashing.
- Express sessions, a personalized dashboard and logout.
- Create, read, update and delete creative project listings stored in MySQL.
- Server-side authentication and project ownership checks.
- Responsive shared CSS and persistent light/dark theme preferences.

## Technology stack

HTML5, CSS3, vanilla JavaScript (Fetch API), Node.js, Express, MySQL, mysql2/promise, bcryptjs, express-session and dotenv. Git and GitHub track development. No frontend framework or external design dependency is required.

## Run locally

These instructions assume Node.js/npm and a running MySQL server are installed. The course development environment used Node.js 24 and MySQL on port 3306. Run commands from `project-prism-final/`.

```bash
npm ci
cp .env.example .env  # Only if .env does not already exist
```

Set `DB_PASSWORD` to the local `prism_app` database user's password and `SESSION_SECRET` to a strong random value in `.env`. For example, generate a secret locally with `openssl rand -hex 32`. Never commit or share the populated `.env` file.

### Database setup

The final application reuses the `project_prism` database and the `accounts` table from earlier course assignments. On the existing course installation, run `database/projects.sql` once as a MySQL administrator if the projects table has not yet been created. It creates the marketplace table and grants the application the required project permissions.

On a fresh local database, first create the prerequisites as a MySQL administrator (choose your own password; do not store it in the repository):

```sql
CREATE DATABASE IF NOT EXISTS project_prism;
USE project_prism;

CREATE TABLE IF NOT EXISTS accounts (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Only create this account if it does not already exist.
CREATE USER 'prism_app'@'localhost' IDENTIFIED BY 'REPLACE_WITH_YOUR_OWN_PASSWORD';
GRANT SELECT, INSERT ON project_prism.accounts TO 'prism_app'@'localhost';
```

Replace the example password before running the CREATE USER statement. If the user already exists, skip that statement and use its existing credentials. The legacy `users` table is preserved in the course database but is not required by the final marketplace. Do not recreate or drop existing tables.

From Terminal, run the provided SQL file as an administrator. The executable may be on PATH or installed at `/usr/local/mysql/bin/mysql` on macOS.

```bash
mysql -u root -p < database/projects.sql
node auth-server.js
```

Open http://localhost:3001/ in a browser. Register a development account and log in. The server listens locally on 127.0.0.1:3001.

## Application pages

| Page | Route | Access |
|---|---|---|
| Home | `/` | Public |
| About Us | `/about_us.html` | Public |
| Login | `/login.html` | Public |
| Registration | `/register.html` | Public |
| Dashboard | `/profile` | Authenticated |
| Browse Projects | `/projects` | Authenticated |
| Create Project | `/projects/create` | Authenticated |
| Edit Project | `/projects/:id/edit` | Project owner |

## API and database design

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/session` | Retrieve authenticated username and user ID |
| GET | `/api/projects` | List all projects |
| GET | `/api/projects?mine=1` | List the current user's projects |
| GET | `/api/projects/:id` | Retrieve a project |
| POST | `/api/projects` | Create a project |
| PUT | `/api/projects/:id` | Update an owned project |
| DELETE | `/api/projects/:id` | Delete an owned project |

The `projects.user_id` foreign key references `accounts.id`. Each account may own multiple projects. The database stores the title, service category, description, location, budget, project date and timestamps. The dashboard filters by the authenticated account ID; the marketplace displays all projects to authenticated members.

The backend uses parameterized queries, validates project input, checks ownership for edits/deletions, and serves private HTML only through protected routes. Unauthenticated API requests return HTTP 401. Non-owner edits/deletions are rejected. The browser uses `textContent` for dynamically rendered user data, and `localStorage` stores only the theme preference.

## Project structure

```text
project-prism-final/
    auth-server.js
    package.json
    package-lock.json
    .env.example
    .gitignore
    database/
        projects.sql
    private/
        dashboard.html
        projects.html
        create_project.html
        edit_project.html
    public/
        home.html
        about_us.html
        login.html
        register.html
        about_us.css
        projects.css
        prism.css
        theme.js
        session.js
        projects.js
        images/
    DEBUGGING_LOG.md
    README.md
```

## Verification

The developer reported successful local installation, database setup, CRUD tests, access-control tests, and verification of the visual update. Repeat the following when preparing a release or demonstration:

- Register, log in, verify the displayed username, and log out.
- Create a project; view it in the dashboard and marketplace; refresh to verify persistence.
- Edit the project and verify the changed values. Delete it and verify it stays deleted after refreshing.
- Confirm guests are redirected from private pages and receive HTTP 401 for project API requests.
- Confirm another authenticated user cannot edit or delete a project they do not own.
- Verify theme persistence and responsive layout.

## Scope and limitations

This is a local classroom MVP, not a production marketplace. It does not implement creator portfolios, payments, booking, messaging or image uploads. It uses Express's in-memory session store, so sessions end when the server restarts. The session cookie has no explicit expiration; browser session restoration may preserve it after reopening the browser. Local development uses HTTP. Before public deployment, add HTTPS, durable session storage, stronger abuse protection, a full security/privacy review, and a production database configuration. No public hosting or legal/business launch is claimed.

See `DEBUGGING_LOG.md` for engineering issues, resolutions and lessons learned.
