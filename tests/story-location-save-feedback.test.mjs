import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/js/components/story-location.js', import.meta.url), 'utf8');

test('story location does not claim an evidence reward when persistence fails', () => {
  const start = source.indexOf("container.querySelector('#btn-story-action')");
  const end = source.indexOf('\n  });', start);
  const action = source.slice(start, end);

  assert.match(action, /const saved = GameState\.addClue\(catalog\)/);
  assert.match(action, /if \(!saved && !GameState\.hasClue\(clue\)\)/);
  assert.match(action, /Не удалось сохранить материал/);
  assert.match(action, /setAttribute\('role', 'alert'\)/);
  assert.ok(action.indexOf('if (!saved && !GameState.hasClue(clue))') < action.indexOf("'Материал добавлен в дело.'"),
    'success feedback must only be shown after the clue is confirmed in state');
});

test('story location keeps a collected clue idempotent on revisits', () => {
  assert.match(source, /if \(GameState\.hasClue\(clue\)\) \{/);
  assert.match(source, /Эта запись уже сохранена в материалах дела/);
});
