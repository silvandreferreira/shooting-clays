/**
 * Practice for the theory exam (decision #79). The bank lives in `i18n/pt-PT.ts`: the exam is
 * always in Portuguese, whatever the app language.
 */

/** One question of the bank; in the bank the **first** answer is the right one. */
export interface ExamBankQuestion {
  question: string;
  answers: readonly string[];
}

/** The exam rules: 16 multiple-choice questions of equal value; 75% (12 right) passes. */
export const EXAM_SIZE = 16;
export const EXAM_PASS_MARK = 12;

export interface ExamAnswer {
  text: string;
  correct: boolean;
}

export interface ExamQuestion {
  /** Position in the bank: stable across shuffles. */
  id: number;
  question: string;
  answers: ExamAnswer[];
}

/** Fisher–Yates shuffle; `random` is injectable so tests can fix the order. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A new exam: up to `EXAM_SIZE` questions of the bank, questions and answers in a new order. */
export function buildExam(
  bank: readonly ExamBankQuestion[],
  random: () => number = Math.random,
): ExamQuestion[] {
  const questions = shuffle(
    bank.map((q, id) => ({ ...q, id })),
    random,
  ).slice(0, EXAM_SIZE);
  return questions.map(({ id, question, answers }) => ({
    id,
    question,
    answers: shuffle(
      answers.map((text, i) => ({ text, correct: i === 0 })),
      random,
    ),
  }));
}

export interface ExamResult {
  correct: number;
  wrong: number;
  passed: boolean;
  /** Ids of the questions answered wrongly or not answered. */
  wrongIds: Set<number>;
}

/**
 * Grades the exam. `chosen` maps a question id to the index of the chosen answer; a question
 * without an answer counts as wrong.
 */
export function gradeExam(exam: ExamQuestion[], chosen: Record<number, number>): ExamResult {
  const wrongIds = new Set(
    exam.filter((q) => !q.answers[chosen[q.id] ?? -1]?.correct).map((q) => q.id),
  );
  const correct = exam.length - wrongIds.size;
  return {
    correct,
    wrong: wrongIds.size,
    passed: correct >= Math.ceil((exam.length * EXAM_PASS_MARK) / EXAM_SIZE),
    wrongIds,
  };
}
