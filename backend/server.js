const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = require("./app");
const connectDatabase = require("./config/database");
const Game = require("./models/Game");
const {
  startReminderScheduler,
} = require("./services/reminderService");

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();
  await Game.init();

  // Start automatic email reminders
  startReminderScheduler();

  app.listen(port, () => {
    console.log(`Christmas Play API is listening on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error("Could not start the Christmas Play API:", error.message);
  process.exitCode = 1;
});