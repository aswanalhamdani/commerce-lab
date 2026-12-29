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

// Contract cases derived from the sample rules and the demo's documented boundaries.
test("missing year/engine stays unknown, but a known different model is a mismatch", () => {
  equal(fit(parts[0], { model: "Atlas", engine: "3.0L" })[0], "Unknown");
  equal(fit(parts[0], { year: 2023, model: "Atlas" })[0], "Unknown");
  equal(fit(parts[0], { model: "Summit" })[0], "Mismatch");
});
test("year ranges protect both ends of a vehicle application", () => {
  equal(fit(parts[0], { ...truck, year: 2019 })[0], "Mismatch");
  equal(fit(parts[0], { ...truck, year: 2020 })[0], "Fits");
  equal(fit(parts[0], { ...truck, year: 2023 })[0], "Fits");
  equal(fit(parts[0], { ...truck, year: 2024 })[0], "Mismatch");
});
test("universal status is explicit; absence of a rule never means universal", () => {
  equal(fit({ universal: true }, {})[0], "Universal");
  equal(fit({ rules: [] }, truck)[0], "Unknown");
  equal(fit({ universal: false }, truck)[0], "Unknown");
});
test("warehouse availability clamps at zero without modifying prior state", () => {
  const before = { East: { version: 1, stock: 5, available: 3 } };
  const [next, result] = inventory(before, { site: "East", version: 2, stock: 1 });
  equal(result, "Applied");
  equal(next.East.available, 0);
  deepEqual(before, { East: { version: 1, stock: 5, available: 3 } });
});
test("warehouse revisions advance independently and can start at zero", () => {
  const [first] = inventory({}, { site: "East", version: 10, stock: 4 });
  const [next, result] = inventory(first, { site: "West", version: 0, stock: 9 });
  equal(result, "Applied");
  deepEqual([next.East.available, next.West.available], [2, 7]);
});
test("invalid warehouse, version, count or reserve cannot create stock", () => {
  const state = {};
  for (const event of [
    { site: "Unknown", version: 1, stock: 1 },
    { site: "East", version: -1, stock: 1 },
    { site: "East", version: 1, stock: 1.5 },
    { site: "East", version: 1, stock: Infinity },
  ]) deepEqual(inventory(state, event), [state, "Invalid"]);
  deepEqual(inventory(state, { site: "West", version: 1, stock: 8 }, -1), [state, "Invalid"]);
});
test("fresh absolute inventory replaces a prior snapshot instead of adding to it", () => {
  const [first] = inventory({}, { site: "East", version: 1, stock: 12 });
  const [next] = inventory(first, { site: "East", version: 2, stock: 5 });
  equal(next.East.stock, 5);
  equal(next.East.available, 3);
});
const clean = { sku: "MT-10", title: "Mount", stock: 0, price: 1, scope: "specific" };
test("catalog validator reports named field failures rather than just counts", () => {
  deepEqual(audit([{ ...clean, sku: "", title: " ", price: -1, stock: -1, scope: "unknown" }])[0].errors,
    ["Missing SKU","Missing title","Price must be positive","Invalid stock","Choose fitment scope"]);
});
test("catalog validator distinguishes undeclared and conflicting fitment", () => {
  deepEqual(audit([{ ...clean, sku: "UNMAPPED" }])[0].errors, ["Missing fitment"]);
  deepEqual(audit([{ ...clean, scope: "universal" }])[0].errors, ["Conflicting scope"]);
});
test("every member of a three-row normalized duplicate set is flagged", () => {
  const rows = audit([clean, { ...clean, sku: "mt-10" }, { ...clean, sku: " MT-10 " }]);
  deepEqual(rows.map(r => r.errors), [["Duplicate SKU"],["Duplicate SKU"],["Duplicate SKU"]]);
});
test("out-of-stock confirmed match remains a match, but never permits a cart action", () => {
  const [status, action] = compatibility({ sku: "MT-10", availableForSale: false }, truck);
  deepEqual([status, action], ["Fits", "Sold out"]);
});
test("worker immediately queues invalid input for review and preserves terminal states", () => {
  const invalid = { status: "Queued", invalid: true, attempts: 0, failures: 0 };
  const done = { status: "Done", attempts: 1, failures: 0 };
  const terminal = { status: "Review", attempts: 3, failures: 3 };
  const result = advance([invalid, done, terminal]);
  deepEqual(result.map(j => [j.status, j.attempts]), [["Review", 1],["Done",1],["Review",3]]);
  deepEqual(advance(result), result);
});
