(() => {
  const API_BASE_URL = "https://christmas-play.onrender.com";

  const form = document.querySelector("#game-form");
  const countInput = document.querySelector("#player-count");
  const playerList = document.querySelector("#player-list");
  const countLabel = document.querySelector("#players-count-label");
  const addPlayerButton = document.querySelector("#add-player");
  const exchangeDate = document.querySelector("#exchange-date");
  const formMessage = document.querySelector("#form-message");
  const submitButton = form?.querySelector('button[type="submit"]');

  if (
    !(form instanceof HTMLFormElement) ||
    !(countInput instanceof HTMLInputElement) ||
    !(playerList instanceof HTMLOListElement) ||
    !(countLabel instanceof HTMLElement) ||
    !(addPlayerButton instanceof HTMLButtonElement) ||
    !(exchangeDate instanceof HTMLInputElement) ||
    !(formMessage instanceof HTMLElement) ||
    !(submitButton instanceof HTMLButtonElement)
  ) {
    return;
  }

  const minimumPlayers = Number(countInput.min);
  const maximumPlayers = Number(countInput.max);

  let nextPlayerId = 0;

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function createPlayerCard() {
    const id = nextPlayerId++;
    const item = document.createElement("li");

    item.className = "player-card";
    item.dataset.playerId = String(id);

    item.innerHTML = `
      <div class="player-card-heading">
        <span class="player-number"></span>
        <button class="player-remove" type="button">Remove</button>
      </div>

      <div class="player-fields">
        <div class="form-field">
          <label for="player-name-${id}">
            Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="player-name-${id}"
            type="text"
            maxlength="80"
            autocomplete="name"
            required
          />
        </div>

        <div class="form-field">
          <label for="player-email-${id}">
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="player-email-${id}"
            type="email"
            autocomplete="email"
            required
          />
        </div>
      </div>
    `;

    return item;
  }

  function updatePlayerLabels() {
    const cards = Array.from(playerList.children);

    cards.forEach((card, index) => {
      const item = card;
      const number = String(index + 1).padStart(2, "0");

      const nameInput = item.querySelector('input[type="text"]');
      const emailInput = item.querySelector('input[type="email"]');

      const nameLabel = item.querySelector(
        'label[for^="player-name-"]'
      );

      const emailLabel = item.querySelector(
        'label[for^="player-email-"]'
      );

      const removeButton = item.querySelector(".player-remove");
      const playerId = item.dataset.playerId;

      item.querySelector(".player-number").textContent =
        `Player ${number}`;

      nameInput.id = `player-name-${playerId}`;
      nameInput.name = `players[${index}][name]`;
      nameLabel.htmlFor = nameInput.id;

      emailInput.id = `player-email-${playerId}`;
      emailInput.name = `players[${index}][email]`;
      emailLabel.htmlFor = emailInput.id;

      removeButton.setAttribute(
        "aria-label",
        `Remove player ${index + 1}`
      );

      removeButton.disabled = cards.length <= minimumPlayers;
    });

    const playerCount = cards.length;

    countInput.value = String(playerCount);

    countLabel.textContent =
      `${playerCount} ${playerCount === 1 ? "player" : "players"}`;

    addPlayerButton.disabled = playerCount >= maximumPlayers;

    addPlayerButton.setAttribute(
      "aria-disabled",
      String(playerCount >= maximumPlayers)
    );
  }

  function resizePlayerList(targetCount) {
    while (playerList.children.length < targetCount) {
      playerList.append(createPlayerCard());
    }

    while (playerList.children.length > targetCount) {
      playerList.lastElementChild.remove();
    }

    updatePlayerLabels();
  }

  function setDateMinimum() {
    exchangeDate.min = localDateString(new Date());
  }

  function showError(message) {
    formMessage.classList.remove("is-success");
    formMessage.classList.add("is-error");
    formMessage.textContent = message;
  }

  function showSuccess(message) {
    formMessage.classList.remove("is-error");
    formMessage.classList.add("is-success");
    formMessage.textContent = message;
  }

  async function readResponse(response) {
    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error("The server returned an unreadable response.");
    }

    if (!response.ok) {
      const details = Array.isArray(result?.details)
        ? result.details
            .filter((detail) => typeof detail?.message === "string")
            .map((detail) => detail.message)
            .join(" ")
        : "";

      const message = [
        result?.error,
        result?.message,
        details,
      ]
        .filter(Boolean)
        .join(" ");

      throw new Error(
        message || `Request failed with status ${response.status}.`
      );
    }

    return result;
  }

  countInput.addEventListener("input", () => {
    const playerCount = countInput.valueAsNumber;

    if (
      Number.isInteger(playerCount) &&
      playerCount >= minimumPlayers &&
      playerCount <= maximumPlayers
    ) {
      resizePlayerList(playerCount);
    }
  });

  addPlayerButton.addEventListener("click", () => {
    if (playerList.children.length < maximumPlayers) {
      resizePlayerList(playerList.children.length + 1);

      playerList.lastElementChild
        .querySelector('input[type="text"]')
        .focus();
    }
  });

  playerList.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const removeButton = target.closest(".player-remove");

    if (
      !removeButton ||
      playerList.children.length <= minimumPlayers
    ) {
      return;
    }

    removeButton.closest(".player-card").remove();
    updatePlayerLabels();
  });

  playerList.addEventListener("input", () => {
    formMessage.textContent = "";
  });

  form.addEventListener("input", () => {
    formMessage.textContent = "";
  });

  // Create game and automatically generate assignments
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) {
      return;
    }

    // Get logged-in user's token
    const token = localStorage.getItem("christmasPlayToken");

    if (!token) {
      alert("Please login before creating a game.");
      window.location.href = "login.html";
      return;
    }

    const players = Array.from(
      playerList.children,
      (card) => ({
        name: card.querySelector('input[type="text"]').value.trim(),
        email: card.querySelector('input[type="email"]').value.trim(),
      })
    );

    const budgetInput = form.querySelector("#gift-budget");

    const payload = {
      name: form.querySelector("#game-name").value.trim(),
      players,
      exchangeDate: exchangeDate.value,
      giftBudget:
        budgetInput.value === ""
          ? null
          : Number(budgetInput.value),
    };

    formMessage.classList.remove("is-error", "is-success");
    formMessage.textContent = "Creating your game...";

    submitButton.disabled = true;

    try {
      // STEP 1: Create game with authentication
      const createResponse = await fetch(
        `${API_BASE_URL}/api/games`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const createResult = await readResponse(createResponse);

      const gameCode = createResult?.game?.gameCode;

      if (!gameCode) {
        throw new Error(
          "Game was created, but the game code was not received."
        );
      }

      formMessage.textContent =
        `Game created! Code: ${gameCode}. Generating assignments and sending emails...`;

      // STEP 2: Generate assignments and send emails
      const assignResponse = await fetch(
        `${API_BASE_URL}/api/games/${encodeURIComponent(gameCode)}/assign`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const assignResult = await readResponse(assignResponse);

      // STEP 3: Display success message
      showSuccess(
        `🎄 Game created successfully! ` +
        `Game Code: ${gameCode}. ` +
        `${assignResult.message} ` +
        `Emails sent: ${assignResult.emailsSent}.`
      );

      // STEP 4: Redirect to dashboard
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 3000);

    } catch (error) {
      console.error("Game creation error:", error);

      showError(
        error instanceof TypeError
          ? "Could not connect to the backend. Please check whether the server is running."
          : error.message
      );
    } finally {
      submitButton.disabled = false;
    }
  });

  setDateMinimum();

  resizePlayerList(Number(countInput.value));
})();