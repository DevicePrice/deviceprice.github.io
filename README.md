# DevicePrice — GitHub Pages site

This is a Jekyll static-site conversion of the published posts in your WordPress WXR export.

## Included
- 41 published WordPress posts
- Original post slugs retained as `/{slug}/` URLs
- Categories and tags carried into Jekyll front matter
- Responsive homepage, category index, basic search, SEO metadata, sitemap and RSS feed

## Publish
1. Create a **public** repository named `DevicePrice.github.io` (must match your GitHub username).
2. Upload the contents of this folder to the repository root (not the containing folder).
3. In Settings → Pages, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Wait for the Pages deployment to finish.

Website: https://deviceprice.github.io

## Important migration notes
- The WordPress export contains post text and references to media, but is not a complete media backup.
- Images currently remain linked to the old WordPress host (`deviceprice.zya.me`). Download and add the original media files to this repository, then update image URLs before removing the old host.
- The published WordPress `Sample Page` was not imported because it is WordPress placeholder content. The draft Privacy Policy was not imported; a starter page is provided and must be reviewed and replaced with your actual policy.
- WordPress comments, plugins, widgets, theme settings and dynamic features do not transfer to GitHub Pages.
- Review article facts, dates, links and image rights before publishing.
