const express = require("express");

const {
  createGame,
  assignSecretSanta,
  getGames,
  getGameDetails,
} = require("../controllers/gameController");

const { validateGame } = require("../middleware/validateGame");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Login required to create a game
router.post("/", authMiddleware, validateGame, createGame);

// Assign Secret Santa
router.post("/:gameCode/assign", authMiddleware, assignSecretSanta);

// Login required to view games
router.get("/", authMiddleware, getGames);

// View Game Details
router.get("/:gameCode/details", authMiddleware, getGameDetails);

module.exports = router;