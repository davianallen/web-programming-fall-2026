// Retrieve the authenticated user's session
async function loadUserSession() {

    const usernameElement = document.getElementById("username-display");

    try {

        const response = await fetch("/api/session", { cache: "no-store" });

        if (response.status === 401) {
            window.location.replace("/login.html");
            return null;
        }

        if (!response.ok) {
            throw new Error("Unable to retrieve user session.");
        }

        const user = await response.json();

        if (usernameElement) {
            usernameElement.textContent = user.username;
        }

        return user;

    } catch (error) {

        console.error("Session error:", error);

        if (usernameElement) {
            usernameElement.textContent = "Unavailable";
        }

        throw error;

    }

}

// Load the session once and share it with the project script
const userSession = loadUserSession();
userSession.catch(() => {});
