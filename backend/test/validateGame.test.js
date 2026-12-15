const assert = require("node:assert/strict");
const test = require("node:test");
const { validateGameInput } = require("../middleware/validateGame");

function validGame(overrides = {}) {
  return {
    name: "Team Christmas",
    players: [
      { name: "Alex", email: "alex@example.com" },
      { name: "Sam", email: "sam@example.com" },
    ],
    exchangeDate: "2099-12-24",
    giftBudget: 25,
    ...overrides,
  };
}

test("accepts valid game details and normalizes player emails", () => {
  const input = validGame({
    players: [
      { name: " Alex ", email: " ALEX@example.com " },
      { name: " Sam ", email: "SAM@example.com" },
    ],
  });

  const result = validateGameInput(input);

  assert.deepEqual(result.errors, []);
  assert.equal(result.value.players[0].name, "Alex");
  assert.equal(result.value.players[0].email, "alex@example.com");
  assert.equal(result.value.giftBudget, 25);
});

test("rejects duplicate emails regardless of case", () => {
  const result = validateGameInput(
    validGame({
      players: [
        { name: "Alex", email: "alex@example.com" },
        { name: "Sam", email: " ALEX@EXAMPLE.COM " },
      ],
    }),
  );

  assert.ok(result.errors.some((error) => error.message.includes("unique email")));
});

test("rejects invalid dates, negative budgets, and too few players", () => {
  const result = validateGameInput(
    validGame({
      players: [{ name: "Alex", email: "alex@example.com" }],
      exchangeDate: "2025-02-30",
      giftBudget: -1,
    }),
  );

  assert.equal(result.errors.length, 3);
});

test("allows an omitted gift budget", () => {
  const { giftBudget, ...game } = validGame();
  const result = validateGameInput(game);

  assert.deepEqual(result.errors, []);
  assert.equal(result.value.giftBudget, null);
});
