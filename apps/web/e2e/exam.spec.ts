import type { Locator, Page } from '@playwright/test';
import { examQuestions } from '../src/i18n/pt-PT';
import { accountItem, expect, openAccountMenu, seriousA11yViolations, test } from './fixtures';

/** The bank keeps the right answer first; the page must not. */
const RIGHT = new Map(examQuestions.map((q) => [q.question, q.answers[0]!]));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const questions = (page: Page) => page.getByTestId('exam-question');

async function questionText(question: Locator) {
  return ((await question.locator('legend').textContent()) ?? '').replace(/^\d+\.\s*/, '');
}

/** The label of an answer: its text (no letter) and, once graded, what it was. */
const answerLabel = (question: Locator, text: string) =>
  question.locator('label').filter({ hasText: new RegExp(`^${escape(text)}`) });

async function order(page: Page) {
  return Promise.all((await questions(page).all()).map(questionText));
}

test('R60: the Exam opens from the menu with the 16 questions, answers in shuffled positions', async ({
  page,
}) => {
  await page.goto('/app');
  await openAccountMenu(page);
  await accountItem(page, 'Exam').click();
  await expect(page.getByRole('heading', { name: 'Exam' })).toBeVisible();
  await expect(page.getByText('theory exam for the federation licence')).toBeVisible();
  await expect(questions(page)).toHaveCount(16);

  // The questions are in Portuguese whatever the app language.
  expect((await order(page)).sort()).toEqual([...RIGHT.keys()].sort());
  // Answers have no letter, and the right one is not always first.
  await expect(page.locator('label').filter({ hasText: /^[A-D]\) / })).toHaveCount(0);
  const positions = new Set<number>();
  for (const question of await questions(page).all()) {
    const texts = await question.locator('label').allTextContents();
    positions.add(texts.indexOf(RIGHT.get(await questionText(question))!));
  }
  expect(positions.has(-1)).toBe(false);
  expect(positions.size).toBeGreaterThan(1);
});

test('R61: grading marks the wrong questions and their right answer; Start again shuffles', async ({
  page,
}) => {
  await page.goto('/app/exam');
  await expect(questions(page)).toHaveCount(16);
  const all = await questions(page).all();
  expect(all).toHaveLength(16);

  // Three wrong, one left unanswered, twelve right: passes with exactly 75%.
  for (const [n, question] of all.entries()) {
    if (n === 3) continue;
    const right = RIGHT.get(await questionText(question))!;
    if (n < 3) await question.locator('label').filter({ hasNotText: right }).first().click();
    else await answerLabel(question, right).getByRole('radio').check();
  }
  await page.getByRole('button', { name: 'Check answers' }).click();

  const result = page.getByTestId('exam-result');
  await expect(result).toContainText('Passed');
  await expect(result).toContainText('12 of 16 right, 4 wrong');

  for (const [n, question] of all.entries()) {
    const wrong = n <= 3;
    await expect(question).toHaveAttribute('data-wrong', String(wrong));
    if (!wrong) continue;
    await expect(question).toHaveClass(/border-danger/);
    const right = RIGHT.get(await questionText(question))!;
    await expect(answerLabel(question, right)).toContainText('Right answer');
    if (n < 3) await expect(question).toContainText('Your answer');
    else await expect(question).toContainText('Not answered');
  }
  expect(await seriousA11yViolations(page)).toEqual([]);

  const before = await order(page);
  await result.getByRole('button', { name: 'Start again' }).click();
  await expect(result).toHaveCount(0);
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
  expect(await order(page)).not.toEqual(before);
});

test('R61: answering fewer than 12 right fails', async ({ page }) => {
  await page.goto('/app/exam');
  await page.getByRole('button', { name: 'Check answers' }).click();
  await expect(page.getByTestId('exam-result')).toContainText('Failed');
  await expect(page.getByTestId('exam-result')).toContainText('0 of 16 right, 16 wrong');
});
