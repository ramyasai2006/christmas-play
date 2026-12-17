const API_URL = "https://christmas-play.onrender.com/api/auth/reset-password";

const form = document.getElementById("reset-password-form");
const message = document.getElementById("reset-password-message");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const password = document.getElementById("password").value;
  const confirmPassword =
    document.getElementById("confirm-password").value;

  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");

  if (!token) {
    message.textContent = "Invalid or missing reset link.";
    return;
  }

  if (password.length < 8) {
    message.textContent = "Password must contain at least 8 characters.";
    return;
  }

  if (password !== confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }

  message.textContent = "Updating your password...";

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        token,
        password
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Password reset failed.");
    }

    message.textContent = data.message;

    form.reset();

    setTimeout(() => {
      window.location.href = "login.html";
    }, 2500);

  } catch (error) {
    message.textContent =
      error.message || "Something went wrong. Please try again.";
  }
});