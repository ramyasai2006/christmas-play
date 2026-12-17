const cors = require("cors");
const express = require("express");
const gameRoutes = require("./routes/gameRoutes");
const authRoutes = require("./routes/authRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const defaultOrigins = [
  "http://localhost:8000",
  "http://127.0.0.1:8000",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
];
const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = [...new Set([...defaultOrigins, ...configuredOrigins])];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const error = new Error("This origin is not allowed by the API.");
      error.statusCode = 403;
      callback(error);
    },
    methods: ["GET", "POST"],
allowedHeaders: ["Content-Type", "Authorization"],  }),
);
app.use(express.json({ limit: "32kb" }));
app.use("/api/games", gameRoutes);
app.use("/api/auth", authRoutes);
app.use((request, response) => {
  response.status(404).json({ error: "Endpoint not found." });
});
app.use(errorHandler);

module.exports = app;
