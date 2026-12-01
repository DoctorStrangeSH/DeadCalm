import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameState } from '../src/js/core/state.js';
import { DialogueEngine } from '../src/js/systems/dialogue.js';
import { NPCMemory } from '../src/js/systems/npc-memory.js';

const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const dialogues = readJson('../src/data/dialogues.json');
const characters = readJson('../src/data/characters.json');
const clues = readJson('../src/data/clues.json');
const contradictions = readJson('../src/data/contradictions.json');

function snapshot() {
  const stateKeys = ['player', 'currentCase', 'campaign', 'flags', 'relationships', 'npcMemory',
    'socialGraph', 'knowledgeLedger', 'npcDailyLife', 'miniGameProgress', 'notebook', 'settings', 'saveBlocked', 'save'];
  const dialogueKeys = ['_dialogues', '_characters', '_clues', '_contradictionRules', '_initialized',
    '_currentNPC', '_currentNode', '_pendingCriticalChoice', '_askedQuestions', '_unlockedTopics'];
  return {
    state: Object.fromEntries(stateKeys.map(key => [key, GameState[key]])),
    dialogue: Object.fromEntries(dialogueKeys.map(key => [key, DialogueEngine[key]]))
  };
}

function setup() {
  GameState.save = () => true;
  GameState.saveBlocked = false;
  GameState.player = { name: 'Джон Риверс', reputation: 50 };
  GameState.currentCase = { id: 'case_001', clues: [], suspects: [], timeline: [], hypotheses: [] };
  GameState.campaign = { caseId: 'case_001', day: 1, completed: false, ending: null };
  GameState.flags = {};
  GameState.relationships = {};
  GameState.npcMemory = {};
  GameState.socialGraph = { ties: [], events: [] };
  GameState.knowledgeLedger = { entries: [] };
  GameState.npcDailyLife = { schedules: [], occurrences: [] };
  GameState.miniGameProgress = {};
  GameState.notebook = [];
  GameState.settings = { musicVolume: 0.5, sfxVolume: 0.7, textSpeed: 'normal' };
  Object.assign(DialogueEngine, {
    _dialogues: dialogues, _characters: characters, _clues: clues,
    _contradictionRules: contradictions, _initialized: true
  });
  DialogueEngine.reset();
}


function openTopics(npcId) {
  let result = DialogueEngine.startDialogue(npcId);
  for (let attempt = 0; result?.type === 'simple' && attempt < 3; attempt++) {
    result = DialogueEngine.startDialogue(npcId);
  }
  return result;
}

function restore(previous) {
  Object.assign(GameState, previous.state);
  Object.assign(DialogueEngine, previous.dialogue);
}

test('every Lydia critical-choice outcome preserves access to the mandatory autopsy report', () => {
  const previous = snapshot();
  try {
    for (const choiceId of ['promise_protection', 'stay_neutral', 'pressure_her']) {
      setup();
      assert.equal(DialogueEngine.startDialogue('npc_lydia_winter')?.type, 'first_meeting');
      assert.equal(DialogueEngine.startDialogue('npc_lydia_winter')?.type, 'topic_selection');
      assert.equal(DialogueEngine.askQuestion('her_background')?.type, 'critical_choice');
      assert.equal(DialogueEngine.makeCriticalChoice(choiceId)?.type, 'critical_result');

      assert.equal(openTopics('npc_lydia_winter')?.type, 'topic_selection');
      const topic = DialogueEngine.selectTopic('about_autopsy');
      assert.ok(topic?.questions?.some(question => question.id === 'cause_of_death'),
        choiceId + ' must not permanently block the required autopsy interview');
      const answer = DialogueEngine.askQuestion('cause_of_death');
      assert.equal(answer?.addedClue?.id, 'autopsy_report_01',
        choiceId + ' must still allow the mandatory medical evidence');
      assert.equal(GameState.hasClue('autopsy_report_01'), true);
    }
  } finally {
    restore(previous);
  }
});

test('every Ray critical-choice outcome preserves the contradiction follow-up needed for the court-call clue', () => {
  const previous = snapshot();
  try {
    for (const choiceId of ['go_with_ray', 'decline_raid', 'report_raid']) {
      setup();
      assert.equal(DialogueEngine.startDialogue('npc_ray_morgan')?.type, 'first_meeting');
      assert.equal(DialogueEngine.startDialogue('npc_ray_morgan')?.type, 'topic_selection');
      assert.equal(DialogueEngine.askQuestion('blackwood_power')?.type, 'critical_choice');
      assert.equal(DialogueEngine.makeCriticalChoice(choiceId)?.type, 'critical_result');

      assert.equal(openTopics('npc_ray_morgan')?.type, 'topic_selection');
      const topic = DialogueEngine.selectTopic('about_case');
      assert.ok(topic?.questions?.some(question => question.id === 'initial_report'),
        choiceId + ' must preserve the initial report source');
      assert.equal(DialogueEngine.askQuestion('initial_report')?.addedClue?.id, 'patrol_initial_report');

      GameState.currentCase.clues.push({ id: 'autopsy_report_01', name: 'Заключение Лидии' });
      GameState.currentCase.hypotheses.push({
        id: 'hypothesis_report_vs_autopsy_timing',
        contradictionId: 'report_vs_autopsy_timing',
        status: 'discovered',
        clueIds: ['patrol_initial_report', 'autopsy_report_01']
      });

      assert.equal(openTopics('npc_ray_morgan')?.type, 'topic_selection');
      const followUpTopic = DialogueEngine.selectTopic('about_case');
      assert.ok(followUpTopic?.questions?.some(question => question.id === 'confront_report_timing'),
        choiceId + ' must preserve the report/autopsy contradiction question');
      const confrontation = DialogueEngine.askQuestion('confront_report_timing');
      assert.equal(confrontation?.type, 'answer');
      assert.equal(NPCMemory.hasFlag('npc_ray_morgan', 'ray_promised_check_calls'), true);

      const callTopic = DialogueEngine.selectTopic('about_case');
      assert.ok(callTopic?.questions?.some(question => question.id === 'inspect_incoming_calls'),
        choiceId + ' must preserve the final court-call follow-up');
      const call = DialogueEngine.askQuestion('inspect_incoming_calls');
      assert.equal(call?.addedClue?.id, 'court_switchboard_log');
      assert.equal(GameState.hasClue('court_switchboard_log'), true);
    }
  } finally {
    restore(previous);
  }
});


test('Marta, Thomas, Anna and Sebastian choices never block their mandatory case evidence', () => {
  const previous = snapshot();
  const scenarios = [
    { npc: 'npc_marta_hayes', question: 'marta_publication_risk', topic: 'about_source',
      clue: 'marta_source_envelope', choices: ['marta_protect_source', 'marta_demand_publish'] },
    { npc: 'npc_father_thomas', question: 'thomas_fear', topic: 'about_letter',
      clue: 'matthews_letter', choices: ['thomas_preserve_context', 'thomas_threaten_publication'] },
    { npc: 'npc_anna_holt', question: 'anna_box_trust', topic: 'about_markus',
      clue: 'anna_markus_items', choices: ['anna_respect_boundary', 'anna_take_box'] },
    { npc: 'npc_sebastian_blackwood', question: 'sebastian_judge', topic: 'about_port',
      clue: 'port_cargo_ledger', choices: ['sebastian_request_record', 'sebastian_reject_framing'] }
  ];

  try {
    for (const scenario of scenarios) {
      for (const choiceId of scenario.choices) {
        setup();
        assert.equal(DialogueEngine.startDialogue(scenario.npc)?.type, 'first_meeting');
        assert.equal(DialogueEngine.startDialogue(scenario.npc)?.type, 'topic_selection');
        const prompt = DialogueEngine.askQuestion(scenario.question);
        assert.equal(prompt?.type, 'critical_choice', scenario.npc + '/' + choiceId);
        assert.equal(DialogueEngine.makeCriticalChoice(choiceId)?.type, 'critical_result');

        const topics = openTopics(scenario.npc);
        assert.equal(topics?.type, 'topic_selection',
          scenario.npc + '/' + choiceId + ' must return to ordinary dialogue topics');
        const selected = DialogueEngine.selectTopic(scenario.topic);
        assert.ok(selected?.questions?.some(question => question.id &&
          dialogues[scenario.npc].topics[scenario.topic].responses.some(response =>
            response.id === question.id && response.gives_clue === scenario.clue)),
          scenario.npc + '/' + choiceId + ' must retain the mandatory evidence question');

        const evidenceQuestion = dialogues[scenario.npc].topics[scenario.topic].responses
          .find(response => response.gives_clue === scenario.clue);
        const result = DialogueEngine.askQuestion(evidenceQuestion.id);
        assert.equal(result?.addedClue?.id, scenario.clue,
          scenario.npc + '/' + choiceId + ' must still award ' + scenario.clue);
        assert.equal(GameState.hasClue(scenario.clue), true);
      }
    }
  } finally {
    restore(previous);
  }
});
