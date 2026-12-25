(() => {
  'use strict';

  // Keep only 2 blank background frames (047, 048) before the golden ribbons begin (049–192)
  const START_FRAME_NUMBER = 47;
  const END_FRAME_NUMBER = 192;
  const TOTAL_FRAMES = END_FRAME_NUMBER - START_FRAME_NUMBER + 1;
  const FILE_PREFIX = 'ezgif-frame-';
  const FILE_EXT = '.jpg';
  const RELATIVE_BASE = './frames/';
  const DIRECT_FILE_BASE =
    'file:///C:/Users/ASUS/Downloads/Golden_glitter_logo_reveal_anima_2621a638-jpg-frames/';

  // Show the "शुभ आरंभ 4.0" splash briefly even if frames load instantly from disk
  const MIN_SPLASH_MS = 1200;
  const splashStartTime = performance.now();

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // DOM refs
  const siteHeader = document.getElementById('siteHeader');
  const headerProgressBar = document.getElementById('headerProgressBar');
  const loaderOverlay = document.getElementById('loaderOverlay');
  const loaderSubtitle = document.getElementById('loaderSubtitle');
  const loaderFill = document.getElementById('loaderFill');
  const loaderCount = document.getElementById('loaderCount');
  const folderBanner = document.getElementById('folderBanner');
  const folderInput = document.getElementById('folderInput');

  const stage = document.getElementById('reveal-stage');
  const canvas = document.getElementById('revealCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const dustCanvas = document.getElementById('dustCanvas');
  const dustCtx = dustCanvas.getContext('2d');
  const stickyBottomBar = document.getElementById('stickyBottomBar');

  // Scroll-animation state
  const frames = new Array(TOTAL_FRAMES).fill(null);
  const frameReady = new Array(TOTAL_FRAMES).fill(false);
  let loadedCount = 0;
  let activeBase = RELATIVE_BASE;
  let customObjectUrls = null;
  let loaderHidden = false;
  let hideTimer = null;

  let targetProgress = prefersReducedMotion ? 1 : 0;
  let currentProgress = targetProgress;
  let lastDrawnFrame = -1;
  let viewportW = 0;
  let viewportH = 0;

  function padFrame(num) {
    return String(num).padStart(3, '0');
  }

  function frameUrl(indexZeroBased) {
    if (customObjectUrls) {
      return customObjectUrls.get(indexZeroBased) || null;
    }
    const fileNum = START_FRAME_NUMBER + indexZeroBased;
    return `${activeBase}${FILE_PREFIX}${padFrame(fileNum)}${FILE_EXT}`;
  }

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;

    canvas.width = Math.round(viewportW * dpr);
    canvas.height = Math.round(viewportH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dustCanvas.width = Math.round(viewportW * dpr);
    dustCanvas.height = Math.round(viewportH * dpr);
    dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    lastDrawnFrame = -1;
    drawFrame(getFrameIndex(currentProgress));
  }

  function getFrameIndex(progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    return Math.round(clamped * (TOTAL_FRAMES - 1));
  }

  function drawAmbientFallback() {
    const grad = ctx.createRadialGradient(
      viewportW * 0.78,
      viewportH * 0.08,
      20,
      viewportW * 0.5,
      viewportH * 0.5,
      Math.max(viewportW, viewportH) * 0.9
    );
    grad.addColorStop(0, '#133745');
    grad.addColorStop(0.38, '#091b25');
    grad.addColorStop(1, '#050e13');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewportW, viewportH);
  }

  function getBestAvailableImage(index) {
    if (frameReady[index] && frames[index]) return frames[index];
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      if (index - offset >= 0 && frameReady[index - offset] && frames[index - offset]) {
        return frames[index - offset];
      }
      if (
        index + offset < TOTAL_FRAMES &&
        frameReady[index + offset] &&
        frames[index + offset]
      ) {
        return frames[index + offset];
      }
    }
    return null;
  }

  function drawFrame(index) {
    const img = getBestAvailableImage(index);
    if (!img) {
      drawAmbientFallback();
      return;
    }

    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) {
      drawAmbientFallback();
      return;
    }

    ctx.fillStyle = '#050e13';
    ctx.fillRect(0, 0, viewportW, viewportH);

    const imgAspect = iw / ih;
    const viewAspect = viewportW / viewportH;
    let drawW, drawH;

    if (viewAspect > imgAspect) {
      drawW = viewportW * 1.04;
      drawH = drawW / imgAspect;
    } else if (viewAspect < 0.85) {
      drawW = viewportW * 1.18;
      drawH = drawW / imgAspect;
    } else {
      drawH = viewportH * 1.04;
      drawW = drawH * imgAspect;
    }

    const dx = (viewportW - drawW) / 2;
    const dy = (viewportH - drawH) / 2;

    ctx.drawImage(img, dx, dy, drawW, drawH);
    lastDrawnFrame = index;
  }

  function computeStageProgress() {
    const rect = stage.getBoundingClientRect();
    const scrollable = stage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    const raw = -rect.top / scrollable;
    return Math.max(0, Math.min(1, raw));
  }

  function updateProgressBar(progress) {
    headerProgressBar.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  function scheduleHideLoader(respectMinTime = true) {
    if (loaderHidden || hideTimer) return;
    const elapsed = performance.now() - splashStartTime;
    const wait = respectMinTime ? Math.max(0, MIN_SPLASH_MS - elapsed) : 0;
    hideTimer = setTimeout(() => {
      loaderHidden = true;
      loaderOverlay.classList.add('hidden');
      hideTimer = null;
    }, wait);
  }

  function updateLoaderUI() {
    const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
    loaderFill.style.width = `${pct}%`;
    loaderCount.textContent = `${pct}%`;

    // Always reveal the blank opening frame right after the splash once first frames load
    if (frameReady[0] && loadedCount >= 14) {
      scheduleHideLoader(true);
    }
  }

  function loadSingleFrame(index) {
    return new Promise((resolve) => {
      if (frameReady[index]) {
        resolve(true);
        return;
      }
      const url = frameUrl(index);
      if (!url) {
        resolve(false);
        return;
      }

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        frames[index] = img;
        frameReady[index] = true;
        loadedCount += 1;
        updateLoaderUI();
        if (lastDrawnFrame === -1 || getFrameIndex(currentProgress) === index) {
          drawFrame(getFrameIndex(currentProgress));
        }
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  let loadGeneration = 0;

  async function runBatch(queue, concurrency, gen) {
    let cursor = 0;
    const workers = new Array(concurrency).fill(0).map(async () => {
      while (cursor < queue.length) {
        if (gen !== loadGeneration) return;
        const idx = queue[cursor++];
        await loadSingleFrame(idx);
      }
    });
    await Promise.all(workers);
  }

  async function preloadAllFrames() {
    const myGen = ++loadGeneration;
    loadedCount = 0;
    frameReady.fill(false);
    frames.fill(null);
    lastDrawnFrame = -1;

    // Load opening blank frames & key reveal beats first
    const prioritySet = new Set([0, 1, 2, 3, 7, 28, 53, 68, 83, 113, TOTAL_FRAMES - 1]);
    for (let i = 0; i < TOTAL_FRAMES; i += 10) {
      prioritySet.add(i);
    }

    const priorityQueue = Array.from(prioritySet).sort((a, b) => a - b);
    const remainingQueue = [];
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      if (!prioritySet.has(i)) remainingQueue.push(i);
    }

    await runBatch(priorityQueue, 6, myGen);
    if (myGen !== loadGeneration) return;

    drawFrame(getFrameIndex(currentProgress));
    scheduleHideLoader(true);

    // Stream remaining frames silently in background
    await runBatch(remainingQueue, 8, myGen);
  }

  function probeBase(base) {
    return new Promise((resolve) => {
      const testImg = new Image();
      const timer = setTimeout(() => resolve(false), 1800);
      testImg.onload = () => {
        clearTimeout(timer);
        resolve(true);
      };
      testImg.onerror = () => {
        clearTimeout(timer);
        resolve(false);
      };
      testImg.src = `${base}${FILE_PREFIX}${padFrame(START_FRAME_NUMBER)}${FILE_EXT}`;
    });
  }

  async function initFramesSource() {
    if (await probeBase(RELATIVE_BASE)) {
      activeBase = RELATIVE_BASE;
      folderBanner.hidden = true;
      preloadAllFrames();
      return;
    }

    if (window.location.protocol === 'file:' && (await probeBase(DIRECT_FILE_BASE))) {
      activeBase = DIRECT_FILE_BASE;
      folderBanner.hidden = true;
      preloadAllFrames();
      return;
    }

    scheduleHideLoader(true);
    folderBanner.hidden = false;
    drawAmbientFallback();
  }

  folderInput.addEventListener('change', (event) => {
    const fileList = Array.from(event.target.files || []);
    if (!fileList.length) return;

    if (customObjectUrls) {
      for (const oldUrl of customObjectUrls.values()) {
        URL.revokeObjectURL(oldUrl);
      }
    }

    const map = new Map();
    const pattern = /ezgif-frame-(\d+)\.(?:jpe?g|png|webp)$/i;

    for (const file of fileList) {
      const match = file.name.match(pattern);
      if (match) {
        const fileNum = parseInt(match[1], 10);
        if (fileNum >= START_FRAME_NUMBER && fileNum <= END_FRAME_NUMBER) {
          map.set(fileNum - START_FRAME_NUMBER, URL.createObjectURL(file));
        }
      }
    }

    if (map.size === 0) {
      const sorted = fileList
        .filter((f) => f.type.startsWith('image/'))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      sorted.slice(START_FRAME_NUMBER - 1, END_FRAME_NUMBER).forEach((file, idx) => {
        map.set(idx, URL.createObjectURL(file));
      });
    }

    if (map.size > 0) {
      customObjectUrls = map;
      folderBanner.hidden = true;
      loaderHidden = false;
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      loaderSubtitle.textContent = 'Loading golden frames…';
      loaderOverlay.classList.remove('hidden');
      preloadAllFrames();
    }
  });

  // Ambient subtle golden dust overlay on the scroll stage
  const dustParticles = Array.from({ length: 30 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.5 + 0.4,
    vx: (Math.random() - 0.5) * 0.00016,
    vy: -(Math.random() * 0.00024 + 0.00007),
    alpha: Math.random() * 0.42 + 0.14,
    twinkleOffset: Math.random() * Math.PI * 2,
  }));

  function renderDust(timeMs) {
    dustCtx.clearRect(0, 0, viewportW, viewportH);
    if (prefersReducedMotion) return;
    if (window.scrollY > stage.offsetHeight + 40) return;

    for (const p of dustParticles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;

      const shimmer = 0.55 + 0.45 * Math.sin(timeMs * 0.002 + p.twinkleOffset);
      dustCtx.fillStyle = `rgba(255, 194, 75, ${(p.alpha * shimmer).toFixed(3)})`;
      dustCtx.beginPath();
      dustCtx.arc(p.x * viewportW, p.y * viewportH, p.r, 0, Math.PI * 2);
      dustCtx.fill();
    }
  }

  // Main animation loop for smooth damped scrubbing
  let lastTime = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Header solidifies smoothly as user scrolls into content
    siteHeader.classList.toggle('scrolled', window.scrollY > 80);

    // On phones, slide in the quick booking bar after the logo reveal stage
    if (stickyBottomBar) {
      stickyBottomBar.classList.toggle(
        'is-visible',
        window.scrollY > stage.offsetHeight - window.innerHeight * 0.55
      );
    }

    targetProgress = computeStageProgress();

    if (prefersReducedMotion) {
      currentProgress = targetProgress;
    } else {
      const lerpFactor = 1 - Math.exp(-10 * dt);
      currentProgress += (targetProgress - currentProgress) * lerpFactor;
      if (Math.abs(targetProgress - currentProgress) < 0.00025) {
        currentProgress = targetProgress;
      }
    }

    const desiredFrame = getFrameIndex(currentProgress);
    if (desiredFrame !== lastDrawnFrame) {
      drawFrame(desiredFrame);
    }

    updateProgressBar(currentProgress);
    renderDust(now);

    requestAnimationFrame(tick);
  }

  // =====================================================
  // LIVE COUNTDOWN TO 31 DEC 2026 14:00 IST (+05:30)
  // =====================================================
  const targetTime = new Date('2026-12-31T14:00:00+05:30').getTime();
  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-mins');
  const elSecs = document.getElementById('cd-secs');

  function pad(n) {
    return n < 10 ? `0${n}` : String(n);
  }

  function updateCountdown() {
    const diff = Math.max(0, targetTime - Date.now());
    elDays.textContent = pad(Math.floor(diff / (1000 * 60 * 60 * 24)));
    elHours.textContent = pad(Math.floor((diff / (1000 * 60 * 60)) % 24));
    elMins.textContent = pad(Math.floor((diff / (1000 * 60)) % 60));
    elSecs.textContent = pad(Math.floor((diff / 1000) % 60));
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // =====================================================
  // SCROLL REVEAL FOR UPDESH SECTIONS
  // =====================================================
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => io.observe(el));
    setTimeout(() => {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }, 2400);
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // =====================================================
  // BOOKING MODAL (VALIDATION + LIVE PRICE + QR)
  // =====================================================
  const modal = document.getElementById('booking-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  const openButtons = document.querySelectorAll('.js-open-booking');
  let lastFocused = null;

  const form = document.getElementById('booking-form');
  const fieldName = document.getElementById('field-name');
  const fieldMobile = document.getElementById('field-mobile');
  const fieldAge = document.getElementById('field-age');
  const fieldArea = document.getElementById('field-area');
  const fieldPass = document.getElementById('field-pass');

  const errName = document.getElementById('err-name');
  const errMobile = document.getElementById('err-mobile');
  const errAge = document.getElementById('err-age');
  const errArea = document.getElementById('err-area');

  const summaryPassLabel = document.getElementById('summary-pass-label');
  const summaryPass = document.getElementById('summary-pass');
  const summaryTotal = document.getElementById('summary-total');
  const payBtn = document.getElementById('pay-btn');
  const proceedPayBtn = document.getElementById('proceedPayBtn');
  const backToStep1Btn = document.getElementById('backToStep1Btn');
  const doneCloseBtn = document.getElementById('doneCloseBtn');
  const bookingStep1 = document.getElementById('bookingStep1');
  const bookingStep2 = document.getElementById('bookingStep2');
  const step2AmountText = document.getElementById('step2AmountText');
  const fieldUtr = document.getElementById('field-utr');
  const fieldScreenshot = document.getElementById('field-screenshot');
  const uploadZone = document.getElementById('uploadZone');
  const uploadEmpty = document.getElementById('uploadEmpty');
  const uploadPreview = document.getElementById('uploadPreview');
  const screenshotPreviewImg = document.getElementById('screenshotPreviewImg');
  const screenshotFileName = document.getElementById('screenshotFileName');
  const screenshotFileSize = document.getElementById('screenshotFileSize');
  const removeShotBtn = document.getElementById('removeShotBtn');
  const errScreenshot = document.getElementById('err-screenshot');
  const errSubmit = document.getElementById('err-submit');
  const successBox = document.getElementById('booking-success');
  const bookingRefId = document.getElementById('bookingRefId');
  const bookingSummaryLine = document.getElementById('bookingSummaryLine');
  const copyUpiBtn = document.getElementById('copyUpiBtn');
  const upiIdText = document.getElementById('upiIdText');
  const upiDeepLink = document.getElementById('upiDeepLink');

  let preparedScreenshot = null; // { dataUrl, name, mime, sizeBytes }

  const PASS_OPTIONS = {
    '250': { label: '1 Person Pass', price: '₹250' },
    '450': { label: '2 Person Pass', price: '₹450' },
    '850': { label: '4 Person Pass', price: '₹850' },
    '150': { label: 'Student Pass', price: '₹150' },
  };

  // Fallback to direct uploaded image paths when opened via file:// without server copy
  document.querySelectorAll('img[data-fallback]').forEach((imgEl) => {
    const applyFallback = () => {
      const fb = imgEl.dataset.fallback;
      if (fb && imgEl.src !== fb) {
        imgEl.src = fb;
      }
    };
    imgEl.addEventListener('error', applyFallback);
    if (imgEl.complete && imgEl.naturalWidth === 0) {
      applyFallback();
    }
  });

  function showModalStep(step) {
    bookingStep1.hidden = step !== 1;
    bookingStep2.hidden = step !== 2;
    successBox.hidden = step !== 3;
    if (errSubmit) errSubmit.textContent = '';
    const bodyEl = form;
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function openModal(presetPassValue) {
    if (presetPassValue && PASS_OPTIONS[presetPassValue]) {
      fieldPass.value = presetPassValue;
      updatePrice();
    }
    if (!successBox.hidden) {
      form.reset();
      clearScreenshot();
      payBtn.disabled = false;
      payBtn.textContent = 'Submit Payment Proof';
      updatePrice();
      showModalStep(1);
    }
    lastFocused = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.classList.add('modal-open');
    fieldName.focus();
  }

  function closeModal() {
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    setTimeout(() => {
      if (!modal.classList.contains('is-open')) {
        modal.hidden = true;
      }
    }, 220);
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  openButtons.forEach((btn) =>
    btn.addEventListener('click', () => openModal(btn.dataset.passValue))
  );
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  if (copyUpiBtn && upiIdText) {
    copyUpiBtn.addEventListener('click', async () => {
      const id = upiIdText.textContent.trim();
      try {
        await navigator.clipboard.writeText(id);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(upiIdText);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('copy');
        sel.removeAllRanges();
      }
      copyUpiBtn.textContent = 'Copied ✓';
      copyUpiBtn.classList.add('is-copied');
      setTimeout(() => {
        copyUpiBtn.textContent = 'Copy';
        copyUpiBtn.classList.remove('is-copied');
      }, 2200);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
    if (e.key === 'Tab' && modal.classList.contains('is-open')) {
      const focusables = modal.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  function updatePrice() {
    const selected = PASS_OPTIONS[fieldPass.value] || PASS_OPTIONS['250'];
    const amount = PASS_OPTIONS[fieldPass.value] ? fieldPass.value : '250';
    if (summaryPassLabel) summaryPassLabel.textContent = selected.label;
    summaryPass.textContent = selected.price;
    summaryTotal.textContent = selected.price;
    if (proceedPayBtn) proceedPayBtn.textContent = `Proceed to Pay ${selected.price}`;
    if (step2AmountText) step2AmountText.textContent = selected.price;
    if (upiDeepLink) {
      upiDeepLink.href = `upi://pay?pa=8000535811-oa53-2@ibl&pn=Reyan%20Sharma&am=${amount}&cu=INR&tn=Shubh%20Arambh%204.0%20Pass`;
      upiDeepLink.textContent = `UPI App se ${selected.price} pay karein`;
    }
  }

  fieldPass.addEventListener('change', updatePrice);
  updatePrice();

  const nameRegex = /^[\p{L}\p{M}\s.'-]+$/u;

  function setError(input, errEl, message) {
    if (message) {
      input.classList.add('is-invalid');
      errEl.textContent = message;
      return false;
    }
    input.classList.remove('is-invalid');
    errEl.textContent = '';
    return true;
  }

  function validateName() {
    const val = fieldName.value.trim();
    if (val.length < 2) {
      return setError(fieldName, errName, 'Naam kam se kam 2 akshar ka ho');
    }
    if (!nameRegex.test(val)) {
      return setError(fieldName, errName, 'Naam mein sirf letters likhein');
    }
    return setError(fieldName, errName, '');
  }

  function validateMobile() {
    const val = fieldMobile.value.trim();
    if (!/^[6-9]\d{9}$/.test(val)) {
      return setError(
        fieldMobile,
        errMobile,
        '10 digit ka sahi mobile number likhein (6-9 se shuru)'
      );
    }
    return setError(fieldMobile, errMobile, '');
  }

  function validateAge() {
    const raw = fieldAge.value.trim();
    const num = Number(raw);
    if (!raw || !Number.isInteger(num) || num < 1 || num > 100) {
      return setError(fieldAge, errAge, 'Umar 1 se 100 ke beech likhein');
    }
    return setError(fieldAge, errAge, '');
  }

  function validateArea() {
    const val = fieldArea.value.trim();
    if (val.length > 0 && val.length < 2) {
      return setError(fieldArea, errArea, 'Area kam se kam 2 akshar ka ho');
    }
    return setError(fieldArea, errArea, '');
  }

  fieldMobile.addEventListener('input', () => {
    const digits = fieldMobile.value.replace(/\D/g, '').slice(0, 10);
    if (fieldMobile.value !== digits) {
      fieldMobile.value = digits;
    }
    if (fieldMobile.classList.contains('is-invalid')) validateMobile();
  });

  [
    [fieldName, validateName],
    [fieldMobile, validateMobile],
    [fieldAge, validateAge],
    [fieldArea, validateArea],
  ].forEach(([input, fn]) => {
    input.addEventListener('blur', fn);
    if (input !== fieldMobile) {
      input.addEventListener('input', () => {
        if (input.classList.contains('is-invalid')) fn();
      });
    }
  });

  // Screenshot compression & preview (keeps payload fast and under Vercel 4.5 MB limit)
  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function clearScreenshot() {
    preparedScreenshot = null;
    if (fieldScreenshot) fieldScreenshot.value = '';
    if (uploadPreview) uploadPreview.hidden = true;
    if (uploadEmpty) uploadEmpty.hidden = false;
    if (uploadZone) uploadZone.classList.remove('is-invalid');
    if (errScreenshot) errScreenshot.textContent = '';
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Image read error.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file.'));
        img.onload = () => {
          const maxDim = 1280;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const off = document.createElement('canvas');
          off.width = width;
          off.height = height;
          const offCtx = off.getContext('2d');
          offCtx.drawImage(img, 0, 0, width, height);

          let dataUrl = off.toDataURL('image/webp', 0.8);
          let mime = 'image/webp';
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = off.toDataURL('image/jpeg', 0.8);
            mime = 'image/jpeg';
          }

          const base64Len = dataUrl.split(',')[1]?.length || 0;
          const sizeBytes = Math.floor((base64Len * 3) / 4);
          if (sizeBytes > 3.2 * 1024 * 1024) {
            dataUrl = off.toDataURL('image/jpeg', 0.62);
            mime = 'image/jpeg';
          }

          const finalLen = dataUrl.split(',')[1]?.length || 0;
          const finalBytes = Math.floor((finalLen * 3) / 4);
          resolve({ dataUrl, name: file.name || 'payment-screenshot.jpg', mime, sizeBytes: finalBytes });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleScreenshotSelection(file) {
    if (!file) {
      clearScreenshot();
      return;
    }
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      clearScreenshot();
      uploadZone.classList.add('is-invalid');
      errScreenshot.textContent = 'Sirf JPG, PNG ya WebP image upload karein.';
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      clearScreenshot();
      uploadZone.classList.add('is-invalid');
      errScreenshot.textContent = 'Image 12 MB se chhoti honi chahiye.';
      return;
    }

    errScreenshot.textContent = 'Optimizing screenshot…';
    uploadZone.classList.remove('is-invalid');
    try {
      const processed = await compressImageFile(file);
      preparedScreenshot = processed;
      screenshotPreviewImg.src = processed.dataUrl;
      screenshotFileName.textContent = processed.name;
      screenshotFileSize.textContent = `${formatBytes(processed.sizeBytes)} · Ready`;
      uploadEmpty.hidden = true;
      uploadPreview.hidden = false;
      errScreenshot.textContent = '';
    } catch {
      clearScreenshot();
      uploadZone.classList.add('is-invalid');
      errScreenshot.textContent = 'Screenshot load nahi ho paya. Dusri image try karein.';
    }
  }

  if (fieldScreenshot) {
    fieldScreenshot.addEventListener('change', () => {
      handleScreenshotSelection(fieldScreenshot.files?.[0]);
    });
  }

  if (removeShotBtn) {
    removeShotBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      clearScreenshot();
      if (fieldScreenshot) fieldScreenshot.click();
    });
  }

  if (uploadZone) {
    ['dragenter', 'dragover'].forEach((evt) => {
      uploadZone.addEventListener(evt, (e) => {
        e.preventDefault();
        uploadZone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      uploadZone.addEventListener(evt, (e) => {
        e.preventDefault();
        uploadZone.classList.remove('is-dragover');
      });
    });
    uploadZone.addEventListener('drop', (e) => {
      const dropped = e.dataTransfer?.files?.[0];
      if (dropped) handleScreenshotSelection(dropped);
    });
  }

  // Step 1 -> Step 2 navigation
  function validateStep1() {
    const checks = [
      [fieldName, validateName()],
      [fieldMobile, validateMobile()],
      [fieldAge, validateAge()],
      [fieldArea, validateArea()],
    ];
    const firstInvalid = checks.find((c) => !c[1]);
    if (firstInvalid) {
      firstInvalid[0].focus();
      return false;
    }
    return true;
  }

  if (proceedPayBtn) {
    proceedPayBtn.addEventListener('click', () => {
      if (!validateStep1()) return;
      updatePrice();
      showModalStep(2);
    });
  }

  if (backToStep1Btn) {
    backToStep1Btn.addEventListener('click', () => showModalStep(1));
  }

  if (doneCloseBtn) {
    doneCloseBtn.addEventListener('click', closeModal);
  }

  // Final Submit -> POST /api/bookings (saves form + screenshot to live MongoDB)
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (bookingStep2.hidden) {
      if (validateStep1()) {
        updatePrice();
        showModalStep(2);
      }
      return;
    }

    if (!validateStep1()) {
      showModalStep(1);
      return;
    }

    if (!preparedScreenshot) {
      uploadZone.classList.add('is-invalid');
      errScreenshot.textContent = 'Payment ka successful screenshot upload karna zaroori hai.';
      uploadZone.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    errSubmit.textContent = '';
    payBtn.disabled = true;
    payBtn.textContent = 'Saving to database…';

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fieldName.value.trim(),
          mobile: fieldMobile.value.trim(),
          age: Number(fieldAge.value.trim()),
          area: fieldArea.value.trim(),
          passType: fieldPass.value,
          utr: fieldUtr ? fieldUtr.value.trim() : '',
          screenshotDataUrl: preparedScreenshot.dataUrl,
          screenshotName: preparedScreenshot.name,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        throw new Error(
          data?.error ||
            'Server connected nahi hai. Deploy on Vercel (with MONGODB_URI) or run "vercel dev" to save live bookings.'
        );
      }

      bookingRefId.textContent = data.bookingId;
      bookingSummaryLine.textContent = `${fieldName.value.trim()} · ${data.passLabel} · ₹${data.amount}`;
      showModalStep(3);
    } catch (err) {
      errSubmit.textContent =
        err?.message ||
        'Database save fail hua. Kripya internet check karein ya dubara try karein.';
      payBtn.disabled = false;
      payBtn.textContent = 'Submit Payment Proof';
    }
  });

  // Boot
  window.addEventListener('resize', resizeCanvases);
  resizeCanvases();
  updateProgressBar(currentProgress);
  initFramesSource();
  requestAnimationFrame(tick);
})();
