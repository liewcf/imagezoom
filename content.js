(() => {
  'use strict';

  const MIN_IMAGE_SIZE = 80;
  const OVERLAY_MIN_ZOOM = 1;
  const OVERLAY_MAX_ZOOM = 8;
  const ZOOM_STEP = 0.25;

  let overlayState = null;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function roundZoom(value) {
    return Math.round(value * 100) / 100;
  }

  function setImportantStyles(element, styles) {
    for (const [name, value] of Object.entries(styles)) {
      element.style.setProperty(name, value, 'important');
    }
  }

  function getImageSource(image) {
    return image.currentSrc || image.src || '';
  }

  function parseSrcsetDescriptor(descriptor) {
    if (!descriptor) return { type: 'density', value: 1 };

    const value = Number(descriptor.slice(0, -1));
    if (!Number.isFinite(value) || value <= 0) return null;

    if (/^\d+w$/.test(descriptor)) return { type: 'width', value };
    if (/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?x$/.test(descriptor)) {
      return { type: 'density', value };
    }
    return null;
  }

  function parseSrcset(srcset, baseURI) {
    const candidates = [];
    const urlToken = /[\t\n\f\r ,]*([^\t\n\f\r ,][^\t\n\f\r ]*)/y;
    const descriptorText = /(?:[^,(]|\([^)]*\)?)*/y;
    let match;

    while ((match = urlToken.exec(srcset))) {
      const url = match[1].replace(/,+$/, '');
      let descriptor = '';

      // A URL runs to the next ASCII space. Only trailing commas in the
      // URL token, or a comma after the descriptors, end the candidate.
      if (url === match[1]) {
        descriptorText.lastIndex = urlToken.lastIndex;
        descriptor = descriptorText.exec(srcset)[0].replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '');
        urlToken.lastIndex = descriptorText.lastIndex;
      }

      const candidate = parseSrcsetDescriptor(descriptor);
      if (!candidate) continue;

      try {
        candidates.push({ url: new URL(url, baseURI).href, ...candidate });
      } catch {
        // Skip invalid URLs so they cannot outrank a usable image.
      }
    }
    return candidates;
  }

  function getBestSrcsetSource(candidates) {
    if (candidates.length === 0) return '';

    const widthCandidates = candidates.filter((candidate) => candidate.type === 'width');
    const usefulCandidates = widthCandidates.length > 0 ? widthCandidates : candidates;

    return usefulCandidates.reduce((best, candidate) => {
      return candidate.value > best.value ? candidate : best;
    }).url;
  }

  function getBestImageSource(image, current) {
    const fallback = parseSrcset(image.srcset, image.baseURI);
    if (image.parentElement?.tagName !== 'PICTURE') {
      return getBestSrcsetSource(fallback) || current;
    }
    if (!image.currentSrc) return current;

    // The img src is an implicit 1x candidate unless srcset supplies a width
    // or a 1x candidate. An eligible src can identify the fallback set.
    const matchesFallback = fallback.some((candidate) => candidate.url === current) || (
      image.src === current && fallback.every((candidate) => candidate.type === 'density' && candidate.value !== 1)
    );
    let activeSet = matchesFallback ? fallback : null;

    for (let source = image.previousElementSibling; source; source = source.previousElementSibling) {
      if (source.tagName !== 'SOURCE' || !source.srcset) continue;
      if (source.media && !window.matchMedia(source.media).matches) continue;

      const candidates = parseSrcset(source.srcset, source.baseURI);
      if (!candidates.some((candidate) => candidate.url === current)) continue;

      // Chrome has already chosen the displayed image. A shared URL does not
      // reveal which of the matching sets supplied it.
      if (activeSet) return current;
      activeSet = candidates;
    }

    return (activeSet && getBestSrcsetSource(activeSet)) || current;
  }

  function isInsideLink(element) {
    return Boolean(element?.closest?.('a[href]'));
  }

  function isCssVisible(element) {
    return element.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false;
  }

  function isUsefulImage(target) {
    if (!(target instanceof HTMLImageElement)) return false;
    if (!getImageSource(target) || !isCssVisible(target)) return false;

    const rect = target.getBoundingClientRect();
    const renderedWidth = rect.width;
    const renderedHeight = rect.height;
    const naturalWidth = target.naturalWidth;
    const naturalHeight = target.naturalHeight;

    return (
      renderedWidth >= MIN_IMAGE_SIZE &&
      renderedHeight >= MIN_IMAGE_SIZE &&
      naturalWidth >= MIN_IMAGE_SIZE &&
      naturalHeight >= MIN_IMAGE_SIZE
    );
  }

  function isTransparentLayer(element) {
    if (!isCssVisible(element)) return true;
    // These elements can paint content even with a transparent CSS background.
    if (['canvas', 'svg', 'video', 'iframe', 'object', 'embed'].includes(element.localName)) return false;

    const { backgroundColor, backgroundImage } = window.getComputedStyle(element);
    // Chrome serializes zero alpha as rgba(..., 0) or a modern color with / 0.
    return backgroundImage === 'none' && /^rgba\(.+, 0\)$| \/ 0\)$/.test(backgroundColor);
  }

  function getActivationImage(event) {
    if (event.target instanceof HTMLImageElement) return event.target;
    if (typeof document.elementsFromPoint !== 'function') return null;

    const stack = document.elementsFromPoint(event.clientX, event.clientY);
    const imageIndex = stack.findIndex((element) => element instanceof HTMLImageElement);
    if (imageIndex < 0) return null;

    // Photo viewers can put transparent controls over an image. Don't look
    // through a painted page section or past the first image in the stack.
    return stack.slice(0, imageIndex).every(isTransparentLayer) ? stack[imageIndex] : null;
  }

  function openOverlay(image) {
    const current = getImageSource(image);
    if (!current || overlayState) return;

    const source = getBestImageSource(image, current);
    const overlay = document.createElement('div');
    const overlayImage = document.createElement('img');

    overlay.className = 'iz-overlay';
    overlayImage.className = 'iz-overlay-image';
    // A larger candidate can fail to load or decode. Retry the original crop once.
    let canRetryOriginal = source !== current;
    overlayImage.addEventListener('error', () => {
      if (overlayState?.image !== overlayImage) return;
      if (!canRetryOriginal) {
        closeOverlay();
        return;
      }
      canRetryOriginal = false;
      overlayImage.src = current;
    });
    overlayImage.src = source;
    overlayImage.alt = image.alt || '';
    overlayImage.decoding = 'async';
    overlayImage.draggable = false;

    setImportantStyles(overlay, {
      position: 'fixed',
      inset: '0',
      'z-index': '2147483647',
      display: 'flex',
      'align-items': 'center',
      'justify-content': 'center',
      background: 'rgba(0, 0, 0, 0.88)',
      cursor: 'zoom-out'
    });
    setImportantStyles(overlayImage, {
      'max-width': '92vw',
      'max-height': '92vh',
      'object-fit': 'contain',
      'transform-origin': 'center center',
      transition: 'transform 80ms ease',
      cursor: 'grab',
      'user-select': 'none',
      '-webkit-user-drag': 'none',
      'will-change': 'transform'
    });

    overlay.append(overlayImage);
    document.documentElement.append(overlay);

    overlayState = {
      overlay,
      image: overlayImage,
      zoom: OVERLAY_MIN_ZOOM,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      startOffsetX: 0,
      startOffsetY: 0,
      dragging: false
    };

    attachOverlayListeners();
    updateOverlayTransform();
  }

  function closeOverlay() {
    if (!overlayState) return;

    overlayState.overlay.remove();
    overlayState = null;
    detachOverlayListeners();
  }

  function updateOverlayTransform() {
    if (!overlayState) return;

    const { image, x, y, zoom } = overlayState;
    setImportantStyles(image, { transform: `translate(${x}px, ${y}px) scale(${zoom})` });
  }

  function onOverlayWheel(event) {
    if (!overlayState) return;
    if (!overlayState.overlay.contains(event.target)) return;
    if (event.deltaY === 0) return;

    const direction = event.deltaY < 0 ? 1 : -1;
    const nextZoom = roundZoom(
      clamp(
        overlayState.zoom + direction * ZOOM_STEP,
        OVERLAY_MIN_ZOOM,
        OVERLAY_MAX_ZOOM
      )
    );

    if (nextZoom === overlayState.zoom) return;

    event.preventDefault();

    overlayState.zoom = nextZoom;

    if (overlayState.zoom === OVERLAY_MIN_ZOOM) {
      overlayState.x = 0;
      overlayState.y = 0;
    }

    updateOverlayTransform();
  }

  function onOverlayPointerDown(event) {
    if (!overlayState || event.target !== overlayState.image) return;

    event.preventDefault();

    overlayState.dragging = true;
    overlayState.startX = event.clientX;
    overlayState.startY = event.clientY;
    overlayState.startOffsetX = overlayState.x;
    overlayState.startOffsetY = overlayState.y;
    overlayState.image.classList.add('iz-dragging');
    setImportantStyles(overlayState.image, {
      cursor: 'grabbing',
      transition: 'none'
    });
    overlayState.image.setPointerCapture(event.pointerId);
  }

  function onOverlayPointerMove(event) {
    if (!overlayState || !overlayState.dragging) return;

    overlayState.x = overlayState.startOffsetX + event.clientX - overlayState.startX;
    overlayState.y = overlayState.startOffsetY + event.clientY - overlayState.startY;
    updateOverlayTransform();
  }

  function stopOverlayDrag() {
    if (!overlayState || !overlayState.dragging) return;

    overlayState.dragging = false;
    overlayState.image.classList.remove('iz-dragging');
    setImportantStyles(overlayState.image, {
      cursor: 'grab',
      transition: 'transform 80ms ease'
    });
  }

  function onClick(event) {
    if (overlayState) {
      if (event.target === overlayState.overlay) closeOverlay();
    }
  }

  function onDoubleClick(event) {
    if (overlayState) {
      if (overlayState.overlay.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
        closeOverlay();
      }
      return;
    }

    if (isInsideLink(event.target)) return;

    const image = getActivationImage(event);

    if (!isUsefulImage(image) || isInsideLink(image)) return;

    event.preventDefault();
    event.stopPropagation();
    openOverlay(image);
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') closeOverlay();
  }

  function attachOverlayListeners() {
    window.addEventListener('wheel', onOverlayWheel, { capture: true, passive: false });
    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerdown', onOverlayPointerDown, true);
    document.addEventListener('pointermove', onOverlayPointerMove, true);
    document.addEventListener('pointerup', stopOverlayDrag, true);
    document.addEventListener('pointercancel', stopOverlayDrag, true);
  }

  function detachOverlayListeners() {
    window.removeEventListener('wheel', onOverlayWheel, true);
    window.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('pointerdown', onOverlayPointerDown, true);
    document.removeEventListener('pointermove', onOverlayPointerMove, true);
    document.removeEventListener('pointerup', stopOverlayDrag, true);
    document.removeEventListener('pointercancel', stopOverlayDrag, true);
  }

  // Only dblclick stays registered while the overlay is closed: it is the
  // activation gesture. The non-passive wheel listener and the other
  // overlay-scoped listeners attach with the overlay so normal pages keep
  // compositor-driven scrolling.
  document.addEventListener('dblclick', onDoubleClick, true);
})();
