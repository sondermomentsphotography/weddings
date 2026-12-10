/* Reveal scheduled content using an absolute timestamp, regardless of visitor timezone. */
(() => {
  const items = Array.from(document.querySelectorAll('[data-show-from]')).map(element => ({
    element,
    startsAt: Date.parse(element.dataset.showFrom),
  }));
  if (!items.length) return;

  let timer;
  function sync() {
    clearTimeout(timer);
    const now = Date.now();
    let nextChange = Infinity;
    items.forEach(({ element, startsAt }) => {
      // Invalid schedules stay hidden.
      element.hidden = !Number.isFinite(startsAt) || now < startsAt;
      if (startsAt > now) nextChange = Math.min(nextChange, startsAt);
    });
    if (Number.isFinite(nextChange)) {
      // Browser timers cannot safely exceed about 24.8 days.
      timer = setTimeout(sync, Math.min(nextChange - now, 2147483647));
    }
  }
  sync();
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
})();
