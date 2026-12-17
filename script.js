// ==========================================
// CHRISTMAS PLAY - LOGIN / REGISTER POPUP
// ==========================================

(() => {

  const getStartedButton = document.getElementById("getStartedButton");
  const loginModal = document.getElementById("loginModal");
  const closeModal = document.getElementById("closeModal");

  // Open popup when Get Started is clicked
  getStartedButton?.addEventListener("click", (event) => {
    event.preventDefault();

    loginModal?.classList.add("show");
  });

  // Close popup using close button
  closeModal?.addEventListener("click", () => {
    loginModal?.classList.remove("show");
  });

  // Close popup when clicking outside the popup card
  loginModal?.addEventListener("click", (event) => {
    if (event.target === loginModal) {
      loginModal.classList.remove("show");
    }
  });

  // Close popup using Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      loginModal?.classList.remove("show");
    }
  });

})();


// ==========================================
// CHRISTMAS PLAY - SNOWFALL ANIMATION
// ==========================================

(() => {

  const canvas = document.querySelector(".snowfall");
  const context = canvas?.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!canvas || !context || reduceMotion.matches) {
    return;
  }

  const flakes = [];

  let width = 0;
  let height = 0;
  let animationFrame = 0;

  const flakeCount = 78;

  function resizeCanvas() {

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  }

  function makeFlake(randomY = false) {

    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -8,
      radius: Math.random() * 1.8 + 0.6,
      speed: Math.random() * 0.65 + 0.25,
      drift: (Math.random() - 0.5) * 0.36,
      opacity: Math.random() * 0.52 + 0.2,
    };

  }

  function drawSnow() {

    context.clearRect(0, 0, width, height);

    for (let index = 0; index < flakes.length; index += 1) {

      const flake = flakes[index];

      flake.y += flake.speed;
      flake.x += flake.drift;

      if (
        flake.y > height + 8 ||
        flake.x < -8 ||
        flake.x > width + 8
      ) {

        flakes[index] = makeFlake();
        continue;

      }

      context.beginPath();

      context.arc(
        flake.x,
        flake.y,
        flake.radius,
        0,
        Math.PI * 2
      );

      context.fillStyle = `rgba(255, 250, 239, ${flake.opacity})`;

      context.fill();

    }

    animationFrame = window.requestAnimationFrame(drawSnow);

  }

  function startSnow() {

    window.cancelAnimationFrame(animationFrame);

    resizeCanvas();

    flakes.length = 0;

    for (let index = 0; index < flakeCount; index += 1) {

      flakes.push(makeFlake(true));

    }

    drawSnow();

  }

  window.addEventListener("resize", resizeCanvas, {
    passive: true
  });

  document.addEventListener("visibilitychange", () => {

    if (document.hidden) {

      window.cancelAnimationFrame(animationFrame);

    } else {

      drawSnow();

    }

  });

  reduceMotion.addEventListener?.("change", (event) => {

    if (event.matches) {

      window.cancelAnimationFrame(animationFrame);

      context.clearRect(0, 0, width, height);

    } else {

      startSnow();

    }

  });

  startSnow();

})();