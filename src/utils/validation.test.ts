import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTextMetrics,
  calculateCompletionPercent,
  calculateFreelanceRate,
  calculateStudyPlan,
  isSafeExternalUrl,
  isSafeImageUrl,
  isValidEmail,
  slugify,
} from './validation';

test('isSafeExternalUrl accepts valid https/http URLs and rejects unsafe schemes and loopback hosts', () => {
  assert.equal(isSafeExternalUrl('https://openai.com/chatgpt'), true);
  assert.equal(isSafeExternalUrl('http://example.org/guide'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeExternalUrl('http://127.0.0.1:3000/admin'), false);
  assert.equal(isSafeExternalUrl('http://localhost/secret'), false);
  assert.equal(isSafeExternalUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeExternalUrl('http://192.168.1.10/router'), false);
});

test('isSafeImageUrl allows local generated asset paths and blocks traversal', () => {
  assert.equal(isSafeImageUrl('/src/assets/images/hero_editorial_discovery_1796066570555.jpg'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/../../etc/passwd'), false);
  assert.equal(isSafeImageUrl('javascript:void(0)'), false);
  assert.equal(isSafeImageUrl(''), true);
});

test('slugify and isValidEmail sanitize strings accurately', () => {
  assert.equal(slugify('  ZanFest: The 2026 AI & Tech Guide! '), 'zanfest-the-2026-ai-tech-guide');
  assert.equal(isValidEmail('explorer@zanfest.io'), true);
  assert.equal(isValidEmail('not-an-email'), false);
});

test('analyzeTextMetrics computes word, character, sentence, paragraph, and time metrics', () => {
  const empty = analyzeTextMetrics('   ');
  assert.equal(empty.words, 0);
  assert.equal(empty.readingTimeMinutes, 0);

  const sample = 'First editorial sentence here. Second sharp sentence!\n\nNew paragraph begins now.';
  const metrics = analyzeTextMetrics(sample);
  assert.equal(metrics.words, 11);
  assert.equal(metrics.sentences, 3);
  assert.equal(metrics.paragraphs, 2);
  assert.equal(metrics.readingTimeMinutes, 1);
  assert.equal(metrics.speakingTimeMinutes, 1);
});

test('calculateStudyPlan computes sessions, focus time, and breaks cleanly', () => {
  const plan = calculateStudyPlan(100, 25, 5);
  assert.equal(plan.sessions, 4);
  assert.equal(plan.totalFocusMinutes, 100);
  assert.equal(plan.totalBreakMinutes, 15);
  assert.equal(plan.totalElapsedMinutes, 115);
});

test('calculateFreelanceRate and calculateCompletionPercent return deterministic outputs', () => {
  const rate = calculateFreelanceRate({
    annualIncomeGoal: 75000,
    billableHoursPerWeek: 25,
    workingWeeksPerYear: 46,
    taxAndOverheadPercent: 25,
  });
  assert.equal(rate.effectiveAnnualTarget, 100000);
  assert.equal(rate.billableHoursPerYear, 1150);
  assert.equal(rate.recommendedHourlyRate, 87);
  assert.equal(rate.recommendedDayRate, 696);

  assert.equal(calculateCompletionPercent(3, 6), 50);
  assert.equal(calculateCompletionPercent(0, 0), 0);
});
