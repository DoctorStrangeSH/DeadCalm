import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('mobile viewport preserves pinch zoom for accessibility', () => {
  const viewport = html.match(/<meta\s+name="viewport"\s+content="([^"]+)"/i)?.[1];
  assert.ok(viewport, 'viewport metadata must be present');
  assert.match(viewport, /width=device-width/);
  assert.match(viewport, /initial-scale=1(?:\.0)?/);
  assert.match(viewport, /viewport-fit=cover/);
  assert.doesNotMatch(viewport, /user-scalable\s*=\s*no/i);
  assert.doesNotMatch(viewport, /maximum-scale\s*=\s*1(?:\.0)?/i);
});


test('mobile layout uses the dynamic viewport when the browser supports it', () => {
  const styles = readFileSync(new URL('../src/css/main.css', import.meta.url), 'utf8');
  assert.match(styles, /@supports\s*\(height:\s*100dvh\)/);
  assert.match(styles, /body\s*\{\s*height:\s*100dvh;/);
  assert.match(styles, /#game-root\s*\{\s*min-height:\s*100dvh;/);
});
