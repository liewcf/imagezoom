# Image Zoom

Image Zoom is a small Chrome extension for zooming images on web pages.

It has no popup, no account, no analytics, no storage, and no server. It runs as a simple Manifest V3 content script on normal `http://` and `https://` pages.

![A monarch butterfly on a pink zinnia before zooming, with a close-up of its wings on the right.](site/images/monarch-zoom-social.jpg)

## What It Does

- Double-click a useful image that is not inside a link to open the full-page zoom overlay.
- Linked images keep their normal page link click.
- In the overlay, scroll to zoom and drag to pan.
- Press Escape, double-click, or click the dark background to close the overlay.
- Image Zoom skips hidden images and images under 80px wide or 80px tall.

The overlay can use a larger `srcset` image on demand while keeping the crop shown on the page.

## Install

[Add Image Zoom to Chrome](https://chromewebstore.google.com/detail/lkegbkodpcgmeaphnkmfcbdmdbnnaini)

## Install For Local Testing

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Click Load unpacked.
4. Choose this project folder.

The extension does not run on `chrome://` pages, Chrome Web Store pages, extension pages, or local file URLs.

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
dist/image-zoom-v0.1.6.zip
```

The ZIP contains only the extension runtime files:

- `manifest.json`
- `content.js`
- `styles.css`
- `icons/`

Use `CHROMEWEBSTORE.md` for store listing copy, permission notes, privacy disclosure, and submission steps.

Project page:

```text
https://liewcf.github.io/imagezoom/
```

Privacy policy:

```text
https://liewcf.github.io/imagezoom/privacy/
```

Store assets are in `store-assets/`.

## Privacy

Image Zoom does not collect, store, sell, or share user data.

It reads image elements on the current page only so it can zoom them. If a page provides a larger image through `srcset`, the browser may load that existing image URL for the overlay. The website hosting the image may receive the normal image request. No data is sent to the extension developer.

## Development Checks

Run these before saying behavior is fixed:

```sh
node --check content.js
node --test tests/content.test.js
node --test tests/manifest.test.js
node --test tests/public-surface.test.js
python3 -m json.tool manifest.json
sh -n scripts/package-extension.sh
scripts/package-extension.sh
unzip -t dist/image-zoom-v0.1.6.zip
```

## Current Status

Source version `0.1.6` fixes a bug that opened hidden background images when you double-clicked empty space. You can still zoom photos through transparent viewer controls.

Before submitting, regenerate the ZIP after source changes, load the extension through `chrome://extensions`, test it on one real image-heavy website, and fill in the owner publisher/contact fields in the Chrome Developer Dashboard.
