(() => {
  const API_BASE_URL = "https://christmas-play.onrender.com";

  const form = document.querySelector("#register-form");
  const message = document.querySelector("#register-message");
  const submitButton = form?.querySelector('button[type="submit"]');

  if (!form || !message || !submitButton) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = form.querySelector("#name").value.trim();
    const email = form.querySelector("#email").value.trim();
    const password = form.querySelector("#password").value;

    message.textContent = "Creating your account...";
    message.className = "";
    submitButton.disabled = true;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Registration failed.");
      }

      message.textContent = "🎄 Account created successfully! Redirecting to login...";
      message.className = "is-success";

      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);

    } catch (error) {
      message.textContent = error.message;
      message.className = "is-error";
    } finally {
      submitButton.disabled = false;
    }
  });
})();