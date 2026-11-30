import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getMiniGameResultCue } from '../src/js/core/audio.js';

const audioSource = readFileSync(new URL('../src/js/core/audio.js', import.meta.url), 'utf8');
const scenes = {
  repair: readFileSync(new URL('../src/js/scenes/mechanical-repair.js', import.meta.url), 'utf8'),
  radio: readFileSync(new URL('../src/js/scenes/radio-tuning.js', import.meta.url), 'utf8'),
  film: readFileSync(new URL('../src/js/scenes/film-restoration.js', import.meta.url), 'utf8')
};

test('clean mini-game outcomes use the success cue', () => {
  assert.equal(getMiniGameResultCue('success'), 'success');
  assert.equal(getMiniGameResultCue('clear'), 'success');
});

test('damaged and unreadable outcomes use the failure cue', () => {
  assert.equal(getMiniGameResultCue('failure'), 'failure');
  assert.equal(getMiniGameResultCue('damaged'), 'failure');
  assert.equal(getMiniGameResultCue('unreadable'), 'failure');
});

test('partial outcomes do not falsely celebrate a full success or punish recovery', () => {
  assert.equal(getMiniGameResultCue('partial'), null);
  assert.equal(getMiniGameResultCue('fragmented'), null);
  assert.equal(getMiniGameResultCue(undefined), null);
  assert.equal(getMiniGameResultCue('unknown'), null);
});

test('mechanical repair plays restrained cues for inspection, spring handling and final outcome', () => {
  for (const cue of ['watch-inspect', 'watch-release', 'watch-align', 'watch-damage']) {
    assert.match(audioSource, new RegExp("'" + cue + "'\\s*:"));
  }
  assert.match(scenes.repair, /Audio\.playSfx\('watch-inspect'|actionCues/);
  assert.match(scenes.repair, /Audio\.playSfx\(getMiniGameResultCue\(session\.outcome\)\)/);
});

test('radio tuning has throttled tuning/static cues and a neutral partial-result cue', () => {
  for (const cue of ['radio-static', 'radio-tune', 'radio-fragment']) {
    assert.match(audioSource, new RegExp("'" + cue + "'\\s*:"));
  }
  assert.match(audioSource, /'radio-tune': 0\.14/);
  assert.match(scenes.radio, /Audio\.playSfx\('radio-tune'\)/);
  assert.match(scenes.radio, /Audio\.playSfx\('radio-static'\)/);
  assert.match(scenes.radio, /Audio\.playSfx\('radio-fragment'\)/);
});

test('film restoration plays transport, splice, damage and completion cues', () => {
  for (const cue of ['film-adjust', 'film-transport', 'film-splice', 'film-damage']) {
    assert.match(audioSource, new RegExp("'" + cue + "'\\s*:"));
  }
  assert.match(audioSource, /'film-adjust': 0\.16/);
  assert.match(scenes.film, /Audio\.playSfx\('film-transport'\)/);
  assert.match(scenes.film, /Audio\.playSfx\(ok \? 'film-splice' : 'film-damage'\)/);
  assert.match(scenes.film, /Audio\.playSfx\(getMiniGameResultCue\(result\.outcome\)\)/);
});
