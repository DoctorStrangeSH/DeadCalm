import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const radioScene = readFileSync(new URL('../src/js/scenes/radio-tuning.js', import.meta.url), 'utf8');
const filmScene = readFileSync(new URL('../src/js/scenes/film-restoration.js', import.meta.url), 'utf8');
const radioArt = readFileSync(new URL('../src/assets/minigames/radio-receiver.webp', import.meta.url));
const filmArt = readFileSync(new URL('../src/assets/minigames/film-projector.webp', import.meta.url));
const serviceWorker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/css/main.css', import.meta.url), 'utf8');

function assertWebp(buffer, label) {
  assert.equal(buffer.subarray(0, 4).toString('ascii'), 'RIFF', label + ' RIFF signature');
  assert.equal(buffer.subarray(8, 12).toString('ascii'), 'WEBP', label + ' WEBP signature');
}

test('radio tuning uses the painted, accessible WebP receiver artwork', () => {
  assert.ok(radioScene.includes('src="src/assets/minigames/radio-receiver.webp"'));
  assert.ok(radioScene.includes('alt="Винтажный коротковолновый радиоприёмник Marconi'));
  assertWebp(radioArt, 'radio artwork');
  assert.ok(css.includes('.radio-illustration img'));
});

test('film restoration uses the painted, accessible WebP projector artwork', () => {
  assert.ok(filmScene.includes('src="src/assets/minigames/film-projector.webp"'));
  assert.ok(filmScene.includes('alt="Архивный 35-миллиметровый кинопроектор'));
  assertWebp(filmArt, 'projector artwork');
  assert.ok(css.includes('.film-illustration img'));
});

test('painted artwork supplements existing interactive mini-game controls', () => {
  assert.ok(radioScene.includes('class="radio-display"'));
  assert.ok(radioScene.includes('class="radio-dial-wrap"'));
  assert.ok(filmScene.includes('class="film-reel-stage"'));
  assert.ok(filmScene.includes('class="film-gate"'));
});

test('painted assets are precached and SVG mockups are no longer referenced by the scenes', () => {
  assert.ok(serviceWorker.includes('dead-calm-visual-v128'));
  assert.ok(serviceWorker.includes('/src/assets/minigames/radio-receiver.webp'));
  assert.ok(serviceWorker.includes('/src/assets/minigames/film-projector.webp'));
  assert.ok(!radioScene.includes('shortwave-receiver.svg'));
  assert.ok(!filmScene.includes('35mm-archive-projector.svg'));
});

test('film scene markup uses a real line break before the machine', () => {
  assert.ok(!filmScene.includes('\\\\n            <div class="film-machine'));
});
