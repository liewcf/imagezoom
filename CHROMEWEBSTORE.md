# Chrome Web Store Listing - Image Zoom

> Last Updated: 2026-12-22

## Store Listing

**Extension Name**

Image Zoom

**Short Description**

Zoom images in a full-page overlay after double-clicking them.

**Detailed Description**

Image Zoom lets you zoom images on normal web pages without opening a new tab.

Double-click a useful image that is not inside a link to open a full-page overlay. Linked images keep their normal page link click. In the overlay, scroll to zoom, drag to pan, press Escape to close, double-click to close, or click the dark background to close.

Image Zoom skips hidden images and images under 80px wide or 80px tall. You can still zoom photos through transparent viewer controls.

Image Zoom has no popup, no account, no analytics, and no server. It runs locally in your browser. When a page offers a larger version of the same crop, the overlay can use it for a sharper view. The website hosting the image may receive the normal image request.

**Category**

Photos

**Single Purpose**

Let users open a full-page zoom overlay for useful images on http and https web pages.

**Primary Language**

English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|------------|--------|----------|
| Store icon | 128x128 PNG | Ready | `icons/icon-128.png` |
| Screenshot 1 | 1280x800 PNG | Ready to upload | `store-assets/screenshot-monarch-1280x800.png` |
| Small promo tile | 440x280 PNG | Ready | `store-assets/small-promo-tile-440x280.png` |

### Screenshot Notes

Use `store-assets/screenshot-monarch-1280x800.png` as the first screenshot. It reuses the before-and-after comparison from `site/images/monarch-zoom-social.jpg`, including the photo credit to Preston Keres, USDA. The store version uses a taller canvas to meet the listing dimensions.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `http://*/*` | content script match | Image Zoom needs to run on normal http pages so it can detect double-clicks on useful image elements and provide overlay zoom. |
| `https://*/*` | content script match | Image Zoom needs to run on normal https pages so it can detect double-clicks on useful image elements and provide overlay zoom. |

The extension requests no Chrome API permissions and no `host_permissions`.

## Privacy & Data Use

**Does the extension collect user data?**

No.

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|------------|-------------------------|---------|----------------------------|
| Personally identifiable info | No | No | Not collected | No |
| Health info | No | No | Not collected | No |
| Financial info | No | No | Not collected | No |
| Authentication info | No | No | Not collected | No |
| Personal communications | No | No | Not collected | No |
| Location | No | No | Not collected | No |
| Web history | No | No | Not collected | No |
| User activity | No | No | Not collected | No |
| Website content | No | No | Page image elements are processed locally only for zoom behavior. | No |

### Data Use Certification

- Data is not sold to third parties.
- Data is not used for purposes unrelated to the extension's core functionality.
- Data is not used for creditworthiness or lending purposes.

## Privacy Policy

Use this public privacy policy URL in the Chrome Web Store Developer Dashboard:

```text
https://liewcf.github.io/imagezoom/privacy/
```

## Distribution

[Public Chrome Web Store listing](https://chromewebstore.google.com/detail/lkegbkodpcgmeaphnkmfcbdmdbnnaini)

**Visibility**: Public

**Regions**: All regions

**Pricing**: Free

## Developer Info

**Publisher Name**

Owner input needed before submission.

**Contact Email**

Owner input needed before submission.

**Support URL / Email**

https://github.com/liewcf/imagezoom/issues

**Homepage URL**

https://liewcf.github.io/imagezoom/

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 0.1.6 | 2026-12-22 | Fixes a bug that opened hidden background images when you double-clicked empty space. | Published on 2026-12-22 |
| 0.1.5 | 2026-11-28 | Restores wheel zoom and Escape on affected pages, keeps links above photos clickable, loads image URLs with commas, preserves responsive image crops, and keeps page styles from blocking zoom and pan. | Published on 2026-11-29 |
| 0.1.4 | 2026-09-22 | Performance fix: overlay event listeners now attach only while the overlay is open, so normal page scrolling keeps full browser optimization. | Draft |
| 0.1.3 | 2026-06-05 | Better double-click activation on pages with photo interaction layers, including Facebook-style photo viewers. | Superseded |
| 0.1.2 | 2026-06-05 | Double-click overlay activation, no inline page zoom, and refreshed package copy. | Superseded |
| 0.1.1 | 2026-06-02 | Patch version bump, listing copy refresh, and linked-image click handling fix. | Superseded |
| 0.1.0 | 2026-05-29 | Initial Chrome Web Store package with content-script image zoom, PNG icons, store assets, privacy policy text, and clean ZIP packaging. | Draft |

On 2026-12-22, the public listing showed `0.1.6` and Google's extension update feed offered it to users of `0.1.5`.

On 2026-11-29, the public listing and Google's extension update feed both confirmed `0.1.5` was available.

## Review Notes

### Known Limits

- The extension runs on `http://` and `https://` pages only.
- It does not run on `chrome://` pages, Chrome Web Store pages, extension pages, or local file URLs.
- It has no popup, settings page, storage, service worker, or custom site list in version `0.1.6`.

### Submission Steps

1. Run `scripts/package-extension.sh`.
2. Upload `dist/image-zoom-v0.1.6.zip` in the Chrome Developer Dashboard.
3. Fill in the Store Listing, Privacy, and Distribution tabs using this file.
4. Add the hosted privacy policy URL: `https://liewcf.github.io/imagezoom/privacy/`.
5. Add the owner publisher name, contact email, support URL or email, and homepage URL.
6. Submit for review.
