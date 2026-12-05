# Ladybug Stitch storefront rebuild

This is a local storefront preview based on the public Squarespace site captured December 4, 2026. The existing root site and Azure workflows have not been replaced. The new site lives in `storefront/` on local branch `rebuild/azure-storefront`.

Run `python preview.py` and open http://127.0.0.1:5185. No Node dependencies or build step are required to serve the site. Run `node --test tests/cart.test.mjs` for cart validation.

The preview contains 26 pages, all 16 public products, original variant prices, 44 locally stored images, category browsing, search, product galleries, personalization notes, and a browser-persisted cart. Existing product URL paths are preserved. Fonts are loaded from Google Fonts. `asset-sources.json` records original image URLs; the storefront itself uses local image files.

Checkout is deliberately unavailable. The inquiry form downloads a draft locally and does not transmit it. No actual order is created. There is no product admin, inventory synchronization, customer account system, payment provider, shipping/tax calculation, transactional email, or order database yet. Personalization notes are generic; product-specific required fields should be reviewed against the merchant's workflow before launch.

To prepare Azure Static Web Apps, deploy `storefront/` as the app location, leave the output location empty, and skip the app build. The included `staticwebapp.config.json` configures JavaScript module MIME types and basic headers. Verify directory-index routing in an Azure preview environment before switching the domain. The two existing Azure workflows target separate resources and currently deploy the old root site; select the intended Azure resource and update only its workflow when ready. This work has not been pushed or deployed.

For payments, a future server endpoint must accept product/variant IDs and quantities, retrieve trusted prices on the server, create the provider checkout session, and confirm paid orders using verified, idempotently processed webhooks. Browser cart prices must never authorize payment amounts. Configure shipping, taxes, refunds, fulfillment and order notifications before live checkout. Apple Pay depends on the selected payment provider and customer eligibility.

Validation: three cart unit tests pass; all 26 pages have valid local links/assets. Browser checks passed for search, variant selection, adding two $35 items ($70 subtotal), cart persistence after reload, removal, and mobile navigation at 390px. Homepage and customization reference images were visually inspected. Azure deployment, live checkout and inquiry delivery are not tested because they are not connected.

The `tools/build_store.py` importer regenerates HTML and catalog data from the captured public source in `tools/source/`. It requires Python and `beautifulsoup4`. It does not overwrite stylesheet or JavaScript files. Normal hosting does not run this importer.
