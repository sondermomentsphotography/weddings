const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const award = JSON.parse(fs.readFileSync(path.join(root, 'content/award.json'), 'utf8'));
let source;
const start = Date.parse(award.publishAt);
assert.equal(start, Date.parse('2026-12-11T10:00:00Z'), 'Noon in Helsinki in December is 10:00 UTC');

function page(now) {
  const items = [award.publishAt, 'invalid'].map(showFrom => ({
    dataset: { showFrom }, hidden: true,
  }));
  const events = {};
  const timers = new Map();
  let timerId = 0;
  const context = {
    document: {
      querySelectorAll: () => items,
      addEventListener: (event, fn) => { events[event] = fn; },
    },
    window: { addEventListener: (event, fn) => { events[event] = fn; } },
    Date: { parse: Date.parse, now: () => now },
    setTimeout: (fn, delay) => { timers.set(++timerId, { fn, delay }); return timerId; },
    clearTimeout: id => timers.delete(id),
  };
  vm.runInNewContext(source, context);
  return { items, events, timers, setNow: value => { now = value; } };
}

for (const file of ['js/scheduled-content.js', 'dist/js/scheduled-content.js']) {
  source = fs.readFileSync(path.join(root, file), 'utf8');
  const before = page(start - 1);
  assert.ok(before.items.every(item => item.hidden), 'No early banner flash');
  assert.equal(before.timers.size, 1);
  const timer = [...before.timers.values()][0];
  assert.equal(timer.delay, 1);
  before.setNow(start);
  timer.fn();
  assert.deepEqual(before.items.map(item => item.hidden), [false, true], 'Reveal the banner at noon');
  assert.equal(before.timers.size, 0, 'No repeating work after reveal');
  for (const now of [start, start + 86400000]) {
    assert.deepEqual(page(now).items.map(item => item.hidden), [false, true]);
  }
  for (const event of ['visibilitychange', 'pageshow']) {
    const sleeping = page(start - 3600000);
    sleeping.setNow(start + 60000);
    sleeping.events[event]();
    assert.equal(sleeping.items[0].hidden, false, `${event}: catch up after browser suspension`);
  }
  const distant = page(start - 40 * 86400000);
  assert.equal([...distant.timers.values()][0].delay, 2147483647, 'Cap long browser timers');
}
for (const lang of ['fi', 'en']) {
  const visit = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (entry.name === 'index.html') {
        const html = fs.readFileSync(file, 'utf8');
        assert.equal(html.split(`data-show-from="${award.publishAt}" hidden`).length - 1, 1, file);
        assert.ok(html.includes('src="/js/scheduled-content.js" defer'), file);
        assert.ok(!html.includes('footer-award'), file);
      }
    }
  };
  visit(path.join(root, 'dist', lang));
}
console.log('PASS: Helsinki noon reveal, hidden before start, open/suspended pages, safe timers and production assets.');
