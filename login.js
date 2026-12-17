(() => {
  // Live Backend URL
  const API_BASE_URL = "https://christmas-play.onrender.com";

  const form = document.querySelector("#login-form");
  const message = document.querySelector("#login-message");
  const submitButton = form?.querySelector('button[type="submit"]');

  if (!form || !message || !submitButton) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = form.querySelector("#email").value.trim();
    const password = form.querySelector("#password").value;

    message.textContent = "Logging in...";
    message.className = "";
    submitButton.disabled = true;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || "Login failed.");
      }

      localStorage.setItem("christmasPlayToken", result.token);

      localStorage.setItem(
        "christmasPlayUser",
        JSON.stringify(result.user)
      );

      message.textContent = "🎄 Login successful! Redirecting...";
      message.className = "is-success";

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1500);

    } catch (error) {
      message.textContent = error.message;
      message.className = "is-error";

    } finally {
      submitButton.disabled = false;
    }
  });

})();