(() => {
  'use strict';
  const sections = Array.isArray(window.SITE_SECTIONS) ? window.SITE_SECTIONS : [];
  const sectionById = new Map(sections.map(section => [section.id, section]));
  const pageContent = document.getElementById('page-content');
  const modal = document.getElementById('section-modal');
  const modalWindow = modal.querySelector('.modal-window');
  const modalScroller = document.getElementById('modal-scroller');
  const modalContent = document.getElementById('modal-content');
  const title = document.getElementById('modal-title');
  const viewer = document.getElementById('image-viewer');
  const viewerImage = document.getElementById('viewer-image');
  const viewerStatus = document.getElementById('viewer-status');
  const viewerViewport = document.getElementById('viewer-viewport');
  const viewerClose = viewer.querySelector('.viewer-close');
  const viewerStage = viewer.querySelector('.viewer-stage');
  const prev = document.getElementById('prev-section');
  const next = document.getElementById('next-section');
  const sectionPosition = document.getElementById('section-position');
  const bengaliNumber = value => String(value).padStart(2, '0').replace(/\d/g, digit => '০১২৩৪৫৬৭৮৯'[Number(digit)]);
  let current = null;
  let trigger = null;
  let viewerTrigger = null;

  function renderSection(id, focus = true) {
    const data = sectionById.get(id);
    const tpl = document.getElementById('content-' + id);
    if (!data || !tpl) return hideSection();
    closeViewer();
    const changing = current !== id;
    current = id;
    title.textContent = data.title;
    modalContent.replaceChildren(tpl.content.cloneNode(true));
    modalContent.dataset.section = id;
    modalContent.querySelectorAll('.content-image img').forEach(img => {
      img.setAttribute('role', 'button');
      img.setAttribute('aria-haspopup', 'dialog');
      img.setAttribute('aria-controls', 'image-viewer');
      img.setAttribute('aria-label', (img.alt || 'ছবি') + ' — মূল আকারে দেখতে খুলুন');
      img.tabIndex = 0;
    });
    const index = sections.findIndex(section => section.id === id);
    if (sectionPosition) {
      sectionPosition.textContent = bengaliNumber(index + 1) + ' / ' + bengaliNumber(sections.length);
      sectionPosition.setAttribute('aria-label', 'বিভাগ ' + bengaliNumber(index + 1) + ', মোট ' + bengaliNumber(sections.length));
    }
    prev.disabled = index === 0;
    next.disabled = index === sections.length - 1;
    prev.setAttribute('aria-label', index > 0 ? 'পূর্ববর্তী বিভাগ: ' + sections[index - 1].title : 'পূর্ববর্তী বিভাগ নেই');
    next.setAttribute('aria-label', index + 1 < sections.length ? 'পরবর্তী বিভাগ: ' + sections[index + 1].title : 'পরবর্তী বিভাগ নেই');
    modal.hidden = false;
    if (pageContent) pageContent.inert = true;
    document.body.classList.add('modal-open');
    if (changing) modalScroller.scrollTop = 0;
    if (focus) modalWindow.focus({preventScroll: true});
  }
  function hideSection() {
    if (!current && modal.hidden) return;
    current = null;
    modal.hidden = true;
    closeViewer();
    if (pageContent) pageContent.inert = false;
    document.body.classList.remove('modal-open');
    if (trigger && document.contains(trigger)) trigger.focus({preventScroll:true});
  }
  function currentHashId() { return decodeURIComponent(location.hash.slice(1)); }
  function sync() {
    const id = currentHashId();
    if (sectionById.has(id)) renderSection(id);
    else hideSection();
  }
  function openSection(id) {
    if (!sectionById.has(id)) return;
    if (id === current) return;
    try { history.pushState({sectionId: id}, '', '#' + id); }
    catch (_) { location.hash = id; }
    renderSection(id);
  }
  function closeSection() {
    if (!current) return;
    if (history.state && history.state.sectionId) {
      history.back();
    } else {
      try { history.replaceState(null, '', location.pathname + location.search); }
      catch (_) { location.hash = ''; }
      hideSection();
    }
  }
  function showViewer(img) {
    if (!(img instanceof HTMLImageElement)) return;
    viewerTrigger = img;
    viewerImage.alt = img.alt || 'বড় ছবি';
    viewer.hidden = false;
    viewer.dataset.state = 'loading';
    viewerViewport.setAttribute('aria-busy', 'true');
    if (viewerStatus) {
      viewerStatus.textContent = 'মূল ছবিটি লোড হচ্ছে…';
      viewerStatus.hidden = false;
    }
    modal.inert = true;
    viewerViewport.scrollLeft = 0;
    viewerViewport.scrollTop = 0;
    // Only a tap or keyboard activation requests the full-resolution photo.
    viewerImage.src = img.dataset.original || img.currentSrc || img.src;
    updateViewerLoadState();
    viewerClose.focus({preventScroll:true});
  }
  function updateViewerLoadState() {
    if (viewer.hidden || !viewerImage.getAttribute('src') || !viewerImage.complete || !viewerImage.naturalWidth) return;
    viewer.dataset.state = 'ready';
    viewerViewport.setAttribute('aria-busy', 'false');
    if (viewerStatus) viewerStatus.hidden = true;
  }
  viewerImage.addEventListener('load', updateViewerLoadState);
  viewerImage.addEventListener('error', () => {
    if (viewer.hidden || !viewerImage.getAttribute('src') || !viewerImage.complete || viewerImage.naturalWidth) return;
    viewer.dataset.state = 'error';
    viewerViewport.setAttribute('aria-busy', 'false');
    if (viewerStatus) {
      viewerStatus.textContent = 'ছবিটি লোড হয়নি। বন্ধ করে আবার চেষ্টা করুন।';
      viewerStatus.hidden = false;
    }
  });
  function closeViewer() {
    if (viewer.hidden) return;
    viewer.hidden = true;
    modal.inert = false;
    viewerImage.removeAttribute('src');
    delete viewer.dataset.state;
    viewerViewport.setAttribute('aria-busy', 'false');
    if (viewerStatus) viewerStatus.hidden = true;
    if (viewerTrigger && viewerTrigger.isConnected && !modal.hidden) {
      viewerTrigger.focus({preventScroll:true});
    }
    viewerTrigger = null;
  }
  document.querySelectorAll('.topic-tile').forEach(button => {
    button.addEventListener('click', () => {trigger = button; openSection(button.dataset.section);});
  });
  document.getElementById('modal-close').addEventListener('click', closeSection);
  document.getElementById('modal-x').addEventListener('click', closeSection);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeSection();
    const img = event.target.closest('.content-image img');
    if (img) showViewer(img);
  });
  modalContent.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.content-image img')) {
      event.preventDefault(); showViewer(event.target);
    }
  });
  prev.addEventListener('click', () => {
    const i=sections.findIndex(x=>x.id===current);
    if (i>0) openSection(sections[i-1].id);
  });
  next.addEventListener('click', () => {
    const i=sections.findIndex(x=>x.id===current);
    if (i>=0 && i<sections.length-1) openSection(sections[i+1].id);
  });
  viewerClose.addEventListener('click', closeViewer);
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === viewerStage) closeViewer();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    if (event.shiftKey && document.activeElement === viewerClose) {
      event.preventDefault();
      viewerViewport.focus({preventScroll:true});
    } else if (!event.shiftKey && document.activeElement === viewerViewport) {
      event.preventDefault();
      viewerClose.focus({preventScroll:true});
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !modal.hidden && viewer.hidden) {
      const focusable = Array.from(modalWindow.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!first) {
        event.preventDefault();
        modalWindow.focus({preventScroll:true});
      } else if (event.shiftKey && (active === first || !focusable.includes(active))) {
        event.preventDefault();
        last.focus({preventScroll:true});
      } else if (!event.shiftKey && (active === last || !focusable.includes(active))) {
        event.preventDefault();
        first.focus({preventScroll:true});
      }
    }
    if (event.key === 'Escape') {
      if (!viewer.hidden) closeViewer();
      else if (!modal.hidden) closeSection();
    }
  });
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  sync();
})();

;(() => {
  const captions = [...document.querySelectorAll('.speech-attribution')];
  function fit() {
    for (const caption of captions) {
      if (!caption.clientWidth) continue;
      for (const line of caption.querySelectorAll('.speech-line')) {
        const range = document.createRange();
        range.selectNodeContents(line);
        let low = 1, high = 18;
        for (let i = 0; i < 12; i++) {
          const mid = (low + high) / 2;
          line.style.fontSize = mid + 'px';
          if (range.getBoundingClientRect().width <= caption.clientWidth - 2) low = mid;
          else high = mid;
        }
        line.style.fontSize = (Math.floor(low * 10) / 10) + 'px';
      }
    }
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; fit(); });
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  if (document.fonts) document.fonts.ready.then(schedule);
  if (window.ResizeObserver) {
    const widths = new WeakMap();
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (widths.get(entry.target) !== width) { widths.set(entry.target, width); schedule(); }
      }
    });
    captions.forEach(caption => observer.observe(caption));
  }
  schedule();
})();

;(() => {
  const rows = [...document.querySelectorAll('.principles-pills')];
  function fit() {
    for (const row of rows) {
      if (!row.clientWidth) continue;
      const items = [...row.children];
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      let low = 1, high = 18;
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        row.style.fontSize = mid + 'px';
        const width = items.reduce((sum, item) => sum + item.getBoundingClientRect().width, 0) + gap * (items.length - 1);
        if (width <= row.clientWidth - 2) low = mid; else high = mid;
      }
      row.style.fontSize = Math.floor(low * 10) / 10 + 'px';
    }
  }
  let pending = false;
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; fit(); }); } }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  if (document.fonts) document.fonts.ready.then(schedule);
  if (window.ResizeObserver) {
    const widths = new WeakMap();
    const observer = new ResizeObserver(entries => { for (const entry of entries) { const width = entry.contentRect.width; if (widths.get(entry.target) !== width) { widths.set(entry.target, width); schedule(); } } });
    rows.forEach(row => observer.observe(row));
  }
  schedule();
})();

;(() => {
  const lines = [...document.querySelectorAll('.footer .auto-fit-text')];
  function fit() {
    for (const line of lines) {
      if (!line.clientWidth) continue;
      const range = document.createRange();
      range.selectNodeContents(line);
      let low = 1, high = Number(line.dataset.maxFont) || 18;
      for (let i = 0; i < 14; i++) {
        const mid = (low + high) / 2;
        line.style.fontSize = mid + 'px';
        if (range.getBoundingClientRect().width <= line.clientWidth + 0.5) low = mid;
        else high = mid;
      }
      line.style.fontSize = Math.floor(low * 10) / 10 + 'px';
    }
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; fit(); });
  }
  window.addEventListener('load', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  if (document.fonts) document.fonts.ready.then(schedule);
  if (window.ResizeObserver) {
    const widths = new WeakMap();
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        if (widths.get(entry.target) !== width) {
          widths.set(entry.target, width); schedule();
        }
      }
    });
    lines.forEach(line => observer.observe(line));
  }
  schedule();
})();
