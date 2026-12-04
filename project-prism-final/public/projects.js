// Project Prism - marketplace functionality

// Display a message without inserting untrusted HTML
function showMessage(message, isError = false) {

    const element = document.getElementById("project-message");

    if (element) {
        element.textContent = message;
        element.classList.toggle("error-message", isError);
    }

}

// Send a request to the authenticated project API
async function requestProject(url, options = {}) {

    const response = await fetch(url, { cache: "no-store", ...options });

    if (response.status === 401) {
        window.location.replace("/login.html");
        throw new Error("Please log in again.");
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "The project request failed.");
    }

    return data;

}

// Create text elements safely
function createTextElement(tag, text, className = "") {

    const element = document.createElement(tag);
    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;

}

// Display a project as a card
function createProjectCard(project, userId, reloadProjects) {

    const card = document.createElement("article");
    card.className = "project-card";

    const money = Number(project.budget).toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    });

    card.append(
        createTextElement("p", project.category, "project-category"),
        createTextElement("h3", project.title),
        createTextElement("p", project.description, "project-description"),
        createTextElement("p", `Location: ${project.location}`),
        createTextElement("p", `Project date: ${project.project_date}`),
        createTextElement("p", `Budget: ${money}`, "project-budget"),
        createTextElement("p", `Posted by: ${project.username}`)
    );

    // Only the owner sees editing controls
    if (Number(project.user_id) === userId) {

        const actions = document.createElement("div");
        actions.className = "project-actions";

        const editLink = createTextElement("a", "Edit Project", "project-button");
        editLink.href = `/projects/${project.id}/edit`;

        const deleteButton = createTextElement("button", "Delete Project", "project-button delete-button");
        deleteButton.type = "button";

        // DELETE: Confirm removal before sending the request
        deleteButton.addEventListener("click", async () => {

            if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) {
                return;
            }

            deleteButton.disabled = true;

            try {

                await requestProject(`/api/projects/${project.id}`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({})
                });

                await reloadProjects();
                showMessage("Project deleted successfully.");

            } catch (error) {

                showMessage(error.message, true);
                deleteButton.disabled = false;

            }

        });

        actions.append(editLink, deleteButton);
        card.append(actions);

    }

    return card;

}

// READ: Retrieve project records from MySQL through the API
async function loadProjects(user) {

    const list = document.getElementById("project-list");
    const myProjects = list.dataset.scope === "mine";
    const url = myProjects ? "/api/projects?mine=1" : "/api/projects";

    const projects = await requestProject(url);

    list.replaceChildren();

    if (projects.length === 0) {
        list.append(createTextElement("p", myProjects ?
            "You have not posted any projects yet." : "No creative projects are available yet."));
    }

    for (const project of projects) {
        list.append(createProjectCard(project, user.userId, () => loadProjects(user)));
    }

    const count = document.getElementById("project-count");

    if (count) {
        count.textContent = projects.length;
    }

}

// Get the project ID from the protected edit page URL
function getEditId() {

    const match = window.location.pathname.match(/^\/projects\/(\d+)\/edit\/?$/);
    return match ? match[1] : null;

}

// CREATE and UPDATE: Set up a project form
async function setupProjectForm(user) {

    const form = document.getElementById("project-form");
    const submitButton = form.querySelector('button[type="submit"]');
    const editing = form.dataset.mode === "edit";
    const id = editing ? getEditId() : null;

    // Load existing values before editing
    if (editing) {

        if (!id) {
            throw new Error("Invalid project address.");
        }

        const project = await requestProject(`/api/projects/${id}`);

        if (Number(project.user_id) !== user.userId) {
            throw new Error("You do not own this project.");
        }

        for (const field of ["title", "category", "description", "location", "budget", "project_date"]) {
            form.elements.namedItem(field).value = project[field];
        }

    }

    // Submit the complete form to the appropriate API endpoint
    form.addEventListener("submit", async (event) => {

        event.preventDefault();
        submitButton.disabled = true;
        showMessage("Saving project...");

        try {

            const project = Object.fromEntries(new FormData(form).entries());

            await requestProject(editing ? `/api/projects/${id}` : "/api/projects", {
                method: editing ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(project)
            });

            window.location.href = `/profile?result=${editing ? "updated" : "created"}`;

        } catch (error) {

            showMessage(error.message, true);
            submitButton.disabled = false;

        }

    });

    // Enable the form only after session and edit data are ready
    submitButton.disabled = false;

}

// Initialize the appropriate protected page
async function initializeProjects() {

    try {

        const user = await userSession;

        if (!user) {
            return;
        }

        if (document.getElementById("project-list")) {

            await loadProjects(user);

            const result = new URLSearchParams(window.location.search).get("result");

            if (result === "created" || result === "updated") {
                showMessage(`Project ${result} successfully.`);
                window.history.replaceState(null, "", window.location.pathname);
            }

        }

        if (document.getElementById("project-form")) {
            await setupProjectForm(user);
        }

    } catch (error) {

        showMessage(error.message, true);
        console.error("Project error:", error);

    }

}

initializeProjects();

// Recheck protected access if a page is restored from browser history
window.addEventListener("pageshow", (event) => {

    if (event.persisted) {
        window.location.reload();
    }

});
