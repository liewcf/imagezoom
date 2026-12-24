# Image Zoom

Double-click an unlinked image to read small text in a screenshot or see a photo up close. The rest of the page stays the same size.

Image Zoom is a free, open-source extension for desktop Chrome. No hover popups, accounts or tracking.

[Add Image Zoom to Chrome](https://chromewebstore.google.com/detail/lkegbkodpcgmeaphnkmfcbdmdbnnaini) · [Watch the 15-second demo](https://liewcf.github.io/imagezoom/media/image-zoom-0.2.0.mp4)

![A monarch butterfly on a pink zinnia before zooming, with a close-up of its wings on the right.](site/images/monarch-zoom-social.jpg)

## What’s new in 0.2.0

- On first install, a new tab opens with a butterfly photo. Double-click the butterfly to try Image Zoom. Updates and reloads skip the demo.
- If a larger image fails to load, the viewer falls back to the image you double-clicked.
- Page access, permissions and zoom controls are unchanged.

## How it works

Refresh any tabs you had open before installing.

- Double-click an unlinked image to open the full-page viewer.
- Linked images still open their links. Hovering never opens the viewer.
- Scroll to zoom up to 8× and drag to pan.
- Press Escape, double-click, or click the dark background to close the overlay.
- Image Zoom skips hidden images and images under 80px wide or 80px tall.

The viewer can use a larger `srcset` image on demand while keeping the crop shown on the page.

## Install For Local Testing

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Click Load unpacked.
4. Choose this project folder.

The service worker opens the [bundled demo](demo/index.html) on first install. To try it without installing the extension, open `demo/index.html` in Chrome from a local copy of the repository. The demo loads `content.js` directly and works offline.

Chrome injects the content script on normal `http://` and `https://` pages. It does not inject on `chrome://` pages, Chrome Web Store pages, extension pages or local file URLs.

## Local Test Page

Open `tests/manual.html` in a browser. The test page loads the same script and styles directly, so it can be tested before loading the extension.

You can also serve the folder locally:

```sh
python3 -m http.server 8765
```

Then open:

```text
http://127.0.0.1:8765/tests/manual.html
```

## Chrome Web Store Package

Run:

```sh
scripts/package-extension.sh
```

This creates:

```text
dist/image-zoom-v0.2.0.zip
```

The ZIP contains only the extension runtime files:

- `manifest.json`
- `background.js`
- `content.js`
- `styles.css`
- `demo/index.html` and `demo/monarch.webp`
- `icons/`

See [Chrome Web Store notes](CHROMEWEBSTORE.md) for the listing, screenshot order, privacy disclosure and release checklist. The [promo tile and five screenshots](store-assets/listing/) and the website video stay outside the extension ZIP.

The [butterfly photo](https://commons.wikimedia.org/wiki/File:Monarch_Butterfly_(20210717-FPAC-PJK-2022).jpg) in the demo, website and video is by Preston Keres, USDA.

## Privacy

Image Zoom does not collect, store, sell, or share user data.

It reads image elements on the current page only so it can zoom them. If a page provides a larger image through `srcset`, the browser may load that existing image URL for the overlay. The website hosting the image may receive the normal image request. No data is sent to the extension developer.

[Website](https://liewcf.github.io/imagezoom/) · [Privacy policy](https://liewcf.github.io/imagezoom/privacy/) · [Report a problem](https://github.com/liewcf/imagezoom/issues)

## Development Checks

Run these before saying behavior is fixed:

```sh
node --check content.js
node --check background.js
node --test tests/content.test.js
node --test tests/manifest.test.js
node --test tests/public-surface.test.js
python3 -m json.tool manifest.json
sh -n scripts/package-extension.sh
scripts/package-extension.sh
unzip -t dist/image-zoom-v0.2.0.zip
```
