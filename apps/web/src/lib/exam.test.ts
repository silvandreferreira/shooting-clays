import { describe, expect, it } from 'vitest';
import { examQuestions } from '../i18n/pt-PT';
import { buildExam, EXAM_SIZE, gradeExam, shuffle, type ExamQuestion } from './exam';

/** A deterministic `Math.random` stand-in (mulberry32). */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rightIndex = (q: ExamQuestion) => q.answers.findIndex((a) => a.correct);

/** Answers the first `right` questions correctly and the rest wrongly. */
function answer(exam: ExamQuestion[], right: number) {
  return Object.fromEntries(
    exam.map((q, n) => [q.id, n < right ? rightIndex(q) : (rightIndex(q) + 1) % 4]),
  );
}

describe('the exam bank', () => {
  it('has the 16 questions of the document, each with four answers', () => {
    expect(examQuestions).toHaveLength(EXAM_SIZE);
    for (const q of examQuestions) expect(q.answers).toHaveLength(4);
  });
});

describe('shuffle', () => {
  it('keeps every item', () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded(1)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('buildExam', () => {
  it('asks every question once, each with all its answers and exactly one right', () => {
    const exam = buildExam(examQuestions, seeded(7));
    expect(exam.map((q) => q.id).sort((a, b) => a - b)).toEqual([...Array(16).keys()]);
    for (const q of exam) {
      const bank = examQuestions[q.id]!;
      expect(q.question).toBe(bank.question);
      expect(q.answers.map((a) => a.text).sort()).toEqual([...bank.answers].sort());
      expect(q.answers.filter((a) => a.correct)).toEqual([
        { text: bank.answers[0], correct: true },
      ]);
    }
  });

  it('puts the right answer in different positions, and changes the order each exam', () => {
    const first = buildExam(examQuestions, seeded(1));
    const second = buildExam(examQuestions, seeded(2));
    expect(new Set(first.map(rightIndex)).size).toBeGreaterThan(1);
    expect(first.map((q) => q.id)).not.toEqual(second.map((q) => q.id));
  });

  it('takes 16 questions when the bank grows', () => {
    const bank = [
      ...examQuestions,
      ...examQuestions.map((q) => ({ ...q, question: `${q.question}?` })),
    ];
    expect(buildExam(bank, seeded(3))).toHaveLength(EXAM_SIZE);
  });
});

describe('gradeExam', () => {
  const exam = buildExam(examQuestions, seeded(5));

  it('passes with 12 right (75%) and fails with 11', () => {
    expect(gradeExam(exam, answer(exam, 12))).toMatchObject({
      correct: 12,
      wrong: 4,
      passed: true,
    });
    expect(gradeExam(exam, answer(exam, 11))).toMatchObject({
      correct: 11,
      wrong: 5,
      passed: false,
    });
  });

  it('counts a question without an answer as wrong and lists the wrong ones', () => {
    const chosen = answer(exam, 16);
    delete chosen[exam[0]!.id];
    const result = gradeExam(exam, chosen);
    expect(result).toMatchObject({ correct: 15, wrong: 1, passed: true });
    expect([...result.wrongIds]).toEqual([exam[0]!.id]);
  });
});
