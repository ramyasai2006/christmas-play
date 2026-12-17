const API_URL = "http://127.0.0.1:5000/api/auth/forgot-password";

const form = document.getElementById("forgot-password-form");
const message = document.getElementById("forgot-password-message");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();

  message.textContent = "Sending password reset link...";

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to send reset link.");
    }

    message.textContent =
      data.message || "If the account exists, a reset link has been sent.";

    form.reset();

  } catch (error) {
    message.textContent =
      error.message || "Something went wrong. Please try again.";
  }
});