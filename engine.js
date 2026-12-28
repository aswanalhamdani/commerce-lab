// Fictional fixtures. No network, storefront writes or production data.
const Lab = (() => {
  const parts = [
    {
      sku: "MT-10",
      name: "Engine mount",
      rules: [{ from: 2020, to: 2023, model: "Atlas", engine: "3.0L" }],
    },
    {
      sku: "RA-42",
      name: "Cab rail",
      rules: [{ from: 2022, to: 2025, model: "Atlas", cab: "Crew" }],
    },
    {
      sku: "TR-70",
      name: "Trail skid plate",
      rules: [{ from: 2021, to: 2025, model: "Summit" }],
    },
    { sku: "CL-01", name: "Cleaning cloth", universal: true },
    { sku: "FX-08", name: "Filter kit" },
  ];

  // A missing qualifier is unknown unless another field rules out the row.
  function fit(part, vehicle) {
    if (part.universal === true)
      return ["Universal", "Explicitly marked universal"];
    if (!part.rules?.length) return ["Unknown", "No rules on file"];
    let pending;
    for (const rule of part.rules) {
      const fields = ["model", "engine", "cab"].filter((k) => rule[k]);
      if (vehicle.year && (vehicle.year < rule.from || vehicle.year > rule.to))
        continue;
      if (fields.some((k) => vehicle[k] && vehicle[k] !== rule[k])) continue;
      const missing = ["year", ...fields].filter((k) => !vehicle[k]);
      if (!missing.length)
        return [
          "Fits",
          [rule.from + "–" + rule.to, ...fields.map((k) => rule[k])].join(
            " · ",
          ),
        ];
      pending = "Select " + missing.join(", ");
    }
    return pending
      ? ["Unknown", pending]
      : ["Mismatch", "Outside supported configurations"];
  }

  // Per-location absolute snapshots. Versions advance independently.
  function inventory(state, event, reserve = 2) {
    const { site, version, stock } = event;
    if (
      !["East", "West"].includes(site) ||
      ![stock, version, reserve].every((n) => Number.isSafeInteger(n) && n >= 0)
    )
      return [state, "Invalid"];
    const last = state[site];
    if (last && version < last.version) return [state, "Stale"];
    if (last && version === last.version)
      return [state, stock === last.stock ? "Replay" : "Conflict"];
    return [
      {
        ...state,
        [site]: { version, stock, available: Math.max(0, stock - reserve) },
      },
      "Applied",
    ];
  }

  function audit(data) {
    if (!Array.isArray(data)) throw Error("Supply a JSON array of products.");
    const seen = new Map();
    const rows = data.map((item, i) => {
      const p = item && typeof item === "object" ? item : {};
      const sku = typeof p.sku === "string" ? p.sku.trim().toUpperCase() : "";
      const errors = [];
      if (!sku) errors.push("Missing SKU");
      else {
        if (!seen.has(sku)) seen.set(sku, []);
        seen.get(sku).push(i);
      }
      if (typeof p.title !== "string" || !p.title.trim())
        errors.push("Missing title");
      if (!Number.isFinite(p.price) || p.price <= 0)
        errors.push("Price must be positive");
      if (!Number.isSafeInteger(p.stock) || p.stock < 0)
        errors.push("Invalid stock");
      if (!["specific", "universal"].includes(p.scope))
        errors.push("Choose fitment scope");
      if (
        p.scope === "specific" &&
        !parts.some((x) => x.sku === sku && x.rules?.length)
      )
        errors.push("Missing fitment");
      if (
        p.scope === "universal" &&
        parts.some((x) => x.sku === sku && x.rules?.length)
      )
        errors.push("Conflicting scope");
      return { row: i + 1, sku, errors };
    });
    for (const group of seen.values()) {
      if (group.length > 1)
        group.forEach((i) => rows[i].errors.push("Duplicate SKU"));
    }
    return rows;
  }

  function compatibility(variant, vehicle) {
    const part = parts.find((p) => p.sku === variant.sku);
    const [status, note] = part
      ? fit(part, vehicle)
      : ["Unknown", "Unmapped variant"];
    if (variant.availableForSale !== true) return [status, "Sold out", note];
    const action = {
      Universal: "Add to cart",
      Fits: "Add to cart",
      Unknown: "Verify fitment",
      Mismatch: "Choose another variant",
    };
    return [status, action[status], note];
  }

  // Simulates workers with retryable errors and terminal review states.
  function advance(jobs) {
    return jobs.map((job) => {
      if (!["Queued", "Retry"].includes(job.status)) return job;
      const attempts = job.attempts + 1;
      if (job.invalid) return { ...job, attempts, status: "Review" };
      const status =
        attempts > job.failures ? "Done" : attempts >= 3 ? "Review" : "Retry";
      return { ...job, attempts, status };
    });
  }
  return { parts, fit, inventory, audit, compatibility, advance };
})();
if (typeof module !== "undefined") module.exports = Lab;
