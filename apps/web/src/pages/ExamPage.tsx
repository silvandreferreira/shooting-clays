import { useState } from 'react';
import { useT } from '../i18n';
import { examQuestions } from '../i18n/pt-PT';
import { buildExam, gradeExam, type ExamQuestion } from '../lib/exam';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Practice for the theory exam (decision #79): no time limit, graded at the end, then "Start
 * again" with questions and answers in a new order. The questions are always in Portuguese.
 */
export function ExamPage() {
  const t = useT();
  const [exam, setExam] = useState<ExamQuestion[]>(() => buildExam(examQuestions));
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const result = graded ? gradeExam(exam, chosen) : null;

  const check = () => {
    setGraded(true);
    window.scrollTo(0, 0);
  };
  const restart = () => {
    setExam(buildExam(examQuestions));
    setChosen({});
    setGraded(false);
    window.scrollTo(0, 0);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.exam.title}</h1>
      {result ? (
        <section
          role="status"
          data-testid="exam-result"
          className={`space-y-3 rounded-2xl border-2 bg-card p-4 ${
            result.passed ? 'border-success' : 'border-danger'
          }`}
        >
          <p className="text-xl font-bold">{result.passed ? t.exam.passed : t.exam.failed}</p>
          <p>{t.exam.score(result.correct, exam.length, result.wrong)}</p>
          <button
            type="button"
            onClick={restart}
            className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-accent-ink"
          >
            {t.exam.restart}
          </button>
        </section>
      ) : (
        <p className="text-ink-muted">{t.exam.intro}</p>
      )}

      <ol className="space-y-4">
        {exam.map((q, n) => {
          const wrong = result?.wrongIds.has(q.id) ?? false;
          return (
            <li key={q.id}>
              <fieldset
                data-testid="exam-question"
                data-wrong={result ? String(wrong) : undefined}
                className={`rounded-2xl border-2 bg-card p-4 ${
                  wrong ? 'border-danger' : 'border-line'
                }`}
              >
                <legend lang="pt-PT" className="float-left mb-3 w-full font-semibold">
                  {n + 1}. {q.question}
                </legend>
                {result && chosen[q.id] === undefined && (
                  <p className="clear-left mb-2 text-sm font-semibold text-danger">
                    {t.exam.notAnswered}
                  </p>
                )}
                <div className="clear-left space-y-2">
                  {q.answers.map((answer, i) => {
                    const picked = chosen[q.id] === i;
                    const showRight = result && wrong && answer.correct;
                    const showMine = result && wrong && picked;
                    return (
                      <label
                        key={answer.text}
                        className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border-2 px-3 py-2 ${
                          showRight
                            ? 'border-success'
                            : showMine
                              ? 'border-danger'
                              : picked
                                ? 'border-accent'
                                : 'border-transparent'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q${q.id}`}
                          checked={picked}
                          disabled={graded}
                          onChange={() => setChosen((c) => ({ ...c, [q.id]: i }))}
                          className="mt-1 size-5 shrink-0 accent-accent"
                        />
                        <span className="flex-1">
                          <span lang="pt-PT">
                            {LETTERS[i]}) {answer.text}
                          </span>
                          {showRight && (
                            <span className="block text-sm font-semibold text-success">
                              {t.exam.rightAnswer}
                            </span>
                          )}
                          {showMine && (
                            <span className="block text-sm font-semibold text-danger">
                              {t.exam.yourAnswer}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {graded ? (
        <button
          type="button"
          onClick={restart}
          className="min-h-12 w-full rounded-xl bg-accent px-5 font-semibold text-accent-ink"
        >
          {t.exam.restart}
        </button>
      ) : (
        <button
          type="button"
          onClick={check}
          className="min-h-12 w-full rounded-xl bg-accent px-5 font-semibold text-accent-ink"
        >
          {t.exam.check}
        </button>
      )}
    </div>
  );
}
