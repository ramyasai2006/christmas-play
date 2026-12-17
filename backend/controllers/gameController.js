const { randomBytes } = require("node:crypto");
const Game = require("../models/Game");
const transporter = require("../config/email");

// Generate unique game code
function generateGameCode() {
  return randomBytes(8).toString("hex").toUpperCase();
}

function isDuplicateGameCode(error) {
  return error.code === 11000 && error.keyPattern?.gameCode;
}

// Generate Secret Santa assignments
function generateAssignments(players) {
  let shuffledPlayers;

  do {
    shuffledPlayers = [...players];

    for (let i = shuffledPlayers.length - 1; i > 0; i--) {
      const j = randomBytes(4).readUInt32BE(0) % (i + 1);

      [shuffledPlayers[i], shuffledPlayers[j]] = [
        shuffledPlayers[j],
        shuffledPlayers[i],
      ];
    }
  } while (
    players.some(
      (player, index) =>
        player.email.toLowerCase() ===
        shuffledPlayers[index].email.toLowerCase()
    )
  );

  return players.map((player, index) => ({
    giverEmail: player.email,
    recipientEmail: shuffledPlayers[index].email,
    emailSent: false,
  }));
}

// Escape HTML content
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

// Send Secret Santa email
async function sendSecretSantaEmail(game, assignment) {
  const giver = game.players.find(
    (player) =>
      player.email.toLowerCase() ===
      assignment.giverEmail.toLowerCase()
  );

  const recipient = game.players.find(
    (player) =>
      player.email.toLowerCase() ===
      assignment.recipientEmail.toLowerCase()
  );

  if (!giver || !recipient) {
    throw new Error("Player details not found.");
  }

  const exchangeDate = new Date(game.exchangeDate).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }
  );

  const giverName = escapeHtml(giver.name);
  const recipientName = escapeHtml(recipient.name);
  const gameName = escapeHtml(game.name);
  const gameCode = escapeHtml(game.gameCode);

  await transporter.sendMail({
    from: `"Christmas Play 🎄" <${process.env.EMAIL_USER}>`,
    to: giver.email,
    subject: "🎅 Your Secret Santa Surprise Awaits!",

    text: `
Merry Christmas, ${giver.name}!

Welcome to Christmas Play!

Game Name: ${game.name}
Game Code: ${game.gameCode}

Your Secret Santa recipient is ${recipient.name}.

Exchange Date: ${exchangeDate}
Gift Budget: ₹${game.giftBudget ?? "Not specified"}

Keep your assignment secret!

Wishing you a joyful Christmas!
    `,

    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #fffaf0;">

        <h1 style="color: #b22222;">
          🎄 Merry Christmas, ${giverName}!
        </h1>

        <p>Welcome to <strong>${gameName}</strong>!</p>

        <div style="background-color: #e8f5e9; padding: 15px; border-radius: 8px;">

          <p>
            <strong>Game Name:</strong> ${gameName}
          </p>

          <p>
            <strong>Game Code:</strong> ${gameCode}
          </p>

        </div>

        <p>Your Secret Santa recipient is:</p>

        <h2 style="color: #228b22;">
          🎁 ${recipientName}
        </h2>

        <p>
          <strong>Exchange Date:</strong> ${exchangeDate}
        </p>

        <p>
          <strong>Gift Budget:</strong>
          ₹${game.giftBudget ?? "Not specified"}
        </p>

        <p>Remember to keep your assignment a secret!</p>

        <h3 style="color: #b22222;">
          Wishing you a joyful Christmas! ❤️
        </h3>

      </div>
    `,
  });
}

// Create Game
async function createGame(request, response, next) {
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const game = await Game.create({
          ...request.validatedGame,
          gameCode: generateGameCode(),
          createdBy: request.user.userId,
        });

        return response.status(201).json({
          message: "Game created successfully.",
          game: {
            id: game.id,
            name: game.name,
            gameCode: game.gameCode,
            exchangeDate: game.exchangeDate,
            giftBudget: game.giftBudget,
            status: game.status,
            createdAt: game.createdAt,
            playerCount: game.players.length,
          },
        });
      } catch (error) {
        if (isDuplicateGameCode(error) && attempt < 2) {
          continue;
        }

        throw error;
      }
    }

    return response.status(503).json({
      error: "Could not generate a unique game code.",
    });
  } catch (error) {
    next(error);
  }
}

// Assign Secret Santa and send emails
async function assignSecretSanta(request, response, next) {
  try {
    const gameCode = String(request.params.gameCode || "")
      .trim()
      .toUpperCase();

    const game = await Game.findOne({
      gameCode,
      createdBy: request.user.userId,
    });

    if (!game) {
      return response.status(404).json({
        error: "Game not found or access denied.",
      });
    }

    if (!game.players || game.players.length < 2) {
      return response.status(400).json({
        error: "At least two players are required.",
      });
    }

    if (game.status === "pending") {
      game.assignments = generateAssignments(game.players);
      game.status = "assigned";

      await game.save();
    } else if (game.status !== "assigned") {
      return response.status(409).json({
        error: "This game is not available for assignment emails.",
      });
    }

    let emailsSent = 0;
    let emailsFailed = 0;

    for (const assignment of game.assignments) {
      if (assignment.emailSent) continue;

      try {
        await sendSecretSantaEmail(game, assignment);

        assignment.emailSent = true;
        await game.save();

        emailsSent += 1;
      } catch (emailError) {
        emailsFailed += 1;

        console.error(
          `Email failed for ${assignment.giverEmail}:`,
          emailError.message
        );

        break;
      }
    }

    const pendingEmails = game.assignments.filter(
      (assignment) => !assignment.emailSent
    ).length;

    if (pendingEmails > 0) {
      return response.status(502).json({
        message: "Assignments generated, but some emails are still pending.",
        gameCode: game.gameCode,
        status: game.status,
        emailsSent,
        emailsFailed,
        pendingEmails,
      });
    }

    return response.status(200).json({
      message:
        "Secret Santa assignments generated and emails sent successfully!",
      gameCode: game.gameCode,
      status: game.status,
      assignedCount: game.assignments.length,
      emailsSent,
      pendingEmails: 0,
    });
  } catch (error) {
    next(error);
  }
}

// GET User Dashboard Games
async function getGames(request, response, next) {
  try {
    const search = String(request.query.search || "").trim();
    const status = String(request.query.status || "").trim();

    const ownerFilter = {
      createdBy: request.user.userId,
    };

    const filter = { ...ownerFilter };

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { gameCode: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const allowedStatuses = [
      "pending",
      "assigned",
      "in_progress",
      "completed",
    ];

    if (status && allowedStatuses.includes(status)) {
      filter.status = status;
    }

    const [
      games,
      totalGames,
      activeGames,
      completedGames,
      pendingGames,
      playerStats,
    ] = await Promise.all([
      Game.find(filter)
        .select(
          "name gameCode exchangeDate giftBudget status createdAt players assignments"
        )
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),

      Game.countDocuments(ownerFilter),

      Game.countDocuments({
        ...ownerFilter,
        status: { $in: ["assigned", "in_progress"] },
      }),

      Game.countDocuments({
        ...ownerFilter,
        status: "completed",
      }),

      Game.countDocuments({
        ...ownerFilter,
        status: "pending",
      }),

      Game.aggregate([
        { $match: ownerFilter },
        {
          $group: {
            _id: null,
            totalPlayers: { $sum: { $size: "$players" } },
          },
        },
      ]),
    ]);

    const totalPlayers =
      playerStats.length > 0 ? playerStats[0].totalPlayers : 0;

    const formattedGames = games.map((game) => ({
      id: game._id,
      name: game.name,
      gameCode: game.gameCode,
      exchangeDate: game.exchangeDate,
      giftBudget: game.giftBudget,
      status: game.status,
      createdAt: game.createdAt,
      playerCount: game.players.length,
      emailsSent: game.assignments.filter(
        (assignment) => assignment.emailSent
      ).length,
    }));

    return response.status(200).json({
      message: "User dashboard data fetched successfully.",

      statistics: {
        totalGames,
        totalPlayers,
        activeGames,
        completedGames,
        pendingGames,
      },

      games: formattedGames,
    });
  } catch (error) {
    next(error);
  }
}

// VIEW GAME DETAILS
async function getGameDetails(request, response, next) {
  try {
    const gameCode = String(request.params.gameCode || "")
      .trim()
      .toUpperCase();

    // Only the game creator can view game details
    const game = await Game.findOne({
      gameCode,
      createdBy: request.user.userId,
    })
      .select("name gameCode players.name")
      .lean();

    if (!game) {
      return response.status(404).json({
        error: "Game not found or access denied.",
      });
    }

    const participants = game.players.map(
      (player) => player.name
    );

    return response.status(200).json({
      message: "Game details fetched successfully.",

      game: {
        gameName: game.name,
        gameCode: game.gameCode,
        totalParticipants: participants.length,
        participants,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createGame,
  assignSecretSanta,
  getGames,
  getGameDetails,
};