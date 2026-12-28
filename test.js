const { test } = require("node:test");
const { equal, deepEqual, throws } = require("node:assert/strict");
const {
  fit,
  parts,
  inventory,
  audit,
  compatibility,
  advance,
} = require("./engine");
const truck = { year: 2023, model: "Atlas", engine: "3.0L" };
test("years are inclusive and missing details stay unknown", () => {
  for (const year of [2020, 2023])
    equal(fit(parts[0], { ...truck, year })[0], "Fits");
  equal(fit(parts[0], { ...truck, year: 2024 })[0], "Mismatch");
  equal(fit(parts[1], truck)[0], "Unknown");
  equal(fit(parts[1], { ...truck, cab: "Regular" })[0], "Mismatch");
  equal(fit(parts[1], { ...truck, cab: "Crew" })[0], "Fits");
  equal(fit(parts[3], {})[0], "Universal");
  equal(fit(parts[4], truck)[0], "Unknown");
});
test("a definitive match wins over a partial one", () => {
  equal(
    fit({ rules: [...parts[1].rules, ...parts[0].rules] }, truck)[0],
    "Fits",
  );
});
test("late, replayed, invalid and conflicting messages do not change stock", () => {
  const event = { site: "East", version: 2, stock: 10 };
  const [state] = inventory({}, event);
  equal(state.East.available, 8);
  for (const [diff, expected] of [
    [{}, "Replay"],
    [{ version: 1 }, "Stale"],
    [{ stock: 11 }, "Conflict"],
    [{ stock: -1 }, "Invalid"],
  ])
    deepEqual(inventory(state, { ...event, ...diff }), [state, expected]);
  const [next] = inventory(state, { site: "West", version: 1, stock: 1 });
  equal(next.West.available, 0);
  equal(next.East.available, 8);
});
test("audit flags both duplicates after normalization", () => {
  const row = {
    title: "Mount",
    sku: "MT-10",
    stock: 0,
    price: 1,
    scope: "specific",
  };
  deepEqual(audit([row])[0].errors, []);
  for (const r of audit([row, { ...row, sku: " mt-10 " }]))
    deepEqual(r.errors, ["Duplicate SKU"]);
  equal(
    audit([{ ...row, stock: 1.1, price: 0, scope: "universal" }])[0].errors
      .length,
    3,
  );
  throws(() => audit({}));
  equal(audit([null])[0].errors.length, 5);
});
test("availability and compatibility both guard the cart", () => {
  const action = (sku, availableForSale = true) =>
    compatibility({ sku, availableForSale }, truck)[1];
  equal(action("MT-10"), "Add to cart");
  equal(action("MT-10", false), "Sold out");
  equal(action("TR-70"), "Choose another variant");
  equal(action("missing"), "Verify fitment");
});
test("workers stop at completion or review", () => {
  let jobs = [0, 1, 3].map((failures) => ({
    attempts: 0,
    status: "Queued",
    failures,
  }));
  jobs.push({ ...jobs[0], invalid: true });
  for (let i = 0; i < 5; i++) jobs = advance(jobs);
  deepEqual(
    jobs.map((j) => [j.status, j.attempts]),
    [
      ["Done", 1],
      ["Done", 2],
      ["Review", 3],
      ["Review", 1],
    ],
  );
});
