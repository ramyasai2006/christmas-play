require("dotenv").config();

const transporter = require("../config/email");

async function testReminderEmail() {
  try {
    await transporter.sendMail({
      from: `"Christmas Play 🎄" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "🎄 Christmas Play - Reminder Test",
      html: `
        <h2>Merry Christmas! 🎅</h2>
        <p>Your Secret Santa reminder email is working!</p>
        <p>Exchange Time: 10:00 AM</p>
        <p>Christmas Play ❤️</p>
      `,
    });

    console.log("Test reminder email sent successfully!");
  } catch (error) {
    console.error("Test email failed:", error.message);
  }
}

testReminderEmail();