import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const repair = readFileSync(new URL('../src/js/scenes/mechanical-repair.js', import.meta.url), 'utf8');
const radio = readFileSync(new URL('../src/js/scenes/radio-tuning.js', import.meta.url), 'utf8');
const film = readFileSync(new URL('../src/js/scenes/film-restoration.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../src/css/main.css', import.meta.url), 'utf8');
const watchAsset = readFileSync(new URL('../src/assets/minigames/mechanical-watch.svg', import.meta.url), 'utf8');

test('mechanical repair uses an authored animated watch illustration with reduced-motion support', () => {
  assert.match(repair, /src="src\/assets\/minigames\/mechanical-watch\.svg"/);
  assert.match(repair, /role="img" aria-label="Разобранный механизм карманных часов/);
  assert.match(watchAsset, /<title id="title">Разобранный механизм карманных часов/);
  assert.match(watchAsset, /id="gear-left"/);
  assert.match(watchAsset, /id="gear-right"/);
  assert.match(watchAsset, /id="mainspring"/);
  assert.match(watchAsset, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(styles, /\.repair-watch-asset\{display:block;width:min\(78%,440px\)/);
});

test('radio tuning needle and signal lamps respond smoothly and respect reduced motion', () => {
  assert.match(styles, /\.radio-needle \{\s*transition: left \.18s ease-out;/);
  assert.match(styles, /\.radio-bar \{\s*transition: opacity \.16s ease-out, background-color \.16s ease-out, box-shadow \.16s ease-out;/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.radio-needle,\s*\.radio-bar \{\s*transition: none !important;/);
});

test('mechanical repair restores keyboard focus to the next available action after rerender', () => {
  assert.match(repair, /role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(repair, /paint\(feedback\);\s*container\.querySelector\('\[data-action\]'\)\?\.focus\(\);/);
});

test('radio tuning exposes changing frequency and filter values to assistive technology', () => {
  assert.match(radio, /aria-valuetext="\$\{session\.frequency\.toFixed\(1\)\} мегагерц"/);
  assert.match(radio, /aria-valuetext="\$\{session\.filter\} процентов"/);
  assert.match(radio, /frequency\.setAttribute\('aria-valuetext', session\.frequency\.toFixed\(1\) \+ ' мегагерц'\)/);
  assert.match(radio, /filter\.setAttribute\('aria-valuetext', session\.filter \+ ' процентов'\)/);
  assert.match(radio, /id="radio-feedback" role="status" aria-live="polite" aria-atomic="true"/);
});

test('film reels rotate only while transport is safe and stop for reduced motion', () => {
  assert.match(film, /film-machine \$\{safe\?'transport-running':''\}/);
  assert.match(film, /classList\.toggle\('transport-running', ok\)/);
  assert.match(styles, /\.film-machine\.transport-running \.film-reel\.reel-left \{\s*animation: film-reel-turn 12s linear infinite;/);
  assert.match(styles, /\.film-machine\.transport-running \.film-reel\.reel-right \{\s*animation: film-reel-turn-reverse 17s linear infinite;/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.film-machine\.transport-running \.film-reel,/);
});

test('film restoration exposes changing transport and tool values to assistive technology', () => {
  assert.match(film, /tension\.setAttribute\('aria-valuetext', session\.tension \+ ' процентов'\)/);
  assert.match(film, /speed\.setAttribute\('aria-valuetext', session\.speed \+ ' раза'\)/);
  assert.match(film, /tool\.setAttribute\('aria-valuetext', String\(value\)\)/);
  assert.match(film, /id="film-feedback" role="status" aria-live="polite" aria-atomic="true"/);
});

test('radio and film range controls provide larger touch targets and visible keyboard focus', () => {
  assert.match(styles, /\.radio-range,\s*\.film-range \{\s*min-height: 44px;/);
  assert.match(styles, /\.radio-range::-webkit-slider-thumb,\s*\.film-range::-webkit-slider-thumb \{\s*width: 28px;\s*height: 28px;/);
  assert.match(styles, /\.radio-range::-moz-range-thumb,\s*\.film-range::-moz-range-thumb \{\s*width: 28px;\s*height: 28px;/);
  assert.match(styles, /\.radio-range:focus-visible/);
  assert.match(styles, /\.film-range:focus-visible/);
});
