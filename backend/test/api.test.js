const assert = require("node:assert/strict");
const test = require("node:test");
const app = require("../app");

test("POST /api/games rejects duplicate player emails before persistence", async (context) => {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  context.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const origin = "http://localhost:8000";
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/games`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: JSON.stringify({
      name: "Team Christmas",
      players: [
        { name: "Alex", email: "alex@example.com" },
        { name: "Sam", email: " ALEX@EXAMPLE.COM " },
      ],
      exchangeDate: "2099-12-24",
      giftBudget: 25,
    }),
  });
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
  assert.ok(result.details.some((detail) => detail.message.includes("unique email")));
});

test("CORS accepts a 127.0.0.1 frontend origin on the default port", async (context) => {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  context.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const origin = "http://127.0.0.1:8000";
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/games`, {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
    },
  });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});
