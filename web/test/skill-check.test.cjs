const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

/** The quiz logic without its screen. */
function quiz(levels) {
  const { MultiSkillQuizModal } = loadApp().load('modules/multi-skill-quiz-modal.ts');
  const modal = Object.create(MultiSkillQuizModal.prototype);
  Object.assign(modal, {
    questionsByStage: new Map(), currentStageIndex: 0, stageQuestionIndex: 0, currentStageQuestions: [],
    calibratedLevels: { ...levels }, diagnosedLevels: { ...levels }, activeListeningComponent: null,
    renderQuestion() {}, renderRadarResults() {},
  });
  modal.initQuestionBank();
  modal.loadStageQuestions(0);
  return modal;
}

const B2 = { vocab: 'B2', grammar: 'B2', reading: 'B2', listening: 'B2', writing: 'B2', speaking: 'B2' };

test('skipping a stage keeps the level the learner already had', () => {
  const modal = quiz(B2);
  for (let i = 0; i < 5; i++) modal.advanceStage(true);
  assert.deepEqual({ ...modal.calibratedLevels }, B2);
});

test('answering a stage sets the level from the answers', () => {
  for (const [correct, expected] of [[true, 'C2'], [false, 'A1']]) {
    const modal = quiz(B2);
    for (let i = 0; i < modal.currentStageQuestions.length; i++) modal.queueNextQuestion(correct, modal.currentStageQuestions[i].level);
    modal.advanceStage();
    assert.equal(modal.calibratedLevels.vocab, expected);
    assert.equal(modal.calibratedLevels.grammar, 'B2');
  }
});
