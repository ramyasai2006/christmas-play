const cron = require("node-cron");
const Game = require("../models/Game");
const transporter = require("../config/email");

const TIMEZONE = "Asia/Kolkata";

// Convert exchange date into exact IST reminder time
function getExchangeDateParts(exchangeDate) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date(exchangeDate));

  const values = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = Number(part.value);
    }
  }

  return values;
}

// Calculate reminder time accurately in IST
function getReminderDate(exchangeDate, type) {
  const { year, month, day } =
    getExchangeDateParts(exchangeDate);

  // 10:00 AM IST = 04:30 UTC
  const exchangeTime = new Date(
    Date.UTC(year, month - 1, day, 4, 30)
  );

  if (type === "2days") {
    exchangeTime.setUTCDate(
      exchangeTime.getUTCDate() - 2
    );
  } else {
    exchangeTime.setUTCHours(
      exchangeTime.getUTCHours() - 1
    );
  }

  return exchangeTime;
}

// Send reminder email
async function sendReminder(game, assignment, type) {
  const player = game.players.find(
    (item) =>
      item.email.toLowerCase() ===
      assignment.giverEmail.toLowerCase()
  );

  if (!player) {
    throw new Error("Player not found.");
  }

  const subject =
    type === "2days"
      ? "🎄 Secret Santa Reminder - 2 Days Left!"
      : "🎅 Secret Santa Reminder - 1 Hour Left!";

  const message =
    type === "2days"
      ? "Only 2 days left for your Christmas gift exchange!"
      : "Your Christmas gift exchange starts in 1 hour!";

  const exchangeDate = new Date(
    game.exchangeDate
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIMEZONE,
  });

  await transporter.sendMail({
    from: `"Christmas Play 🎄" <${process.env.EMAIL_USER}>`,
    to: player.email,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #fffaf0;">
        <h2 style="color: #b22222;">
          🎄 Hello ${player.name}!
        </h2>

        <h3>${message}</h3>

        <p><strong>Exchange Date:</strong> ${exchangeDate}</p>

        <p><strong>Exchange Time:</strong> 10:00 AM IST</p>

        <p><strong>Gift Budget:</strong> ₹${game.giftBudget ?? "Not specified"}</p>

        <p>Get ready for the surprise! 🎁</p>

        <h3>Merry Christmas! ❤️</h3>
      </div>
    `,
  });
}

// Start automatic reminder scheduler
function startReminderScheduler() {
  cron.schedule(
    "* * * * *",
    async () => {
      try {
        const now = new Date();

        const games = await Game.find({
          status: "assigned",
        });

        for (const game of games) {
          const exchangeTime = getReminderDate(
            game.exchangeDate,
            "exchange"
          );

          // Do not send reminders after the exchange starts
          if (now >= exchangeTime) {
            continue;
          }

          for (const assignment of game.assignments) {
            const reminders = [
              {
                type: "2days",
                field: "reminder2DaysSent",
              },
              {
                type: "1hour",
                field: "reminder1HourSent",
              },
            ];

            for (const reminder of reminders) {
              if (assignment[reminder.field]) {
                continue;
              }

              const reminderDate = getReminderDate(
                game.exchangeDate,
                reminder.type
              );

              if (now >= reminderDate) {
                try {
                  await sendReminder(
                    game,
                    assignment,
                    reminder.type
                  );

                  assignment[reminder.field] = true;

                  await game.save();

                  console.log(
                    `${reminder.type} reminder sent to ${assignment.giverEmail}`
                  );
                } catch (emailError) {
                  console.error(
                    `Reminder failed for ${assignment.giverEmail}:`,
                    emailError.message
                  );
                }
              }
            }
          }
        }
      } catch (error) {
        console.error(
          "Reminder scheduler error:",
          error.message
        );
      }
    },
    {
      timezone: TIMEZONE,
    }
  );

  console.log("Christmas Play reminder scheduler started.");
}

module.exports = {
  startReminderScheduler,
};