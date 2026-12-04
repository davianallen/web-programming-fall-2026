const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const path = require("path");
const session = require("express-session");
require("dotenv").config();

const app = express();
const PORT = 3001;

// Read HTML forms and JSON requests
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Verify that private configuration exists
if (!process.env.SESSION_SECRET || !process.env.DB_PASSWORD) {
    throw new Error("SESSION_SECRET or DB_PASSWORD is missing from .env");
}

// Configure browser-session authentication
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false // Local HTTP development only
    }
}));

// Serve public website files only
app.use(express.static(path.join(__dirname, "public")));

// Connect to the existing Project Prism database
const db = mysql.createPool({
    host: "127.0.0.1",
    user: "prism_app",
    password: process.env.DB_PASSWORD,
    database: "project_prism",
    port: 3306,
    dateStrings: true
});

// Test the database connection
db.query("SELECT 1")
    .then(() => {
        console.log("MySQL connection successful!");
    })
    .catch((err) => {
        console.error("MySQL connection failed:", err.code, err.message);
    });

// Home Page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "home.html"));
});

// Registration endpoint
app.post("/register", async (req, res) => {

    const { username, email, password } = req.body || {};

    if (typeof username !== "string" || typeof email !== "string" ||
        typeof password !== "string" || !username.trim() || !email.trim() ||
        !password || username.trim().length > 50 || email.trim().length > 255 ||
        Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).send("Please enter valid account information. Passwords must be no more than 72 bytes.");
    }

    try {

        // Hash the password before storing it
        const passwordHash = await bcrypt.hash(password, 12);

        const sql = `
            INSERT INTO accounts (username, email, password_hash)
            VALUES (?, ?, ?)
        `;

        await db.execute(sql, [username.trim(), email.trim(), passwordHash]);

        res.send(`
            <h2> You have successfully registered </h2>
            <a href="/login.html"> Go to Login </a>
        `);

    } catch (err) {

        if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).send(`
                <p> Username or email already exists. </p>
                <a href="/register.html"> Try again </a>
            `);
        }

        console.error("Registration error:", err.code);
        res.status(500).send("Registration failed.");

    }

});

// Login endpoint
app.post("/login", async (req, res) => {

    const { username, password } = req.body || {};

    const invalidMessage = `
        <h2> The login credentials were incorrect </h2>
        <a href="/login.html"> Back to Login </a>
    `;

    if (typeof username !== "string" || typeof password !== "string" ||
        !username.trim() || !password || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(401).send(invalidMessage);
    }

    try {

        // Retrieve the account ID as well as the username
        const sql = `
            SELECT id, username, password_hash
            FROM accounts
            WHERE username = ?
        `;

        const [results] = await db.execute(sql, [username.trim()]);

        if (results.length === 0) {
            return res.status(401).send(invalidMessage);
        }

        const validPassword = await bcrypt.compare(password, results[0].password_hash);

        if (!validPassword) {
            return res.status(401).send(invalidMessage);
        }

        // Create a fresh session after successful login
        req.session.regenerate((err) => {

            if (err) {
                return res.status(500).send("Session creation failed.");
            }

            // Store the authenticated identity on the server
            req.session.userId = results[0].id;
            req.session.username = results[0].username;

            req.session.save((saveErr) => {

                if (saveErr) {
                    return res.status(500).send("Session save failed.");
                }

                res.redirect("/profile");

            });

        });

    } catch (err) {

        console.error("Login error:", err.code);
        res.status(500).send("Login failed due to a server error.");

    }

});

// Check the authenticated session
function isLoggedIn(req) {
    return Number.isInteger(req.session.userId) && !!req.session.username;
}

// Protect HTML page routes
function requireLogin(req, res, next) {

    res.set("Cache-Control", "no-store");

    if (!isLoggedIn(req)) {
        return res.redirect("/login.html");
    }

    next();

}

// Protect JSON API routes
function requireApiLogin(req, res, next) {

    res.set("Cache-Control", "no-store");

    if (!isLoggedIn(req)) {
        return res.status(401).json({ error: "User is not authenticated." });
    }

    next();

}

// Accept project modifications only as JSON from the application origin
function requireJson(req, res, next) {

    const origin = req.get("Origin");
    const expectedOrigin = `${req.protocol}://${req.get("Host")}`;

    if (origin && origin !== expectedOrigin) {
        return res.status(403).json({ error: "Cross-origin requests are not allowed." });
    }

    if (!req.is("application/json")) {
        return res.status(415).json({ error: "JSON request body required." });
    }

    next();

}

// Dashboard Page
app.get("/profile", requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, "private", "dashboard.html"));
});

// Browse Projects Page
app.get("/projects", requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, "private", "projects.html"));
});

// Create Project Page
app.get("/projects/create", requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, "private", "create_project.html"));
});

// Validate numeric project identifiers
function getProjectId(value) {

    if (!/^\d+$/.test(value)) {
        return null;
    }

    const id = Number(value);

    return Number.isSafeInteger(id) && id > 0 && id <= 2147483647 ? id : null;

}

// Edit Project Page - only the owner can open it
app.get("/projects/:id/edit", requireLogin, async (req, res) => {

    const id = getProjectId(req.params.id);

    if (id === null) {
        return res.status(404).send("Project not found.");
    }

    const [rows] = await db.execute(
        "SELECT id FROM projects WHERE id = ? AND user_id = ?",
        [id, req.session.userId]
    );

    if (rows.length === 0) {
        return res.status(404).send("Project not found or you do not own it.");
    }

    res.sendFile(path.join(__dirname, "private", "edit_project.html"));

});

// Session API
app.get("/api/session", requireApiLogin, (req, res) => {

    res.json({
        username: req.session.username,
        userId: req.session.userId
    });

});

// Validate all project information on the server
function validateProject(body) {

    const { title, category, description, location, budget, project_date } = body || {};
    const categories = ["Photography", "Videography", "Photography & Videography"];

    if (typeof title !== "string" || !title.trim() || title.trim().length > 120 ||
        typeof description !== "string" || !description.trim() || description.trim().length > 2000 ||
        typeof location !== "string" || !location.trim() || location.trim().length > 120 ||
        !categories.includes(category)) {
        return { error: "Please enter a valid title, category, description and location." };
    }

    // Keep monetary input as a decimal string for MySQL
    if (typeof budget !== "string" || !/^\d{1,8}(\.\d{1,2})?$/.test(budget.trim())) {
        return { error: "Enter a budget from 0 to 99999999.99, with up to two decimal places." };
    }

    // Check that the date is a valid calendar date
    if (typeof project_date !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(project_date)) {
        return { error: "Please enter a valid project date." };
    }

    const date = new Date(`${project_date}T00:00:00Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== project_date) {
        return { error: "Please enter a valid project date." };
    }

    return {
        values: [title.trim(), category, description.trim(), location.trim(), budget.trim(), project_date]
    };

}

// READ: Retrieve all projects or only the current user's projects
app.get("/api/projects", requireApiLogin, async (req, res) => {

    let sql = `
        SELECT p.id, p.user_id, p.title, p.category, p.description,
               p.location, p.budget, p.project_date, p.created_at,
               a.username
        FROM projects AS p
        JOIN accounts AS a ON p.user_id = a.id
    `;

    const values = [];

    if (req.query.mine === "1") {
        sql += " WHERE p.user_id = ?";
        values.push(req.session.userId);
    }

    sql += " ORDER BY p.created_at DESC, p.id DESC";

    const [projects] = await db.execute(sql, values);

    res.json(projects);

});

// READ: Retrieve one project
app.get("/api/projects/:id", requireApiLogin, async (req, res) => {

    const id = getProjectId(req.params.id);

    if (id === null) {
        return res.status(404).json({ error: "Project not found." });
    }

    const [rows] = await db.execute(`
        SELECT p.id, p.user_id, p.title, p.category, p.description,
               p.location, p.budget, p.project_date, a.username
        FROM projects AS p
        JOIN accounts AS a ON p.user_id = a.id
        WHERE p.id = ?
    `, [id]);

    if (rows.length === 0) {
        return res.status(404).json({ error: "Project not found." });
    }

    res.json(rows[0]);

});

// CREATE: Insert a new project owned by the authenticated account
app.post("/api/projects", requireApiLogin, requireJson, async (req, res) => {

    const project = validateProject(req.body);

    if (project.error) {
        return res.status(400).json({ error: project.error });
    }

    const sql = `
        INSERT INTO projects
            (user_id, title, category, description, location, budget, project_date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db.execute(sql, [req.session.userId, ...project.values]);

    res.status(201).json({ id: result.insertId, message: "Project created successfully." });

});

// UPDATE: Change an existing project only if the account owns it
app.put("/api/projects/:id", requireApiLogin, requireJson, async (req, res) => {

    const id = getProjectId(req.params.id);

    if (id === null) {
        return res.status(404).json({ error: "Project not found." });
    }

    const project = validateProject(req.body);

    if (project.error) {
        return res.status(400).json({ error: project.error });
    }

    const sql = `
        UPDATE projects
        SET title = ?, category = ?, description = ?, location = ?,
            budget = ?, project_date = ?
        WHERE id = ? AND user_id = ?
    `;

    const [result] = await db.execute(sql, [...project.values, id, req.session.userId]);

    // Check ownership if no row was affected (including an unchanged submission)
    if (result.affectedRows === 0) {

        const [rows] = await db.execute(
            "SELECT id FROM projects WHERE id = ? AND user_id = ?",
            [id, req.session.userId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: "Project not found or you do not own it." });
        }

    }

    res.json({ message: "Project updated successfully." });

});

// DELETE: Remove a project only if the account owns it
app.delete("/api/projects/:id", requireApiLogin, requireJson, async (req, res) => {

    const id = getProjectId(req.params.id);

    if (id === null) {
        return res.status(404).json({ error: "Project not found." });
    }

    const [result] = await db.execute(
        "DELETE FROM projects WHERE id = ? AND user_id = ?",
        [id, req.session.userId]
    );

    if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Project not found or you do not own it." });
    }

    res.json({ message: "Project deleted successfully." });

});

// Logout endpoint - retain the link used in the previous assignment
app.get("/logout", (req, res) => {

    res.set("Cache-Control", "no-store");

    req.session.destroy((err) => {

        if (err) {
            return res.status(500).send("Logout failed.");
        }

        res.clearCookie("connect.sid", { path: "/" });
        res.redirect("/login.html");

    });

});

// Handle unexpected request or database errors
app.use((err, req, res, next) => {

    console.error("Request error:", err.code || err.type || err.name);

    if (res.headersSent) {
        return next(err);
    }

    const status = err.status === 400 ? 400 : err.status === 413 ? 413 : 500;
    const message = status === 500 ? "An unexpected server error occurred." : "Invalid request.";

    if (req.path.startsWith("/api/")) {
        return res.status(status).json({ error: message });
    }

    res.status(status).send(message);

});

// Start the local development server
app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
