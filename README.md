# Commerce Lab
**Aswan Alhamdani** · [Portfolio](https://aswanalhamdani.com/) · [Shift Parts storefront project](https://github.com/aswanalhamdani/shift-parts)

What happens when a warehouse sends yesterday’s count, or a customer selects a truck without specifying its cab? These five small applications make those decisions visible.

**Run locally** — Download the ZIP from GitHub's Code menu, extract it, then open `index.html`. No installation, accounts or API keys required. Switch projects with the navigation bar. Switching resets the demo.

![Commerce Lab preview](preview.png)

## Five experiments to try

| Project | Try this | Expected result |
| --- | --- | --- |
| Vehicle fitment engine | On the default Atlas, select Crew, then Regular. | The rail goes from unknown to confirmed to incompatible. Explicit universal items stay available. |
| ERP inventory synchronization | Click Receive east, Sell east, Late east, then Sell east again. | Three units stay available. The older update and duplicate cannot inflate stock. |
| Ecommerce product validator | Remove the final duplicate, correct the negative price and remove the unmapped filter from the sample. Validate again. | All four remaining rows pass. Both rows of any duplicate pair are flagged. |
| Shopify compatibility checker | Choose the cab rail, select Crew, then switch availability to Sold out. | The fit stays confirmed while the cart action disappears. |
| Ecommerce automation dashboard | Run three batches. | Three complete, one missing SKU goes directly to review and one timeout exhausts its retries. Completed work never runs twice. |

## Design decisions

- [Rules and sample data](engine.js) are independent of the DOM. The compatibility checker reuses the vehicle engine so the catalog and product page agree.
- [Browser interface](ui.js) keeps the state of each experiment in memory. The validator accepts a JSON array with sku, title, price, stock and scope. Stock is an integer and SKU matching ignores case and surrounding spaces.
- [Automated checks](test.js) run with `node --test test.js` on Node.js 20 or newer. Tests cover year boundaries, incomplete configurations, warehouse ordering, duplicate identities, availability and worker termination.

## Scope

Fictional products, rules, vehicles and events throughout. No manufacturer fitment advice or employer data. The Shopify example models sku and availableForSale with a local cart counter. It does not call Shopify. The warehouse demo assumes absolute counts for one SKU with independent versions per location and a fixed buffer. A live system would also need durable state, atomic version checks, authenticated events, server-side checkout validation and reconciliation. Retry outcomes here are deterministic for easy replay.
