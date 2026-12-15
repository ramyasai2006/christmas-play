const mongoose = require("mongoose");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Player Schema
const playerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: emailPattern,
    },
  },
  { _id: false },
);

// Secret Santa Assignment Schema
const assignmentSchema = new mongoose.Schema(
  {
    giverEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    reminder2DaysSent: {
      type: Boolean,
      default: false,
    },
    reminder1HourSent: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

// Main Game Schema
const gameSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },

    gameCode: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      uppercase: true,
      trim: true,
    },

    // Game creator
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      index: true,
    },

    players: {
      type: [playerSchema],
      required: true,
      validate: [
        {
          validator: (players) => players.length >= 2,
          message: "A game must have at least 2 players.",
        },
        {
          validator: (players) => players.length <= 50,
          message: "A game cannot have more than 50 players.",
        },
      ],
    },

    assignments: {
      type: [assignmentSchema],
      default: [],
    },

    exchangeDate: {
      type: Date,
      required: true,
    },

    giftBudget: {
      type: Number,
      min: 0,
      default: null,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "assigned",
        "in_progress",
        "completed",
      ],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Game", gameSchema);
