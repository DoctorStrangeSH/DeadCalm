import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../src/js/core/state.js';
import { Storage } from '../src/js/core/storage.js';

test('real GameState advances only through evidence-complete days and synchronizes location flags', () => {
  const keys = ['player', 'currentCase', 'campaign', 'flags', 'relationships', 'npcMemory',
    'socialGraph', 'knowledgeLedger', 'npcDailyLife', 'miniGameProgress', 'notebook',
    'settings', 'saveBlocked'];
  const previousState = Object.fromEntries(keys.map(key => [key, GameState[key]]));
  const previousSave = Storage.save;

  try {
    Storage.save = () => true;
    GameState.saveBlocked = false;
    GameState.campaign = { caseId: 'case_001', day: 1, completed: false, ending: null };
    GameState.flags = {};
    GameState.currentCase = { id: 'case_001', clues: [], suspects: [], timeline: [], hypotheses: [] };

    assert.equal(GameState.setCampaignDay(2), false, 'day one cannot be skipped while required evidence is missing');
    for (const id of ['autopsy_report_01', 'court_switchboard_log', 'judge_appointment_card', 'old_case_details']) {
      GameState.currentCase.clues.push({ id, name: id });
    }
    assert.equal(GameState.setCampaignDay(2), true);
    assert.equal(GameState.hasFlag('day_2'), true);
    assert.equal(GameState.hasFlag('day_3'), false);

    for (const id of ['marta_source_envelope', 'matthews_letter']) {
      GameState.currentCase.clues.push({ id, name: id });
    }
    assert.equal(GameState.advanceCampaignDay(), true);
    assert.equal(GameState.campaign.day, 3);
    assert.equal(GameState.hasFlag('day_2'), true);
    assert.equal(GameState.hasFlag('day_3'), true);

    GameState.currentCase.clues.push({ id: 'port_cargo_ledger', name: 'port_cargo_ledger' });
    assert.equal(GameState.advanceCampaignDay(), true);
    assert.equal(GameState.campaign.day, 4);
    assert.equal(GameState.hasFlag('day_4'), true);

    for (const id of ['anna_markus_items', 'belladonna_invoice', 'port_radio_fragment']) {
      GameState.currentCase.clues.push({ id, name: id });
    }
    assert.equal(GameState.advanceCampaignDay(), true);
    assert.equal(GameState.campaign.day, 5);
    assert.equal(GameState.hasFlag('day_5'), true);
    assert.equal(GameState.advanceCampaignDay(), false, 'the five-day campaign must not create a sixth day');
    assert.equal(GameState.setCampaignDay(3), false, 'campaign day cannot be moved backwards');
  } finally {
    Storage.save = previousSave;
    Object.assign(GameState, previousState);
  }
});

test('failed day transition rolls back campaign day and every synchronized flag', () => {
  const keys = ['player', 'currentCase', 'campaign', 'flags', 'relationships', 'npcMemory',
    'socialGraph', 'knowledgeLedger', 'npcDailyLife', 'miniGameProgress', 'notebook',
    'settings', 'saveBlocked'];
  const previousState = Object.fromEntries(keys.map(key => [key, GameState[key]]));
  const previousSave = Storage.save;

  try {
    Storage.save = () => true;
    GameState.saveBlocked = false;
    GameState.campaign = { caseId: 'case_001', day: 1, completed: false, ending: null };
    GameState.flags = { custom_flag: true };
    GameState.currentCase = { id: 'case_001', clues: [
      ...['autopsy_report_01', 'court_switchboard_log', 'judge_appointment_card', 'old_case_details']
        .map(id => ({ id, name: id }))
    ], suspects: [], timeline: [], hypotheses: [] };

    Storage.save = () => false;
    assert.equal(GameState.setCampaignDay(2), false);
    assert.equal(GameState.campaign.day, 1);
    assert.deepEqual(GameState.flags, { custom_flag: true });
  } finally {
    Storage.save = previousSave;
    Object.assign(GameState, previousState);
  }
});


test('failed new-investigation reset restores the complete previous state including save status', () => {
  const keys = ['player', 'currentCase', 'campaign', 'flags', 'relationships', 'npcMemory',
    'socialGraph', 'knowledgeLedger', 'npcDailyLife', 'miniGameProgress', 'notebook',
    'settings', 'saveBlocked', 'saveStatus'];
  const previous = Object.fromEntries(keys.map(key => [key, structuredClone(GameState[key])]));
  const previousSave = Storage.save;
  let backupRemoved = false;

  try {
    GameState.player = { name: 'Джон Риверс', reputation: 81 };
    GameState.currentCase = { id: 'case_001', clues: [{ id: 'last-clue' }], suspects: [], timeline: [], hypotheses: [] };
    GameState.campaign = { caseId: 'case_001', day: 4, completed: false, ending: null };
    GameState.flags = { day_4: true, important_choice: true };
    GameState.relationships = { anna_holt: { trust: 72, met: true } };
    GameState.npcMemory = { anna_holt: { flags: { archive_seen: true } } };
    GameState.socialGraph = { ties: [{ id: 'tie-1' }], events: [] };
    GameState.knowledgeLedger = { entries: [{ id: 'entry-1' }] };
    GameState.npcDailyLife = { schedules: [{ id: 'schedule-1' }], occurrences: [] };
    GameState.miniGameProgress = { radio: { attempts: 2, bestScore: 90 } };
    GameState.notebook = [{ id: 'note-1' }];
    GameState.settings = { musicVolume: 0.2, sfxVolume: 0.8, textSpeed: 'fast' };
    GameState.saveBlocked = false;
    GameState.saveStatus = 'valid';
    const expected = Object.fromEntries(keys.map(key => [key, structuredClone(GameState[key])]));
    Storage.save = () => false;
    Storage.removeBackup = () => { backupRemoved = true; };

    assert.equal(GameState.reset(), false);
    for (const key of keys) assert.deepEqual(GameState[key], expected[key], key + ' must be restored after failed reset');
    assert.equal(GameState.saveStatus, 'valid');
    assert.equal(GameState.campaign.day, 4);
    assert.equal(GameState.currentCase.clues[0].id, 'last-clue');
    assert.equal(GameState.flags.important_choice, true);
    assert.equal(GameState.settings.textSpeed, 'fast');
    assert.equal(backupRemoved, false);
  } finally {
    Storage.save = previousSave;
    Object.assign(GameState, previous);
  }
});

test('successful new-investigation reset clears campaign progress but preserves settings', () => {
  const keys = ['player', 'currentCase', 'campaign', 'flags', 'relationships', 'npcMemory',
    'socialGraph', 'knowledgeLedger', 'npcDailyLife', 'miniGameProgress', 'notebook',
    'settings', 'saveBlocked', 'saveStatus'];
  const previous = Object.fromEntries(keys.map(key => [key, structuredClone(GameState[key])]));
  const previousSave = Storage.save;
  const previousRemoveBackup = Storage.removeBackup;
  let persisted = null;
  let backupRemoved = false;

  try {
    GameState.player = { name: 'Джон Риверс', reputation: 81 };
    GameState.currentCase = { id: 'case_001', clues: [{ id: 'last-clue' }], suspects: [], timeline: [], hypotheses: [] };
    GameState.campaign = { caseId: 'case_001', day: 4, completed: false, ending: null };
    GameState.flags = { day_4: true, important_choice: true };
    GameState.relationships = { anna_holt: { trust: 72, met: true } };
    GameState.npcMemory = { anna_holt: { flags: { archive_seen: true } } };
    GameState.socialGraph = { ties: [{ id: 'tie-1' }], events: [] };
    GameState.knowledgeLedger = { entries: [{ id: 'entry-1' }] };
    GameState.npcDailyLife = { schedules: [{ id: 'schedule-1' }], occurrences: [] };
    GameState.miniGameProgress = { radio: { attempts: 2, bestScore: 90 } };
    GameState.notebook = [{ id: 'note-1' }];
    GameState.settings = { musicVolume: 0.2, sfxVolume: 0.8, textSpeed: 'fast' };
    GameState.saveBlocked = false;
    GameState.saveStatus = 'valid';
    Storage.save = (key, data) => { if (key === 'gameState') persisted = structuredClone(data); return true; };
    Storage.removeBackup = key => { if (key === 'gameState') backupRemoved = true; return true; };

    assert.equal(GameState.reset(), true);
    assert.equal(GameState.campaign.day, 1);
    assert.equal(GameState.campaign.completed, false);
    assert.deepEqual(GameState.currentCase.clues, []);
    assert.deepEqual(GameState.flags, {});
    assert.deepEqual(GameState.relationships, {});
    assert.deepEqual(GameState.npcMemory, {});
    assert.deepEqual(GameState.socialGraph.ties, []);
    assert.deepEqual(GameState.knowledgeLedger.entries, []);
    assert.deepEqual(GameState.npcDailyLife.schedules, []);
    assert.deepEqual(GameState.miniGameProgress, {});
    assert.deepEqual(GameState.notebook, []);
    assert.deepEqual(GameState.settings, { musicVolume: 0.2, sfxVolume: 0.8, textSpeed: 'fast' });
    assert.equal(persisted.campaign.day, 1);
    assert.deepEqual(persisted.currentCase.clues, []);
    assert.deepEqual(persisted.flags, {});
    assert.equal(backupRemoved, true);
  } finally {
    Storage.save = previousSave;
    Storage.removeBackup = previousRemoveBackup;
    Object.assign(GameState, previous);
  }
});
