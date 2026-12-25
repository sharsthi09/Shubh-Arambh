(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // DOM refs
  const siteHeader = document.getElementById('siteHeader');
  const headerProgressBar = document.getElementById('headerProgressBar');
  const loaderOverlay = document.getElementById('loaderOverlay');
  const loaderFill = document.getElementById('loaderFill');
  const loaderCount = document.getElementById('loaderCount');
  const stickyBottomBar = document.getElementById('stickyBottomBar');
  const heroVideo = document.getElementById('heroVideo');

  // =====================================================
  // SPLASH LOADER (hides once the hero video can play)
  // =====================================================
  const MIN_SPLASH_MS = 1200;
  const MAX_SPLASH_MS = 3500;
  const splashStartTime = performance.now();
  let loaderHidden = false;

  function hideLoader() {
    if (loaderHidden) return;
    const wait = Math.max(0, MIN_SPLASH_MS - (performance.now() - splashStartTime));
    setTimeout(() => {
      loaderHidden = true;
      loaderOverlay.classList.add('hidden');
    }, wait);
  }

  function setLoaderProgress(pct) {
    const v = Math.max(0, Math.min(100, Math.round(pct)));
    loaderFill.style.width = `${v}%`;
    loaderCount.textContent = `${v}%`;
  }

  // =====================================================
  // HERO VIDEO
  // =====================================================
  function initHeroVideo() {
    if (!heroVideo) {
      hideLoader();
      return;
    }

    const safetyTimer = setTimeout(hideLoader, MAX_SPLASH_MS);
    const onReady = () => {
      clearTimeout(safetyTimer);
      hideLoader();
    };
    heroVideo.addEventListener('canplay', onReady, { once: true });
    heroVideo.addEventListener('error', onReady, { once: true });
    heroVideo.addEventListener('progress', () => {
      if (heroVideo.duration && heroVideo.buffered.length) {
        const end = heroVideo.buffered.end(heroVideo.buffered.length - 1);
        setLoaderProgress((end / heroVideo.duration) * 100);
      }
    });

    if (prefersReducedMotion) {
      heroVideo.pause();
    } else {
      heroVideo.play().catch(() => {});
    }
  }

  // =====================================================
  // HEADER / BOTTOM BAR / PAGE PROGRESS (on scroll)
  // =====================================================
  function updateScrollUI() {
    siteHeader.classList.toggle('scrolled', window.scrollY > 80);

    if (stickyBottomBar) {
      stickyBottomBar.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.55);
    }

    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    headerProgressBar.style.width = `${(progress * 100).toFixed(2)}%`;
  }

  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        updateScrollUI();
        scrollTicking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', updateScrollUI);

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
  initHeroVideo();
  updateScrollUI();
})();