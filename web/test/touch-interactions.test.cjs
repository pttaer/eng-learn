const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A stand-in for a button or text box: events, a class list and whether it is still on the page. */
function fakeElement() {
  const el = new EventTarget();
  const classes = new Set();
  const attrs = {};
  return Object.assign(el, {
    isConnected: true, style: {}, dataset: {}, children: [], value: '',
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c), toggle() {} },
    setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: (k) => attrs[k] ?? null,
    appendChild(child) { el.children.push(child); return child; },
    remove() { el.isConnected = false; },
    focus() {},
  });
}

const fire = (target, type, props = {}) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));

function holdSetup() {
  const app = loadApp();
  const { attachHoldButton } = app.load('core/gesture-kit.ts');
  const log = [];
  const make = () => {
    const btn = fakeElement();
    attachHoldButton(btn, {
      holdMs: 20,
      onHoldStart: () => log.push('start'),
      onHoldEnd: () => log.push('end'),
      onTap: () => log.push('tap'),
    });
    return btn;
  };
  return { log, make, window: app.window };
}

test('hold button: a short press is one tap', async () => {
  const { log, make, window } = holdSetup();
  const btn = make();
  fire(btn, 'pointerdown', { button: 0, pointerId: 1 });
  fire(window, 'pointerup', { pointerId: 1 });
  fire(btn, 'click');
  await wait(40);
  assert.deepEqual(log, ['tap']);
});

test('hold button: letting go ends the hold and is not also a tap', async () => {
  const { log, make, window } = holdSetup();
  const btn = make();
  fire(btn, 'pointerdown', { button: 0, pointerId: 1 });
  await wait(40);
  fire(window, 'pointerup', { pointerId: 1 });
  fire(btn, 'click');
  assert.deepEqual(log, ['start', 'end']);
});

test('hold button: still ends when the screen drew a new button under the finger', async () => {
  const { log, make, window } = holdSetup();
  const btn = make();
  fire(btn, 'pointerdown', { button: 0, pointerId: 1 });
  await wait(40);
  btn.isConnected = false;
  const redrawn = make();
  fire(window, 'pointerup', { pointerId: 1 });
  fire(redrawn, 'click');
  assert.deepEqual(log, ['start', 'end']);
});

test('hold button: does not start after the learner has left the screen', async () => {
  const { log, make } = holdSetup();
  const btn = make();
  fire(btn, 'pointerdown', { button: 0, pointerId: 1 });
  btn.isConnected = false;
  await wait(40);
  assert.deepEqual(log, []);
});

test('bottom sheet: Back closes it and leaves the screen alone', () => {
  const app = loadApp({ createElement: fakeElement });
  const { openBottomSheet } = app.load('core/mobile-ui-kit.ts');
  const { backStack } = app.load('core/back-stack.ts');
  let left = 0;
  let closed = 0;
  backStack.setRouteBackHandler(() => { left++; return true; });

  openBottomSheet({ title: 'Level', onClose: () => { closed++; } });
  backStack.handleBack();
  assert.deepEqual({ closed, left }, { closed: 1, left: 0 });

  // Closed with its own button: the next Back belongs to the screen again
  openBottomSheet({ title: 'Level', onClose: () => { closed++; } })();
  backStack.handleBack();
  assert.deepEqual({ closed, left }, { closed: 2, left: 1 });
});

test('drag-to-change pickers stay out: scrolling a page must never change the level', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  for (const f of ['core/gesture-kit.ts', 'core/progressive-guide.ts', 'modules/settings-dossier.ts']) {
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), /attachWheelScrub/, f);
  }
});

test('app tour: Back still closes it after the move to Today cleared the Back handlers', () => {
  const app = loadApp({ createElement: fakeElement });
  const { SpotlightTour } = app.load('core/spotlight-tour.ts');
  const { backStack } = app.load('core/back-stack.ts');
  SpotlightTour.listenForBack();
  assert.equal(backStack.size, 0, 'a closed tour does not listen');
  SpotlightTour.active = true;
  backStack.clear();
  SpotlightTour.listenForBack();
  assert.equal(backStack.handleBack(), true);
  assert.equal(SpotlightTour.active, false);
});
