import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const radioScene=readFileSync(new URL('../src/js/scenes/radio-tuning.js',import.meta.url),'utf8');
const filmScene=readFileSync(new URL('../src/js/scenes/film-restoration.js',import.meta.url),'utf8');
const radioArt=readFileSync(new URL('../src/assets/minigames/radio-receiver.webp',import.meta.url));
const filmArt=readFileSync(new URL('../src/assets/minigames/film-projector.webp',import.meta.url));
test('film scene=readFileSync(new URL('../src/css/main.css',import.meta.url),'utf8');
test('radio scene uses the original accessible receiver artwork',()=>{
 assert.match(radioScene,/src="src\/assets\/minigames\/shortwave-receiver\.svg"/);
 assert.match(radioScene,/alt="Винтажный коротковолновый радиоприёмник Marconi/);
 assert.equal(radioArt.subarray(0,4).toString(),'RIFF'); assert.equal(radioArt.subarray(8,12).toString(),'WEBP');
 assert.match(radioArt,/id="cloth"/); assert.match(radioArt,/id="glass"/);
 assert.match(css,/\.radio-illustration img/);
});
test('film scene uses the original accessible projector artwork',()=>{
 assert.match(filmScene,/src="src\/assets\/minigames\/35mm-archive-projector\.svg"/);
 assert.match(filmScene,/alt="Архивный 35-миллиметровый кинопроектор/);
 assert.equal(filmArt.subarray(0,4).toString(),'RIFF'); assert.equal(filmArt.subarray(8,12).toString(),'WEBP');
 assert.match(filmArt,/stroke-dasharray="9 13"/); assert.match(filmArt,/BLACKFORD OPTICAL/);
 assert.match(css,/\.film-illustration img/);
});
test('artwork supplements rather than replaces interactive hardware controls',()=>{
 assert.match(radioScene,/class="radio-display"/); assert.match(radioScene,/class="radio-dial-wrap"/);
 assert.match(filmScene,/class="film-reel-stage"/); assert.match(filmScene,/class="film-gate"/);
});

test('scene markup does not contain escaped newline text before artwork figures',()=>{
 assert.doesNotMatch(radioScene,/\\n\s*<figure class="radio-illustration"/);
 assert.doesNotMatch(filmScene,/\\n\s*<figure class="film-illustration"/);
});
