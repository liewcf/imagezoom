const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

function read(path) {
  return fs.readFileSync(path, 'utf8');
}

test('public metadata points to the lowercase GitHub Pages site', () => {
  const listing = read('CHROMEWEBSTORE.md');

  assert.match(listing, /https:\/\/liewcf\.github\.io\/imagezoom\//);
  assert.match(listing, /https:\/\/liewcf\.github\.io\/imagezoom\/privacy\//);
  assert.match(listing, /https:\/\/github\.com\/liewcf\/imagezoom\/issues/);
});

test('public README does not include a private local install path', () => {
  const readme = read('README.md');

  assert.doesNotMatch(readme, /\/Users\/cheonfongliew\/Code\/projects\/ImageZoom/);
  assert.match(readme, /Choose this project folder/);
});

test('README, homepage and store notes use the stable Chrome Web Store link', () => {
  const storeUrl = 'https://chromewebstore.google.com/detail/lkegbkodpcgmeaphnkmfcbdmdbnnaini';

  assert.ok(read('README.md').includes(`[Add Image Zoom to Chrome](${storeUrl})`));
  assert.ok(read('site/index.html').includes(`href="${storeUrl}">Add to Chrome</a>`));
  assert.ok(read('CHROMEWEBSTORE.md').includes(`[Public Chrome Web Store listing](${storeUrl})`));
});

test('GitHub Pages site and privacy page are present', () => {
  const index = read('site/index.html');
  const privacy = read('site/privacy/index.html');

  assert.match(index, /<h1>Double‑click to zoom\.<\/h1>/);
  assert.match(index, /privacy\//);
  assert.match(privacy, /Image Zoom Privacy Policy/);
  assert.match(privacy, /does not collect, store, sell, or share user data/);
});

test('both public pages resolve the same favicon under the project path', () => {
  const base = 'https://liewcf.github.io/imagezoom/';
  for (const page of ['', 'privacy/']) {
    const html = read(`site/${page}index.html`);
    const icon = html.match(/<link rel="icon" href="([^"]+)"/);
    assert.ok(icon, `missing favicon on ${base}${page}`);
    assert.equal(new URL(icon[1], base + page).href, base + 'icons/icon-48.png');
  }
});

test('homepage has social preview metadata for link sharing', () => {
  const index = read('site/index.html');
  const { description } = JSON.parse(read('manifest.json'));
  const previewPath = 'images/monarch-zoom-social.jpg';
  const previewUrl = `https://liewcf.github.io/imagezoom/${previewPath}`;
  const previewAlt = 'A monarch butterfly on a pink zinnia before zooming, with a close-up of its wings on the right.';

  assert.match(index, /<link rel="canonical" href="https:\/\/liewcf\.github\.io\/imagezoom\/">/);
  assert.match(index, /<meta property="og:type" content="website">/);
  assert.match(index, /<meta property="og:url" content="https:\/\/liewcf\.github\.io\/imagezoom\/">/);
  assert.match(index, /<meta property="og:title" content="Image Zoom">/);
  assert.ok(index.includes(`<meta name="description" content="${description}">`));
  assert.ok(index.includes(`<meta property="og:description" content="${description}">`));
  assert.ok(index.includes(`<meta name="twitter:description" content="${description}">`));
  assert.ok(index.includes(`<meta property="og:image" content="${previewUrl}">`));
  assert.match(index, /<meta property="og:image:type" content="image\/jpeg">/);
  assert.match(index, /<meta property="og:image:width" content="1200">/);
  assert.match(index, /<meta property="og:image:height" content="630">/);
  assert.ok(index.includes(`<meta property="og:image:alt" content="${previewAlt}">`));
  assert.match(index, /<meta name="twitter:card" content="summary_large_image">/);
  assert.ok(index.includes(`<meta name="twitter:image" content="${previewUrl}">`));
  assert.ok(index.includes(`<meta name="twitter:image:alt" content="${previewAlt}">`));
  assert.deepEqual(fs.readFileSync(`site/${previewPath}`).subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
});

test('site copies of the icon and store screenshot match the originals', () => {
  for (const asset of [
    'icons/icon-48.png',
    'store-assets/screenshot-overlay-1280x800.png',
  ]) {
    assert.ok(fs.existsSync(`site/${asset}`), `${asset} missing from site preview`);
    assert.deepEqual(fs.readFileSync(`site/${asset}`), fs.readFileSync(asset));
  }
});

test('homepage comparison loads local images and names the desktop install requirement', () => {
  const index = read('site/index.html');
  const comparison = index.match(/<figure class="comparison">([\s\S]*?)<\/figure>/);

  assert.ok(comparison, 'photo comparison missing');
  for (const view of ['before', 'after']) {
    for (const width of [288, 576]) {
      const asset = `images/monarch-${view}-${width}.webp`;
      assert.ok(comparison[1].includes(`${asset} ${width}w`), `${asset} missing from srcset`);
      assert.ok(fs.statSync(`site/${asset}`).size > 0, `${asset} is empty`);
    }
  }
  assert.match(index, /aria-describedby="chrome-requirement"[^>]*>Add to Chrome<\/a>/);
  assert.match(index, /id="chrome-requirement">For desktop Chrome<\/span>/);
});

test('homepage navigation and feature sections stay simple', () => {
  const index = read('site/index.html');

  assert.match(index, /<nav aria-label="Main">/);
  assert.doesNotMatch(index, /aria-label="Main navigation"/);
  assert.match(index, /\.sections\s*{[^}]*border-top:\s*0\.1rem solid var\(--line\)/s);
  assert.doesNotMatch(index, /section\s*{[^}]*background:\s*var\(--panel\)/s);
});

test('the website and README share the same on-demand demo', () => {
  const index = read('site/index.html');
  const link = index.match(/href="(media\/[^"]+\.mp4)"/);
  assert.ok(link, 'missing local demo link');
  const video = index.match(/<video\b[^>]*>/)?.[0];
  assert.match(video, /\bcontrols\b/);
  assert.match(video, /preload="none"/);
  assert.doesNotMatch(video, /\bautoplay\b/);
  assert.ok(read('README.md').includes(`https://liewcf.github.io/imagezoom/${link[1]}`));
  const asset = fs.readFileSync(`site/${link[1]}`);
  assert.equal(asset.toString('ascii', 4, 8), 'ftyp');
});

test('release pages agree on the install demo and no longer advertise the preview', () => {
  const { version } = JSON.parse(read('manifest.json'));
  const index = read('site/index.html');
  assert.ok(index.includes(`Image Zoom ${version}</span>`));
  for (const file of ['README.md', 'site/index.html', 'PRIVACY.md', 'site/privacy/index.html']) {
    assert.doesNotMatch(read(file), /0\.2\.0 preview|still offers 0\.1\.6|preview on GitHub/i, file);
  }
  const policy = read('PRIVACY.md').trim().split('\n\n').slice(2);
  const paragraphs = [...read('site/privacy/index.html').matchAll(/<p>(.*?)<\/p>/g)]
    .map(([, text]) => text.replace(/<\/?code>/g, '`'));
  assert.deepEqual(paragraphs, policy);
  assert.match(policy.join(' '), /demo.*offline/);
});

test('homepage links to recent changes with the current version first', () => {
  const index = read('site/index.html');
  const { version } = JSON.parse(read('manifest.json'));
  const changelog = index.match(/<section id="changelog"[^>]*>([\s\S]*?)<\/section>/);

  assert.ok(changelog, 'homepage changelog missing');
  const nav = index.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/);
  assert.match(nav[1], /href="#changelog">Changelog<\/a>/);
  const entries = changelog[1].split('<dt>').slice(1);
  assert.ok(entries.length >= 3, 'show at least three updates');
  assert.equal(entries[0].split(' ')[0], version);
  const dates = entries.map(entry => {
    assert.match(entry, /<dd>\s*\S[\s\S]*?<\/dd>/, 'each version needs a summary');
    const date = entry.match(/<time datetime="(\d{4}-\d{2}-\d{2})">/);
    assert.ok(date, 'each version needs a date');
    return date[1];
  });
  assert.deepEqual(dates, [...dates].sort().reverse(), 'newest changes first');
});

test('public copy describes double-click overlay activation', () => {
  const readme = read('README.md');
  const index = read('site/index.html');
  const listing = read('CHROMEWEBSTORE.md');

  assert.doesNotMatch(readme, /inline zoom|zoom it inline|zoom selected images inline/i);
  assert.doesNotMatch(index, /inline zoom|zoom inline|zoom selected images inline/i);
  assert.doesNotMatch(listing, /inline zoom|zoom it inline|zoom selected images inline/i);
  assert.doesNotMatch(index, /Hover over an image and scroll to zoom inline/);
  assert.doesNotMatch(readme, /After an image has been clicked once/);
  assert.doesNotMatch(index, /After clicking that image once/);
  assert.doesNotMatch(listing, /hover wheel zoom/i);
  assert.doesNotMatch(listing, /click-first/);
  assert.match(readme, /Double-click an unlinked image/);
  assert.match(index, /Double-click an unlinked image/);
  assert.match(listing, /Double-click an image/);
  assert.match(readme, /Linked images still open their links/);
  assert.match(index, /Linked images still take you to their destination/);
  assert.match(listing, /Linked images still take you to their destination/);
});

test('store copy matches the manifest and lists five screenshots and a promo tile', () => {
  const listing = read('CHROMEWEBSTORE.md');
  const { name, description } = JSON.parse(read('manifest.json'));
  assert.equal(listing.match(/\*\*Extension Name\*\*\s+([^\n]+)/)?.[1], name);
  assert.equal(listing.match(/\*\*Short Description\*\*\s+([^\n]+)/)?.[1], description);
  const dir = 'store-assets/listing';
  const graphics = fs.readdirSync(dir).filter(file => file.endsWith('.png')).sort();
  assert.equal(graphics.length, 6);
  for (const [index, file] of graphics.entries()) {
    const tile = index === 5;
    assert.ok(file.startsWith(tile ? 'promo-' : `0${index + 1}-`));
    assert.ok(listing.includes(`${dir}/${file}`), `missing upload path for ${file}`);
    const png = fs.readFileSync(`${dir}/${file}`);
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.equal(png.readUInt32BE(16), tile ? 440 : 1280);
    assert.equal(png.readUInt32BE(20), tile ? 280 : 800);
    assert.equal(png[25], 2, 'use RGB PNGs without an alpha channel');
  }
});

test('GitHub Pages workflow deploys only the static site artifact', () => {
  const workflow = read('.github/workflows/pages.yml');

  assert.match(workflow, /uses: actions\/configure-pages@v6$/m);
  assert.match(workflow, /uses: actions\/upload-pages-artifact@v5$/m);
  assert.match(workflow, /uses: actions\/deploy-pages@v5$/m);
  assert.match(workflow, /path: _site/);
  assert.doesNotMatch(workflow, /FORCE_JAVASCRIPT_ACTIONS_TO_NODE24/);
});

test('Pages copies shared asset folders into the site root', () => {
  const workflow = read('.github/workflows/pages.yml');
  assert.match(workflow, /^ +cp -R icons store-assets _site\/$/m);
  assert.doesNotMatch(workflow, /cp -R (icons|store-assets) _site\/\1\/?$/m);
});

test('local-only agent memory is ignored and MIT license is present', () => {
  const gitignore = read('.gitignore');
  const license = read('LICENSE');

  assert.match(gitignore, /^AGENTS\.md$/m);
  assert.match(gitignore, /^docs\/$/m);
  assert.match(license, /MIT License/);
  assert.match(license, /Copyright \(c\) 2026/);
});
