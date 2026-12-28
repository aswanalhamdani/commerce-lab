const $ = (s) => document.querySelector(s);
const projects = [
  [
    "fitment",
    "Fitment",
    "Vehicle fitment engine",
    "Change the truck or clear a qualifier. A missing cab type should never turn a cab-specific part into a confirmed fit.",
    fitment,
  ],
  [
    "inventory",
    "ERP sync",
    "ERP inventory simulator",
    "Send warehouse snapshots for MT-10. Each location keeps two units in reserve. Try sending a late update after a newer one.",
    inventory,
  ],
  [
    "catalog",
    "Catalog",
    "Product data validator",
    "Edit the JSON sample to clear flagged rows. The validator checks every occurrence of a duplicate SKU. Use fictional data only.",
    catalog,
  ],
  [
    "shopify",
    "Shopify",
    "Shopify compatibility checker",
    "Choose a variant of a fictional service bundle. A simulated Shopify availability flag and vehicle rules must both allow purchase.",
    shopify,
  ],
  [
    "jobs",
    "Automation",
    "Automation dashboard",
    "Run a batch, then retry transient errors. Invalid records and jobs that fail three times go to manual review.",
    dashboard,
  ],
];
const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const badge = (s) =>
  '<span class="' +
  (["Fits", "Universal", "Done", "Applied", "Ready"].includes(s)
    ? "good"
    : ["Review", "Mismatch", "Conflict", "Invalid", "Blocked"].includes(s)
      ? "bad"
      : "") +
  '">' +
  escapeText(s) +
  "</span>";
const stats = (items) =>
  '<div class="stats">' +
  Object.entries(items)
    .map(
      ([k, v]) =>
        "<div><small>" + k + "</small><strong>" + v + "</strong></div>",
    )
    .join("") +
  "</div>";
const table = (heads, rows) =>
  "<table><thead><tr>" +
  heads.map((h) => '<th scope="col">' + h + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>")
    .join("") +
  "</tbody></table>";
const select = (key, label, options) =>
  "<label>" +
  label +
  '<select id="' +
  key +
  '">' +
  options
    .map((v) => '<option value="' + v + '">' + (v || "Unknown") + "</option>")
    .join("") +
  "</select></label>";
const show = (html) => ($("#result").innerHTML = html);
const mount = (html) => ($("#controls").innerHTML = html);
const truck = () =>
  '<div class="fields">' +
  select("year", "Year", [2023, 2020, 2021, 2022, 2024, 2025, ""]) +
  select("model", "Model", ["Atlas", "Summit", ""]) +
  select("engine", "Engine", ["3.0L", "5.0L", ""]) +
  select("cab", "Cab", ["", "Crew", "Regular"]) +
  "</div>";
const vehicle = () =>
  Object.fromEntries(
    ["year", "model", "engine", "cab"].map((k) => [k, $("#" + k).value]),
  );
function fitment() {
  mount(truck());
  function refresh() {
    show(
      table(
        ["Part", "Decision", "Reason"],
        Lab.parts.map((p) => {
          const [status, note] = Lab.fit(p, vehicle());
          return [
            p.name + "<br><small>" + p.sku + "</small>",
            badge(status),
            note,
          ];
        }),
      ),
    );
  }
  $("#controls").onchange = refresh;
  refresh();
}
function inventory() {
  const events = [
    ["Receive east", "East", 1, 12],
    ["Sell east", "East", 2, 5],
    ["Late east", "East", 0, 30],
    ["Conflict v2", "East", 2, 20],
    ["Receive west", "West", 1, 8],
    ["Low west", "West", 2, 1],
  ];
  let state = {},
    history = [];
  mount(
    events
      .map(
        ([label], i) => '<button data-event="' + i + '">' + label + "</button>",
      )
      .join("") + '<button id="reset">Reset</button>',
  );
  function render() {
    const east = state.East?.available ?? 0,
      west = state.West?.available ?? 0;
    show(
      stats({
        "East available": east,
        "West available": west,
        "Online total": east + west,
      }) +
        table(["Site", "Version", "On hand", "Decision"], history.slice(0, 6)),
    );
  }
  $("#controls").onclick = (e) => {
    if (e.target.id === "reset") {
      state = {};
      history = [];
    } else if (e.target.dataset.event !== undefined) {
      const [, site, version, stock] = events[e.target.dataset.event];
      let status;
      [state, status] = Lab.inventory(state, { site, version, stock });
      history.unshift([site, version, stock, badge(status)]);
    }
    render();
  };
  render();
}
function catalog() {
  const data = Lab.parts.map((p, i) => ({
    sku: p.sku,
    title: p.name,
    price: i === 1 ? -5 : 19.5,
    stock: 8,
    scope: p.universal ? "universal" : "specific",
  }));
  data.push({ ...data[0], sku: " mt-10 " });
  mount(
    '<label>Product array<textarea id="data" spellcheck="false"></textarea></label><button class="primary" id="validate">Validate products</button><button id="sample">Restore sample</button>',
  );
  function check() {
    try {
      const rows = Lab.audit(JSON.parse($("#data").value));
      const count = rows.filter((x) => x.errors.length).length;
      show(
        stats({
          Rows: rows.length,
          Ready: rows.length - count,
          Blocked: count,
        }) +
          table(
            ["Row / SKU", "Status", "Findings"],
            rows.map((r) => [
              r.row + " · " + escapeText(r.sku),
              badge(r.errors.length ? "Blocked" : "Ready"),
              r.errors.join(" · ") || "No issues",
            ]),
          ),
      );
    } catch (err) {
      $("#result").textContent = "Check input. " + err.message;
    }
  }
  function reset() {
    $("#data").value =
      "[\n" + data.map((p) => "  " + JSON.stringify(p)).join(",\n") + "\n]";
    check();
  }
  $("#validate").onclick = check;
  $("#sample").onclick = reset;
  $("#data").oninput = () => show("Edited. Validate to refresh results.");
  reset();
}
function shopify() {
  mount(
    truck() +
      '<div class="fields">' +
      select(
        "variant",
        "Bundle option",
        Lab.parts.map((p) => p.sku + " / " + p.name),
      ) +
      select("sale", "Storefront availability", ["Available", "Sold out"]) +
      "</div>",
  );
  let count = 0;
  function refresh() {
    const variant = {
      sku: $("#variant").value.split(" / ")[0],
      availableForSale: $("#sale").value === "Available",
    };
    const [status, action, note] = Lab.compatibility(variant, vehicle());
    show(
      badge(status) +
        "<p>" +
        note +
        "</p>" +
        (action === "Add to cart"
          ? '<button id="add" class="primary">Add to cart</button>'
          : badge(action)) +
        "<p>Simulated cart · " +
        count +
        (count === 1 ? " unit</p>" : " units</p>"),
    );
    if ($("#add"))
      $("#add").onclick = () => {
        count++;
        refresh();
      };
  }
  $("#controls").onchange = refresh;
  refresh();
}
function dashboard() {
  let jobs;
  mount(
    '<button id="run" class="primary">Run batch</button><button id="reset">Reset</button>',
  );
  function render() {
    const count = (s) => jobs.filter((j) => j.status === s).length;
    $("#run").disabled = !(count("Queued") + count("Retry"));
    show(
      stats({
        Completed: count("Done"),
        Retry: count("Retry"),
        Review: count("Review"),
      }) +
        table(
          ["Job", "Attempts", "Status", "Last result"],
          jobs.map((j) => [
            j.name,
            j.attempts,
            badge(j.status),
            j.status === "Done"
              ? "Accepted"
              : j.status === "Queued"
                ? "Waiting"
                : j.invalid
                  ? "Missing SKU"
                  : "ERP timeout",
          ]),
        ),
    );
  }
  function reset() {
    jobs = [
      "Publish product",
      "Sync stock",
      "Send order",
      "Import catalog",
      "Update price",
    ].map((name, i) => ({
      name,
      status: "Queued",
      attempts: 0,
      failures: [0, 1, 3, 0, 2][i],
      invalid: i === 3,
    }));
    render();
  }
  $("#run").onclick = () => {
    jobs = Lab.advance(jobs);
    render();
  };
  $("#reset").onclick = reset;
  reset();
}
function route() {
  const current =
    projects.find((p) => p[0] === location.hash.slice(1)) || projects[0];
  $("nav").innerHTML = projects
    .map(
      ([id, label], i) =>
        '<a href="#' +
        id +
        '" ' +
        (id === current[0] ? 'aria-current="page"' : "") +
        ">0" +
        (i + 1) +
        " / " +
        label +
        "</a>",
    )
    .join("");
  $("#app").innerHTML =
    "<small>Project 0" +
    (projects.indexOf(current) + 1) +
    " / 05</small><h2>" +
    current[2] +
    "</h2><p>" +
    current[3] +
    '</p><div id="controls"></div><div id="result" aria-live="polite"></div>';
  current[4]();
}
window.onhashchange = route;
route();
