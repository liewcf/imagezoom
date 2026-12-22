const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

class FakeStyle {
  priorities = new Map();

  setProperty(name, value, priority = '') {
    const key = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    this[key] = value;
    this.priorities.set(name, priority);
  }

  getPropertyPriority(name) {
    return this.priorities.get(name) || '';
  }
}

class FakeElement extends EventTarget {
  constructor(tagName = 'div') {
    super();
    this.tagName = tagName.toUpperCase();
    this.localName = tagName.toLowerCase();
    this.children = [];
    this.parentNode = null;
    this.baseURI = 'https://example.test/';
    this.style = new FakeStyle();
    this.attributes = new Map();
    this.classes = new Set();
    this.classList = {
      add: (...names) => names.forEach((name) => this.classes.add(name)),
      remove: (...names) => names.forEach((name) => this.classes.delete(name)),
      contains: (name) => this.classes.has(name)
    };
  }

  get className() {
    return [...this.classes].join(' ');
  }

  get parentElement() {
    return this.parentNode;
  }

  get previousElementSibling() {
    if (!this.parentNode) return null;
    const siblings = this.parentNode.children;
    return siblings[siblings.indexOf(this) - 1] || null;
  }

  set className(value) {
    this.classes = new Set(String(value).split(/\s+/).filter(Boolean));
  }

  append(...nodes) {
    for (const node of nodes) {
      node.parentNode = this;
      this.children.push(node);
    }
  }

  remove() {
    if (!this.parentNode) return;
    const index = this.parentNode.children.indexOf(this);
    if (index >= 0) this.parentNode.children.splice(index, 1);
    this.parentNode = null;
  }

  contains(node) {
    if (node === this) return true;
    return this.children.some((child) => child.contains(node));
  }

  checkVisibility({ opacityProperty, visibilityProperty } = {}) {
    if (opacityProperty && this.style.opacity === '0') return false;
    if (visibilityProperty && this.style.visibility === 'hidden') return false;
    return true;
  }

  closest(selector) {
    if (selector !== 'a[href]') return null;

    let node = this;
    while (node) {
      if (node.tagName === 'A' && node.href) return node;
      node = node.parentNode;
    }

    return null;
  }

  setPointerCapture() {}
}

class FakeImage extends FakeElement {
  constructor({ width = 200, height = 150, source = 'https://example.test/image.jpg' } = {}) {
    super('img');
    this.alt = '';
    this.currentSrc = source;
    this.src = source;
    this.srcset = '';
    this.naturalWidth = width;
    this.naturalHeight = height;
    this.rect = { left: 0, top: 0, width, height };
  }

  getBoundingClientRect() {
    return this.rect;
  }
}

class FakeEventTarget {
  constructor() {
    this.listeners = new Map();
  }

  addEventListener(type, handler, options = false) {
    const listeners = this.listeners.get(type) || [];
    const capture = typeof options === 'boolean' ? options : Boolean(options.capture);
    const passive = typeof options === 'object' ? options.passive : undefined;
    listeners.push({ handler, capture, passive });
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, handler, options = false) {
    const listeners = this.listeners.get(type) || [];
    const capture = typeof options === 'boolean' ? options : Boolean(options.capture);
    const index = listeners.findIndex((entry) => entry.handler === handler && entry.capture === capture);
    if (index >= 0) listeners.splice(index, 1);
  }

  dispatch(type, event) {
    for (const { handler } of [...(this.listeners.get(type) || [])]) {
      handler(event);
    }
    return event;
  }
}

class FakeDocument extends FakeEventTarget {
  constructor() {
    super();
    this.documentElement = new FakeElement('html');
    this.elementsAtPoint = [];
  }

  createElement(tagName) {
    if (tagName === 'img') return new FakeImage();
    return new FakeElement(tagName);
  }

  elementsFromPoint() {
    return this.elementsAtPoint;
  }
}

function makeEvent(overrides = {}) {
  return {
    clientX: 100,
    clientY: 75,
    deltaY: 0,
    key: '',
    pointerId: 1,
    defaultPrevented: false,
    propagationStopped: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {
      this.propagationStopped = true;
    },
    ...overrides
  };
}

function loadContentScript() {
  const document = new FakeDocument();
  const window = new FakeEventTarget();
  window.matchMedia = (media) => ({ matches: media !== 'not all' });
  window.getComputedStyle = (element) => ({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    backgroundImage: 'none',
    ...element.style
  });
  const code = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');
  const context = vm.createContext({
    document,
    window,
    URL,
    HTMLImageElement: FakeImage
  });

  new vm.Script(code).runInContext(context);
  return { document, window };
}

test('stylesheet does not expose global overlay selectors to page content', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');

  assert.doesNotMatch(css, /(^|})\s*\.iz-overlay\b/);
});

test('hover does not mark images before activation', () => {
  const { document } = loadContentScript();
  const useful = new FakeImage({ width: 200, height: 150 });
  const tiny = new FakeImage({ width: 48, height: 48 });

  document.dispatch('pointerover', makeEvent({ target: useful }));
  document.dispatch('pointerover', makeEvent({ target: tiny }));

  assert.equal(useful.classList.contains('iz-zoom-target'), false);
  assert.equal(tiny.classList.contains('iz-zoom-target'), false);
});

test('hover ignores images with unknown natural size', () => {
  const { document } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });
  image.naturalWidth = 0;
  image.naturalHeight = 0;

  document.dispatch('pointerover', makeEvent({ target: image }));

  assert.equal(image.classList.contains('iz-zoom-target'), false);
});

test('wheel before image click does not zoom or block page scroll', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  const event = window.dispatch('wheel', makeEvent({ target: image, deltaY: -100 }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(image.classList.contains('iz-inline-zoomed'), false);
  assert.equal(image.style.transform, undefined);
});

test('normal click does not open overlay or unlock wheel zoom', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  const clickEvent = document.dispatch('click', makeEvent({ target: image }));
  const wheelEvent = window.dispatch('wheel', makeEvent({ target: image, deltaY: -100 }));

  assert.equal(clickEvent.defaultPrevented, false);
  assert.equal(clickEvent.propagationStopped, false);
  assert.equal(document.documentElement.children.length, 0);
  assert.equal(wheelEvent.defaultPrevented, false);
  assert.equal(image.classList.contains('iz-inline-zoomed'), false);
  assert.equal(image.style.transform, undefined);
});

test('wheel never zooms page images inline', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  document.dispatch('dblclick', makeEvent({ target: image }));
  document.dispatch('dblclick', makeEvent({ target: document.documentElement.children[0] }));

  const zoomInEvent = window.dispatch(
    'wheel',
    makeEvent({ target: image, deltaY: -100 })
  );

  assert.equal(zoomInEvent.defaultPrevented, false);
  assert.equal(image.classList.contains('iz-inline-zoomed'), false);
  assert.equal(image.style.transform, undefined);
  assert.equal(image.style.transformOrigin, undefined);
});

test('wheel down at minimum zoom does not block page scroll', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  const event = window.dispatch('wheel', makeEvent({ target: image, deltaY: 100 }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(image.style.transform, undefined);
});

test('wheel with zero delta does not zoom or block page scroll', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  const event = window.dispatch('wheel', makeEvent({ target: image, deltaY: 0 }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(image.style.transform, undefined);
});

test('double click opens overlay and background click closes it', () => {
  const { document } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  const openEvent = document.dispatch('dblclick', makeEvent({ target: image }));
  const overlay = document.documentElement.children[0];

  assert.equal(openEvent.defaultPrevented, true);
  assert.equal(openEvent.propagationStopped, true);
  assert.equal(overlay.classList.contains('iz-overlay'), true);
  assert.equal(overlay.children[0].classList.contains('iz-overlay-image'), true);

  document.dispatch('click', makeEvent({ target: overlay }));

  assert.equal(document.documentElement.children.length, 0);
});

for (const [name, style] of [
  ['transparent', { backgroundColor: 'rgba(255, 255, 255, 0)' }],
  ['zero-opacity', { backgroundColor: 'rgb(255, 255, 255)', opacity: '0' }]
]) {
  test(`double click over a ${name} interaction layer opens the visible image`, () => {
    const { document } = loadContentScript();
    const layer = new FakeElement();
    Object.assign(layer.style, style);
    const image = new FakeImage();

    document.elementsAtPoint = [layer, image];

    const openEvent = document.dispatch('dblclick', makeEvent({ target: layer }));
    const overlay = document.documentElement.children[0];

    assert.equal(openEvent.defaultPrevented, true);
    assert.equal(openEvent.propagationStopped, true);
    assert.equal(overlay.classList.contains('iz-overlay'), true);
    assert.equal(overlay.children[0].src, image.src);
  });
}

for (const [name, tag, style] of [
  ['a solid section', 'section', { backgroundColor: 'rgb(141, 10, 0)' }],
  ['a CSS background image', 'div', { backgroundImage: 'url("pattern.jpg")' }],
  ['a canvas', 'canvas'],
  ['an SVG', 'svg'],
  ['a video', 'video']
]) {
  test(`double click on empty space over ${name} leaves the hidden photo alone`, () => {
    const { document } = loadContentScript();
    const target = new FakeElement();
    const cover = new FakeElement(tag);
    Object.assign(cover.style, style);
    document.elementsAtPoint = [target, cover, new FakeImage()];

    const event = document.dispatch('dblclick', makeEvent({ target }));

    assert.equal(document.documentElement.children.length, 0);
    assert.equal(event.defaultPrevented, false);
    assert.equal(event.propagationStopped, false);
  });
}

test('double click on a small image does not pick a larger image behind it', () => {
  const { document } = loadContentScript();
  const icon = new FakeImage({ width: 48, height: 48 });
  document.elementsAtPoint = [icon, new FakeImage()];

  const event = document.dispatch('dblclick', makeEvent({ target: icon }));

  assert.equal(document.documentElement.children.length, 0);
  assert.equal(event.defaultPrevented, false);
  assert.equal(event.propagationStopped, false);
});

test('double click ignores an image hidden by zero opacity', () => {
  const { document } = loadContentScript();
  const image = new FakeImage();
  image.style.opacity = '0';
  document.elementsAtPoint = [image];

  const event = document.dispatch('dblclick', makeEvent({ target: image }));

  assert.equal(document.documentElement.children.length, 0);
  assert.equal(event.defaultPrevented, false);
  assert.equal(event.propagationStopped, false);
});

test('double clicking overlay closes it', () => {
  const { document } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlayImage = document.documentElement.children[0].children[0];

  document.dispatch('dblclick', makeEvent({ target: overlayImage }));

  assert.equal(document.documentElement.children.length, 0);
});

test('linked image clicks and double clicks stay with the page', () => {
  const { document, window } = loadContentScript();
  const link = new FakeElement('a');
  const image = new FakeImage({ width: 200, height: 150 });

  link.href = 'https://example.test/page';
  link.append(image);
  document.documentElement.append(link);

  const clickEvent = document.dispatch('click', makeEvent({ target: image }));
  const doubleClickEvent = document.dispatch('dblclick', makeEvent({ target: image }));
  const wheelEvent = window.dispatch('wheel', makeEvent({ target: image, deltaY: -100 }));

  assert.equal(clickEvent.defaultPrevented, false);
  assert.equal(clickEvent.propagationStopped, false);
  assert.equal(doubleClickEvent.defaultPrevented, false);
  assert.equal(doubleClickEvent.propagationStopped, false);
  assert.equal(document.documentElement.children.length, 1);
  assert.equal(wheelEvent.defaultPrevented, false);
  assert.equal(image.classList.contains('iz-inline-zoomed'), false);
});

test('double click over a page interaction layer still leaves linked images to the page', () => {
  const { document } = loadContentScript();
  const link = new FakeElement('a');
  const layer = new FakeElement('div');
  const image = new FakeImage({ width: 200, height: 150 });

  link.href = 'https://example.test/page';
  link.append(image);
  document.documentElement.append(link);
  document.elementsAtPoint = [layer, image];

  const doubleClickEvent = document.dispatch('dblclick', makeEvent({ target: layer }));

  assert.equal(doubleClickEvent.defaultPrevented, false);
  assert.equal(doubleClickEvent.propagationStopped, false);
  assert.equal(document.documentElement.children.length, 1);
});

test('a small linked badge keeps its double click above a useful image', () => {
  const { document } = loadContentScript();
  const link = new FakeElement('a');
  const badge = new FakeImage({ width: 48, height: 48 });
  link.href = '#badge';
  link.append(badge);
  document.elementsAtPoint = [badge, link, new FakeImage()];

  const event = document.dispatch('dblclick', makeEvent({ target: badge }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(event.propagationStopped, false);
  assert.equal(document.documentElement.children.length, 0);
});

test('a stretched sibling link keeps its double click above a useful image', () => {
  const { document } = loadContentScript();
  const link = new FakeElement('a');
  link.href = '#card';
  document.elementsAtPoint = [link, new FakeImage()];

  const event = document.dispatch('dblclick', makeEvent({ target: link }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(event.propagationStopped, false);
  assert.equal(document.documentElement.children.length, 0);
});

test('double click opens overlay with largest width candidate from srcset', () => {
  const { document } = loadContentScript();
  const image = new FakeImage({
    width: 200,
    height: 150,
    source: 'https://example.test/small.jpg'
  });
  image.srcset = [
    'https://example.test/small.jpg 400w',
    'https://example.test/large.jpg 1600w',
    'https://example.test/medium.jpg 800w'
  ].join(', ');

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlay = document.documentElement.children[0];
  const overlayImage = overlay.children[0];

  assert.equal(overlayImage.src, 'https://example.test/large.jpg');
});

test('a failed srcset upgrade restores the visible photo and keeps the zoom level', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage();
  image.srcset = 'image.jpg 400w, large.jpg 1600w';

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlayImage = document.documentElement.children[0].children[0];
  assert.equal(overlayImage.src, 'https://example.test/large.jpg');
  window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: -100 }));
  overlayImage.dispatchEvent(new Event('error'));

  assert.equal(overlayImage.src, 'https://example.test/image.jpg');
  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1.25)');
  assert.equal(document.documentElement.children[0].children[0], overlayImage);
  assert.equal(image.srcset, 'image.jpg 400w, large.jpg 1600w');

  overlayImage.dispatchEvent(new Event('error'));
  assert.equal(document.documentElement.children.length, 0);
  assert.equal(window.listeners.get('wheel').length, 0);
});

test('a failed picture upgrade uses the crop visible at double-click', () => {
  const { document } = loadContentScript();
  const picture = new FakeElement('picture');
  const image = new FakeImage({ source: 'https://example.test/default.jpg' });
  image.currentSrc = 'https://example.test/crop.jpg';
  const source = new FakeElement('source');
  source.srcset = 'crop.jpg 1x, large-crop.jpg 2x';
  picture.append(source, image);

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlayImage = document.documentElement.children[0].children[0];
  assert.equal(overlayImage.src, 'https://example.test/large-crop.jpg');
  image.currentSrc = 'https://example.test/next.jpg';
  overlayImage.dispatchEvent(new Event('error'));

  assert.equal(overlayImage.src, 'https://example.test/crop.jpg');
  assert.equal(image.currentSrc, 'https://example.test/next.jpg');
});

test('a failed image with no alternate source closes the viewer without retrying', () => {
  const { document } = loadContentScript();
  const image = new FakeImage();
  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlayImage = document.documentElement.children[0].children[0];

  overlayImage.dispatchEvent(new Event('error'));

  assert.equal(document.documentElement.children.length, 0);
});

test('a late image error cannot retry a closed viewer or dismiss a new one', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage();
  image.srcset = 'image.jpg 1x, large.jpg 2x';
  document.dispatch('dblclick', makeEvent({ target: image }));
  const closedImage = document.documentElement.children[0].children[0];
  window.dispatch('keydown', makeEvent({ key: 'Escape' }));
  const next = new FakeImage({ source: 'https://example.test/next.jpg' });
  document.dispatch('dblclick', makeEvent({ target: next }));
  const nextImage = document.documentElement.children[0].children[0];

  closedImage.dispatchEvent(new Event('error'));

  assert.equal(closedImage.src, 'https://example.test/large.jpg');
  assert.equal(document.documentElement.children[0].children[0], nextImage);
  assert.equal(nextImage.src, 'https://example.test/next.jpg');
});

for (const [name, srcset, expected] of [
  ['a relative URL with commas', 'small.svg 1x, photo,large.svg 2x', 'https://example.test/photo,large.svg'],
  ['an encoded SVG data URL', 'small.svg 1x,data:image/svg+xml,%3Csvg%3E 2x', 'data:image/svg+xml,%3Csvg%3E'],
  ['the largest density', 'medium.svg 1.5x, large.svg 2e0x, small.svg 1x', 'https://example.test/large.svg'],
  ['a descriptorless candidate', 'original.svg, small.svg .5x', 'https://example.test/original.svg'],
  ['the displayed image when candidates are invalid', 'wrong.svg 0w, bad.svg 2x 3x, invalid.svg fn(a,b), http://[ 3x', 'https://example.test/image.jpg']
]) {
  test(`srcset uses ${name}`, () => {
    const { document } = loadContentScript();
    const image = new FakeImage();
    image.srcset = srcset;

    document.dispatch('dblclick', makeEvent({ target: image }));

    assert.equal(document.documentElement.children[0].children[0].src, expected);
  });
}

for (const { name, sources, current, expected, fallback = 'other.svg 1x, other-large.svg 2x' } of [
  {
    name: 'upgrades within the visible crop',
    sources: [['crop.svg 1x, crop-large.svg 2x'], ['crop.svg 1x, skipped.svg 2x', 'not all']],
    current: 'crop.svg',
    expected: 'crop-large.svg'
  },
  {
    name: 'upgrades within the fallback set when it is visible',
    sources: [['crop.svg 1x, crop-large.svg 2x', 'not all']],
    current: 'other.svg',
    expected: 'other-large.svg'
  },
  {
    name: 'recognizes an implicit 1x fallback src',
    sources: [['crop.svg 1x, crop-large.svg 2x', 'not all']],
    current: 'default.svg',
    fallback: 'other-large.svg 2x',
    expected: 'other-large.svg'
  },
  {
    name: 'keeps the displayed URL when two sets share it',
    sources: [['crop.svg 1x, crop-large.svg 2x'], ['/crop.svg 1x, different-large.svg 2x']],
    current: 'crop.svg',
    expected: 'crop.svg'
  },
  {
    name: 'keeps the displayed URL when no source can be identified',
    sources: [['crop.svg 1x, crop-large.svg 2x']],
    current: 'unknown.svg',
    expected: 'unknown.svg'
  }
]) {
  test(`picture ${name}`, () => {
    const { document } = loadContentScript();
    const picture = new FakeElement('picture');
    const image = new FakeImage({ source: 'https://example.test/default.svg' });
    image.currentSrc = `https://example.test/${current}`;
    image.srcset = fallback;

    for (const [srcset, media] of sources) {
      picture.append(Object.assign(new FakeElement('source'), { srcset, media }));
    }
    const following = new FakeElement('source');
    following.srcset = `${current} 1x, ignored.svg 2x`;
    picture.append(image, following);

    document.dispatch('dblclick', makeEvent({ target: image }));

    assert.equal(document.documentElement.children[0].children[0].src, `https://example.test/${expected}`);
  });
}

test('overlay wheel with zero delta does not zoom or block page scroll', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlay = document.documentElement.children[0];
  const overlayImage = overlay.children[0];

  window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: -100 }));
  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1.25)');

  const zeroDeltaEvent = window.dispatch(
    'wheel',
    makeEvent({ target: overlayImage, deltaY: 0 })
  );

  assert.equal(zeroDeltaEvent.defaultPrevented, false);
  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1.25)');
});

test('overlay wheel down at minimum zoom does not block page scroll', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlay = document.documentElement.children[0];
  const overlayImage = overlay.children[0];

  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1)');

  const event = window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: 100 }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1)');
});

test('overlay wheel up at maximum zoom does not block page scroll', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlay = document.documentElement.children[0];
  const overlayImage = overlay.children[0];

  for (let i = 0; i < 28; i += 1) {
    window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: -100 }));
  }

  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(8)');

  const event = window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: -100 }));

  assert.equal(event.defaultPrevented, false);
  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(8)');
});

test('overlay-only listeners attach in capture and detach from their original targets', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });
  const listenerTypes = (target) => [...target.listeners]
    .filter(([, listeners]) => listeners.length)
    .map(([type]) => type)
    .sort();

  assert.deepEqual(listenerTypes(document), ['dblclick']);
  assert.deepEqual(listenerTypes(window), []);

  for (let i = 0; i < 2; i += 1) {
    document.dispatch('dblclick', makeEvent({ target: image }));
    const overlayImage = document.documentElement.children[0].children[0];

    assert.deepEqual(listenerTypes(document), ['click', 'dblclick', 'pointercancel', 'pointerdown', 'pointermove', 'pointerup']);
    assert.deepEqual(listenerTypes(window), ['keydown', 'wheel']);
    const [wheel] = window.listeners.get('wheel');
    assert.equal(wheel.capture, true);
    assert.equal(wheel.passive, false);
    assert.equal(window.listeners.get('keydown')[0].capture, true);

    window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: -100 }));
    assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1.25)');
    window.dispatch('keydown', makeEvent({ key: 'Escape' }));

    assert.equal(document.documentElement.children.length, 0);
    assert.deepEqual(listenerTypes(document), ['dblclick']);
    assert.deepEqual(listenerTypes(window), []);
  }
});

test('overlay drag flow still sets, pans, and restores the image style', () => {
  const { document, window } = loadContentScript();
  const image = new FakeImage({ width: 200, height: 150 });

  document.dispatch('dblclick', makeEvent({ target: image }));
  const overlayImage = document.documentElement.children[0].children[0];

  window.dispatch('wheel', makeEvent({ target: overlayImage, deltaY: -100 }));
  assert.equal(overlayImage.style.transform, 'translate(0px, 0px) scale(1.25)');
  assert.equal(overlayImage.style.getPropertyPriority('transform'), 'important');

  document.dispatch('pointerdown', makeEvent({ target: overlayImage }));
  assert.equal(overlayImage.style.transition, 'none');

  document.dispatch('pointermove', makeEvent({ clientX: 130, clientY: 95 }));
  assert.equal(overlayImage.style.transform, 'translate(30px, 20px) scale(1.25)');
  assert.equal(overlayImage.style.getPropertyPriority('transform'), 'important');

  document.dispatch('pointerup', makeEvent({ target: overlayImage }));
  assert.equal(overlayImage.style.transition, 'transform 80ms ease');
});
