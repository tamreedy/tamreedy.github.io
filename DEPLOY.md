The site is deployed to Cloudflare Pages, project `tamreedy`: https://tamreedy.pages.dev/
A push to this repo does NOT publish the site. GitHub Pages is kept only as a compatibility host.

Deploy from a clean copy of this repo (no .git, no DEPLOY.md), keeping `_headers` — Pages applies it on every deploy:
  rsync -a --exclude .git --exclude DEPLOY.md ./ /tmp/site/
  cd /tmp/site
  CLOUDFLARE_ACCOUNT_ID=5901a058d166804498671d010238b7fc CLOUDFLARE_API_TOKEN=<token> npx wrangler pages deploy . --project-name=tamreedy --branch=main

The token is in the vault as "Cloudflare API token (Pages deploy, shefo11111)" (Cloudflare Pages: Edit).

GitHub Pages rules — do not break these:
- `/app/`, `/version.json` and `/downloads/*.apk` must stay real files here: installed APKs read them from
  tamreedy.github.io to check for updates and download new versions. Never replace them with redirect pages.
- `index.html` here is a redirect stub to the Cloudflare site (it only redirects on *.github.io hostnames, so it is
  harmless on pages.dev).
- The server's CORS allowlist (tamreedy-server, ALLOWED_ORIGINS) must keep both https://tamreedy.github.io and
  https://tamreedy.pages.dev.
