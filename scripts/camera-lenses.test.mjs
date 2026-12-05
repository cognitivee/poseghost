import assert from 'node:assert/strict';
import test from 'node:test';

import { getRearLenses, neutralZoom, resolveLens } from '../src/utils/cameraLenses.ts';

const device = (id, type, position = 'back', isVirtualDevice = false) => ({
  id,
  type,
  position,
  isVirtualDevice,
});
const main = device('main', 'wide-angle');
const ultra = device('ultra', 'ultra-wide-angle');
const tele = device('tele', 'telephoto');
const front = device('selfie', 'wide-angle', 'front');
const logical = {
  ...device('logical', 'triple', 'back', true),
  physicalDevices: [ultra, main, tele],
};

test('only enumerated hardware lenses get physical labels and main wins the default', () => {
  const rear = getRearLenses([front, tele, logical, ultra, main], logical, new Set());
  assert.equal(rear.defaultDevice, main);
  assert.deepEqual(
    rear.options.map(({ device, label }) => [device.id, label]),
    [
      ['ultra', 'Ultrawide'],
      ['main', 'Main'],
      ['tele', 'Telephoto'],
    ],
  );
});

test('logical members and depth devices never become switches', () => {
  const rear = getRearLenses(
    [front, logical, device('tof', 'time-of-flight-depth')],
    logical,
    new Set(),
  );
  assert.deepEqual(rear.options, [{ device: logical, label: 'Rear auto' }]);
  assert.equal(resolveLens(rear, front, 'back', 'tele'), logical);
  const virtualRole = device('virtual-wide', 'wide-angle', 'back', true);
  assert.deepEqual(getRearLenses([virtualRole], virtualRole, new Set()).options, [
    { device: virtualRole, label: 'Rear auto' },
  ]);
});

test('selects a viable fallback when a rear session fails or a lens disappears', () => {
  const unavailable = new Set(['tele']);
  const rear = getRearLenses([main, logical, tele], logical, unavailable);
  assert.equal(resolveLens(rear, front, 'back', 'tele'), main);
  const noMain = getRearLenses([main, logical, tele], logical, new Set(['main']));
  assert.equal(resolveLens(noMain, front, 'back', 'main'), logical);
  assert.equal(
    resolveLens(getRearLenses([], undefined, unavailable), front, 'back', 'tele'),
    front,
  );
});

test('a front round trip preserves the rear selection and front absence preserves rear', () => {
  const rear = getRearLenses([main, tele], main, new Set());
  assert.equal(resolveLens(rear, front, 'front', 'tele'), front);
  assert.equal(resolveLens(rear, front, 'back', 'tele'), tele);
  assert.equal(resolveLens(rear, undefined, 'front', 'tele'), tele);
});

test('neutral zoom clamps to the new device range reset', () => {
  assert.equal(neutralZoom(0.5, 8), 1);
  assert.equal(neutralZoom(1.3, 8), 1.3);
  assert.equal(neutralZoom(0.4, 0.8), 0.8);
});
