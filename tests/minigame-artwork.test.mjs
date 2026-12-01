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
  assert.match(radioScene, /src="src\\/assets\\/minigames\\/radio-receiver\\.webp"/);
  assert.match(radioScene, /alt="Винтажный коротковолновый радиоприёмник Marconi/);
  assertWebp(radioArt, 'radio artwork');
  assert.match(css, /\\.radio-illustration img/);
});

test('film restoration uses the painted, accessible WebP projector artwork', () => {
  assert.match(filmScene, /src="src\\/assets\\/minigames\\/film-projector\\.webp"/);
  assert.match(filmScene, /alt="Архивный 35-миллиметровый кинопроектор/);
  assertWebp(filmArt, 'projector artwork');
  assert.match(css, /\\.film-illustration img/);
});

test('painted artwork supplements existing interactive mini-game controls', () => {
  assert.match(radioScene, /class="radio-display"/);
  assert.match(radioScene, /class="radio-dial-wrap"/);
  assert.match(filmScene, /class="film-reel-stage"/);
  assert.match(filmScene, /class="film-gate"/);
});

test('painted assets are precached and SVG mockups are no longer referenced by the scenes', () => {
  assert.match(serviceWorker, /dead-calm-visual-v128/);
  assert.match(serviceWorker, /\\/src\\/assets\\/minigames\\/radio-receiver\\.webp/);
  assert.match(serviceWorker, /\\/src\\/assets\\/minigames\\/film-projector\\.webp/);
  assert.doesNotMatch(radioScene, /shortwave-receiver\\.svg/);
  assert.doesNotMatch(filmScene, /35mm-archive-projector\\.svg/);
});

test('scene markup contains real line breaks before the film machine', () => {
  assert.doesNotMatch(filmScene, /\\\\n\\s*<div class="film-machine/);
});
