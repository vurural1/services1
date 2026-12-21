# VU Rural storefront

This repository contains the public-facing HTML, CSS, JS, product artwork and a Cloudflare Pages API function. The existing private Google spreadsheet and its bound Google Apps Script remain the authoritative catalogue, inventory, customer and order database.

## Structure

- `site/index.html`: storefront markup
- `site/css/styles.css`: visual appearance and responsive layout
- `site/js/store.js`: product gallery, filters, account, cart, checkout, orders and newsletter
- `site/js/api.js`: same-origin API client
- `site/js/start.js`: live catalogue bootstrap
- `site/js/assets.js`: image-name map
- `site/assets/images/`: initial illustrative product, category and hero images
- `site/assets/videos/`: optional public product MP4 files
- `functions/api/store.js`: server-side signed gateway to Apps Script
- `site/_headers` and `site/_routes.json`: browser security headers and API-only Functions routing

## Hosting

Use GitHub as the source repository. GitHub Pages is **not** permitted for running an e-commerce website (see https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). For the operating store, connect this repository to Cloudflare Pages using the free-tier option, subject to the service quotas.

Cloudflare Pages settings:
- Production branch: main
- Framework preset: None
- Build command: `exit 0`
- Build output directory: `site`
- Root directory: repository root (leave blank)

In **Settings > Variables and Secrets**, Production environment, add:
- `VU_SITE_ORIGIN`: exact production HTTPS origin only, e.g. https://your-project.pages.dev (no path or trailing slash).
- `VU_APPS_SCRIPT_URL`: the dedicated Apps Script API deployment's full HTTPS /exec URL.
- `VU_API_SECRET`: encrypted secret, a unique random 64-character hexadecimal string. The identical string must be set in Apps Script's Script Properties as VU_GITHUB_API_SECRET. Do not commit it.

Save and redeploy. Do not publish the master workbook, backend code, customer info or credentials in this repository. The public site intentionally stays unavailable until the API is correctly configured; it never silently accepts fake orders. A preview branch does not have live API access by default.

## Editing

Use the private spreadsheet's VU Rural V2 menu for catalogue, stock, images, pricing, shipping, coupons, product content, orders and customer inbox. Use GitHub to edit the HTML, CSS and JS for layout. Commits on main trigger a new Cloudflare deployment. New catalogue data is loaded from Sheets on page reload; no GitHub deployment is needed for inventory/product changes.

A product video can be included as a second gallery item: put a public MP4 in site/assets/videos, commit, then paste its deployed secure HTTPS URL (ending in .mp4) into the product's Additional Images field. The first field must still be a photograph. Playback loads only when the customer selects the video. The existing Sheets admin's photo upload is not a video uploader. Use short compressed clips; avoid private or copyrighted media you do not have rights to use. Existing Drive photo upload still works.

See the separate private setup guide for the precise Apps Script adapter and deployment steps.
