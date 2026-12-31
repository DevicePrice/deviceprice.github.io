# DevicePrice — GitHub Pages site

This repository contains the DevicePrice Jekyll website and a browser-based admin CMS.

## Publish the website

1. Push the repository contents to `deviceprice/deviceprice.github.io` on `main`.
2. In GitHub, open **Settings → Pages**.
3. Select **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Wait for the Pages deployment.

Website: https://deviceprice.github.io

## Admin CMS

Open **https://deviceprice.github.io/admin/** after the site has deployed.

1. Create a **fine-grained Personal Access Token** in GitHub.
2. Set **Resource owner** to `deviceprice` and restrict repository access to `deviceprice.github.io`.
3. Grant **Contents: Read and write**. Metadata read access is normally included automatically. Do not grant broader permissions unless GitHub requires them.
4. Paste the token into the admin login. Select **Remember token** only on a device/browser profile you trust.
5. The admin reads and writes `_posts`, reads `_drafts` if that directory exists, and uploads images to `assets/uploads/YYYY/MM/` directly through the GitHub REST Contents API on branch `main`.

**Token security:** The token is never embedded in the website source or repository. Without “Remember token”, it remains only in the current page's memory and is lost when the page is closed or refreshed. If remembered, it is stored in browser `localStorage`, which is not encrypted and can be read by scripts running on the same origin or by someone with access to the browser profile. Use a dedicated fine-grained token with minimum repository scope, set an expiration, and log out to clear the saved token. If a token has ever been exposed, revoke it immediately and create a new one.

GitHub Pages is static hosting. This CMS has no server-side authentication layer: possession of the PAT grants the API permissions configured on that token. Protect your browser and do not use the admin page on shared/public computers.

## Editing notes

- Existing `_posts` files are loaded from GitHub and retain their original extension (`.md` or `.html`) when edited.
- Existing front matter, including custom keys such as `permalink`, is preserved while standard editor fields are updated.
- New posts are created as `YYYY-MM-DD-slug.md` with Jekyll front matter.
- Image uploads use the GitHub Contents API. Large images may be rejected by GitHub; keep uploads below 4 MB (preferably below 1 MB).
- The preview is a lightweight in-browser Markdown preview, not a full Jekyll build. Verify the deployed article after publishing.
- Draft count reflects files in `_drafts` if present. Drafts are not included in the published `_posts` list.

## Local checks

The project uses the `github-pages` gem via `Gemfile`. Run `bundle install` and `bundle exec jekyll build` to test the public site locally if Ruby and Bundler are installed.
