// Android: the reminder switch must follow the learner's real answer to the permission dialog.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/core/notification-engine.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;

function setup({ dialogOpens, answer }) {
  let granted = false;
  let focused = true;
  const store = {};
  global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  global.document = { hasFocus: () => focused };
  global.window = {
    AndroidWidgetBridge: {
      postNotification() {},
      hasNotificationPermission: () => granted,
      requestNotificationPermission() {
        if (!dialogOpens) return;
        setTimeout(() => { focused = false; }, 100);
        setTimeout(() => { granted = answer; focused = true; }, 900);
      },
    },
  };
  const mod = { exports: {} };
  const stub = name => (name.endsWith('.json') ? [] : {
    setPref: (k, v) => localStorage.setItem(k, v),
    StorageManager: { setNotificationsEnabled() {} },
  });
  new Function('module', 'exports', 'require', code)(mod, mod.exports, stub);
  return mod.exports.NotificationEngine;
}

test('allowing the dialog turns reminders on', async () => {
  const engine = setup({ dialogOpens: true, answer: true });
  assert.strictEqual(engine.isActive(), false, 'must not look on before the learner allows it');
  assert.strictEqual(await engine.requestPermission(), 'granted');
  assert.strictEqual(engine.isActive(), true);
  engine.setEnabled(false);
  assert.strictEqual(engine.isActive(), false);
});

test('refusing the dialog keeps reminders off', async () => {
  const engine = setup({ dialogOpens: true, answer: false });
  assert.strictEqual(await engine.requestPermission(), 'denied');
  assert.strictEqual(engine.isActive(), false);
});

test('a phone that no longer shows the dialog counts as refused', async () => {
  const engine = setup({ dialogOpens: false, answer: false });
  assert.strictEqual(await engine.requestPermission(), 'denied');
});
