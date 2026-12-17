const API_BASE_URL = "https://christmas-play.onrender.com";

// Check login
const token = localStorage.getItem("christmasPlayToken");
const storedUser = localStorage.getItem("christmasPlayUser");

if (!token || !storedUser) {
    localStorage.removeItem("christmasPlayToken");
    localStorage.removeItem("christmasPlayUser");
    window.location.href = "login.html";
    throw new Error("Please login to access your dashboard.");
}

let currentUser;

try {
    currentUser = JSON.parse(storedUser);
} catch {
    localStorage.removeItem("christmasPlayToken");
    localStorage.removeItem("christmasPlayUser");
    window.location.href = "login.html";
    throw new Error("Invalid login session.");
}

// DOM Elements
const totalGamesElement = document.getElementById("totalGames");
const totalPlayersElement = document.getElementById("totalPlayers");
const activeGamesElement = document.getElementById("activeGames");
const completedGamesElement = document.getElementById("completedGames");

const gamesTableBody = document.getElementById("gamesTableBody");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const searchBtn = document.getElementById("searchBtn");
const messageElement = document.getElementById("message");

// Format date
function formatDate(dateValue) {
    if (!dateValue) return "Not specified";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });
}

// Format budget
function formatBudget(budget) {
    if (budget === null || budget === undefined) {
        return "Not specified";
    }

    return `₹${Number(budget).toLocaleString("en-IN")}`;
}

// Get status label
function getStatusLabel(status) {
    const labels = {
        pending: "Pending",
        assigned: "Assigned",
        in_progress: "In Progress",
        completed: "Completed"
    };

    return labels[status] || status;
}

// Update statistics
function updateStatistics(statistics) {
    totalGamesElement.textContent = statistics.totalGames ?? 0;
    totalPlayersElement.textContent = statistics.totalPlayers ?? 0;
    activeGamesElement.textContent = statistics.activeGames ?? 0;
    completedGamesElement.textContent = statistics.completedGames ?? 0;
}

// Display games
function displayGames(games) {
    gamesTableBody.innerHTML = "";

    if (!games || games.length === 0) {
        gamesTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    No games found. Create your first Secret Santa game!
                </td>
            </tr>
        `;
        return;
    }

    games.forEach((game) => {
        const row = document.createElement("tr");

        const values = [
            game.name,
            game.gameCode,
            formatDate(game.exchangeDate),
            game.playerCount,
            `${game.emailsSent ?? 0} / ${game.playerCount}`,
            formatBudget(game.giftBudget),
            getStatusLabel(game.status)
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        gamesTableBody.appendChild(row);
    });
}

// Fetch dashboard data
async function loadDashboard() {
    try {
        messageElement.textContent = "";

        gamesTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    Loading your games...
                </td>
            </tr>
        `;

        const search = searchInput.value.trim();
        const status = statusFilter.value;

        const params = new URLSearchParams();

        if (search) {
            params.append("search", search);
        }

        if (status) {
            params.append("status", status);
        }

        const queryString = params.toString();

        const apiUrl = queryString
            ? `${API_BASE_URL}/api/games?${queryString}`
            : `${API_BASE_URL}/api/games`;

        const response = await fetch(apiUrl, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("christmasPlayToken");
            localStorage.removeItem("christmasPlayUser");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(
                result.error ||
                result.message ||
                "Unable to load dashboard data."
            );
        }

        updateStatistics(result.statistics);
        displayGames(result.games);

    } catch (error) {
        console.error("Dashboard error:", error);

        gamesTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    Unable to load games.
                </td>
            </tr>
        `;

        messageElement.textContent =
            error.message || "Something went wrong.";
    }
}

// Search button
searchBtn.addEventListener("click", loadDashboard);

// Search when Enter is pressed
searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        loadDashboard();
    }
});

// Filter by status
statusFilter.addEventListener("change", loadDashboard);

// Initial dashboard loading
loadDashboard();