const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
}

function validateGameInput(body) {
  const errors = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { errors: [{ field: "body", message: "A JSON object is required." }] };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    errors.push({ field: "name", message: "Game name is required." });
  } else if (name.length > 80) {
    errors.push({ field: "name", message: "Game name must be 80 characters or fewer." });
  }

  const players = [];
  const seenEmails = new Set();
  if (!Array.isArray(body.players)) {
    errors.push({ field: "players", message: "Players must be provided as a list." });
  } else {
    if (body.players.length < 2 || body.players.length > 50) {
      errors.push({ field: "players", message: "A game must have between 2 and 50 players." });
    }

    body.players.forEach((player, index) => {
      const field = `players[${index}]`;
      if (!player || typeof player !== "object" || Array.isArray(player)) {
        errors.push({ field, message: "Each player must include a name and email." });
        return;
      }

      const playerName = typeof player.name === "string" ? player.name.trim() : "";
      const email =
        typeof player.email === "string" ? player.email.trim().toLowerCase() : "";

      if (!playerName) {
        errors.push({ field: `${field}.name`, message: "Player name is required." });
      } else if (playerName.length > 80) {
        errors.push({
          field: `${field}.name`,
          message: "Player name must be 80 characters or fewer.",
        });
      }

      if (!email || email.length > 254 || !emailPattern.test(email)) {
        errors.push({ field: `${field}.email`, message: "Enter a valid email address." });
      } else if (seenEmails.has(email)) {
        errors.push({
          field: `${field}.email`,
          message: "Each player must have a unique email address.",
        });
      } else {
        seenEmails.add(email);
      }

      players.push({ name: playerName, email });
    });
  }

  if (!isValidDateOnly(body.exchangeDate)) {
    errors.push({
      field: "exchangeDate",
      message: "Enter a valid exchange date in YYYY-MM-DD format.",
    });
  } else if (body.exchangeDate < new Date().toISOString().slice(0, 10)) {
    errors.push({
      field: "exchangeDate",
      message: "Exchange date cannot be in the past.",
    });
  }

  let giftBudget = null;
  if (body.giftBudget !== undefined && body.giftBudget !== null && body.giftBudget !== "") {
    if (typeof body.giftBudget !== "number" || !Number.isFinite(body.giftBudget)) {
      errors.push({ field: "giftBudget", message: "Gift budget must be a valid number." });
    } else if (body.giftBudget < 0) {
      errors.push({ field: "giftBudget", message: "Gift budget cannot be negative." });
    } else {
      giftBudget = body.giftBudget;
    }
  }

  return {
    errors,
    value: {
      name,
      players,
      exchangeDate: isValidDateOnly(body.exchangeDate)
        ? new Date(`${body.exchangeDate}T00:00:00.000Z`)
        : null,
      giftBudget,
    },
  };
}

function validateGame(request, response, next) {
  const result = validateGameInput(request.body);
  if (result.errors.length > 0) {
    response.status(400).json({
      error: "Validation failed.",
      details: result.errors,
    });
    return;
  }

  request.validatedGame = result.value;
  next();
}

module.exports = { validateGame, validateGameInput };
