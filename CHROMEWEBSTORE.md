# Chrome Web Store Listing - Image Zoom

> The Chrome Web Store published Image Zoom 0.2.0 on 23 December 2026. It was submitted for review on 22 December.

## Store Listing

**Extension Name**

Image Zoom – Double-Click to Enlarge

**Short Description**

Zoom unlinked photos, screenshots and diagrams up to 8× without enlarging the whole page. No hover popups or tracking.

**Detailed Description**

```text
Double-click an image to see it up close. The rest of the page stays the same size.

Read small text in a screenshot, follow a diagram or take a closer look at a photo without opening a new tab. Nothing pops up when you move your mouse over an image.

How to use Image Zoom

1. Double-click an image that isn’t a link.
2. Scroll to zoom in or out, up to 8×.
3. Drag to move around the image.
4. Press Esc to return to the page. You can also double-click again or click the dark background.

When you first install Image Zoom, a demo opens in a new tab. Double-click the butterfly to try it. Refresh any tabs you had open before installing.

Which images work?

Image Zoom works on regular web pages. Linked images still take you to their destination. Image Zoom skips hidden images and images less than 80 pixels wide or tall. It doesn’t run on the Chrome Web Store or Chrome settings pages.

Your privacy

Image Zoom is free and open source. No account, ads or tracking.

It needs access to web pages to detect double-clicks and display the image. It runs in your browser and sends no data to the developer. If a site offers a larger copy of an image, your browser may load it from the site for a sharper view.
```

**Category**

Tools

**Single Purpose**

Let people enlarge and pan an image on a web page without changing the page zoom.

**Primary Language**

English

## Graphics & Assets

| Asset | Dimensions | Filename |
|-------|------------|----------|
| Store icon | 128x128 PNG | `icons/icon-128.png` |
| Small promo tile | 440x280 PNG | `store-assets/listing/promo-440x280.png` |
| 1. Double-click to zoom | 1280x800 PNG | `store-assets/listing/01-double-click.png` |
| 2. Read the small print | 1280x800 PNG | `store-assets/listing/02-small-print.png` |
| 3. Zoom up to 8× | 1280x800 PNG | `store-assets/listing/03-details.png` |
| 4. Drag to pan | 1280x800 PNG | `store-assets/listing/04-pan.png` |
| 5. No hover popups | 1280x800 PNG | `store-assets/listing/05-browse.png` |

### Screenshot Notes

The 0.2.0 submission uses the six PNGs in `store-assets/listing/`. The numbered screenshots follow the gallery order. The parent folder contains earlier designs.

The [monarch butterfly photo](https://commons.wikimedia.org/wiki/File:Monarch_Butterfly_(20210717-FPAC-PJK-2022).jpg) is by Preston Keres, USDA, public domain. The timetable is sample content. The kingfisher and Penang street illustration were created with Image Gen for the examples. The gallery uses local Chrome captures with editorial captions, arrows, a crop guide and a pointer. Only the butterfly photo is bundled with the demo.

The [15-second promo](site/media/image-zoom-0.2.0.mp4) is for the website. It uses the same sample timetable and butterfly photo. It is separate from the submitted store assets and extension ZIP.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `http://*/*` | content script match | Image Zoom needs to run on normal http pages so it can detect double-clicks on useful image elements and provide overlay zoom. |
| `https://*/*` | content script match | Image Zoom needs to run on normal https pages so it can detect double-clicks on useful image elements and provide overlay zoom. |

The extension requests no Chrome API permissions and no `host_permissions`.

The service worker listens for installation. It opens the bundled `demo/index.html` in one new tab only for a fresh install. It needs no `tabs` permission. Updates and browser restarts do not open a demo. The demo runs the same local zoom script as a web page and requires no network access.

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

Retain the existing verified publisher at https://liewcf.org/.

**Contact Email**

Retain the current verified contact.

**Support URL / Email**

https://github.com/liewcf/imagezoom/issues

**Homepage URL**

https://liewcf.github.io/imagezoom/

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 0.2.0 | 2026-12-22 | New title, summary, description, promo tile, five screenshots and a bundled first-install demo. If a larger image fails to load, the viewer uses the photo shown on the page. No new permissions. | Published on 2026-12-23 |
| 0.1.6 | 2026-12-22 | Fixes a bug that opened hidden background images when you double-clicked empty space. | Published on 2026-12-22 |
| 0.1.5 | 2026-11-28 | Restores wheel zoom and Escape on affected pages, keeps links above photos clickable, loads image URLs with commas, preserves responsive image crops, and keeps page styles from blocking zoom and pan. | Published on 2026-11-29 |
| 0.1.4 | 2026-09-22 | Performance fix: overlay event listeners now attach only while the overlay is open, so normal page scrolling keeps full browser optimization. | Draft |
| 0.1.3 | 2026-06-05 | Better double-click activation on pages with photo interaction layers, including Facebook-style photo viewers. | Superseded |
| 0.1.2 | 2026-06-05 | Double-click overlay activation, no inline page zoom, and refreshed package copy. | Superseded |
| 0.1.1 | 2026-06-02 | Patch version bump, listing copy refresh, and linked-image click handling fix. | Superseded |
| 0.1.0 | 2026-05-29 | Initial Chrome Web Store package with content-script image zoom, PNG icons, store assets, privacy policy text, and clean ZIP packaging. | Draft |

On 2026-12-24, the public listing showed `0.2.0` with the new title, description and five screenshots. Google's extension update feed offered `0.2.0` to users of `0.1.6`.

On 2026-12-22, the public listing showed `0.1.6` and Google's extension update feed offered it to users of `0.1.5`.

On 2026-11-29, the public listing and Google's extension update feed both confirmed `0.1.5` was available.

## Review Notes

### Known Limits

- Automatic injection is limited to `http://` and `https://` pages. It excludes protected pages such as the Chrome Web Store, browser settings, other extensions and local files. The bundled demo explicitly loads its own copy of the extension script.
- No popup, settings page, storage or custom site list. Actual detail depends on the source image. Magnification does not create extra pixels.

### Package

Run `scripts/package-extension.sh` to build `dist/image-zoom-v0.2.0.zip`. The manifest supplies the title and short description.

### Submission checklist for a future release

1. Verify the extracted ZIP in Chrome and try an image-heavy web page. Confirm the demo opens only on a fresh install.
2. Check the version and publisher on the existing store item before uploading the approved package.
3. Apply the approved description and six graphics in the order listed above. Check the support, homepage, privacy and contact fields.
4. Verify the distribution and publishing settings with the owner before submitting for review.
5. After publication, verify the public listing and the update offered to the previous version. Record the publication date in the Status column.
