import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { loadChecklistTemplate, submitChecklist } from "../lib/checklists";
import { icons } from "../lib/icons";
import type { AnswerValue, ChecklistAnswerInput, ChecklistTemplate } from "../types";

type AnswerState = Record<string, { response: AnswerValue | ""; notes: string }>;

export function ChecklistFormPage() {
  const { slug } = useParams();
  const { profile } = useAuth();
  const [template, setTemplate] = useState<ChecklistTemplate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [operatorName, setOperatorName] = useState(profile?.fullName ?? "");
  const [answers, setAnswers] = useState<AnswerState>({});
  const [generalNotes, setGeneralNotes] = useState("");
  const [error, setError] = useState("");
  const [showMissingAnswers, setShowMissingAnswers] = useState(false);
  const [result, setResult] = useState<{ submissionId: string; issuesCreated: number } | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    if (!slug) {
      return;
    }

    loadChecklistTemplate(slug)
      .then((loadedTemplate) => {
        if (isMounted) {
          setTemplate(loadedTemplate);
          setAnswers(buildInitialAnswers(loadedTemplate));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (profile?.fullName) {
      setOperatorName(profile.fullName);
    }
  }, [profile?.fullName]);

  const flattenedItems = useMemo(
    () => template?.sections.flatMap((section) => section.items) ?? [],
    [template],
  );

  if (isLoading) {
    return <div className="min-h-screen bg-stone-50" />;
  }

  if (!template) {
    return (
      <SimplePage title="Checklist not found">
        <p className="text-xl font-semibold text-slate-700">
          This checklist is not active or has not been added yet.
        </p>
        <Link className="primary-action mt-6" to="/">
          Back to Safety Hub
        </Link>
      </SimplePage>
    );
  }

  if (result) {
    return (
      <SimplePage title="Checklist submitted">
        <p className="text-xl font-semibold text-slate-700">
          Recorded for {operatorName}.
        </p>
        {result.issuesCreated > 0 ? (
          <p className="error-note mt-5">
            {result.issuesCreated} issue{result.issuesCreated === 1 ? "" : "s"} created for
            supervisor follow-up.
          </p>
        ) : (
          <p className="status-note mt-5">No supervisor follow-up was created.</p>
        )}
        <Link className="primary-action mt-6" to="/">
          Back to Safety Hub
        </Link>
      </SimplePage>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!template) {
      return;
    }

    const trimmedOperatorName = operatorName.trim();

    if (!trimmedOperatorName) {
      setError("Please type your name before submitting.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const missing = flattenedItems.filter((item) => !answers[item.id]?.response);

    if (missing.length) {
      setShowMissingAnswers(true);
      setError("Please choose Pass, Fail or N/A for every item before submitting.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setError("");
    setShowMissingAnswers(false);
    setIsSubmitting(true);

    const payload: ChecklistAnswerInput[] = flattenedItems.map((item) => ({
      itemId: item.id,
      prompt: item.prompt,
      response: answers[item.id].response as AnswerValue,
      notes: answers[item.id].notes,
      requiresIssueOnFail: item.requiresIssueOnFail,
    }));

    try {
      const submitResult = await submitChecklist({
        template,
        profile:
          profile ?? {
            id: `public-worker-${Date.now()}`,
            fullName: trimmedOperatorName,
            role: "operator",
            isActive: true,
          },
        answers: payload,
        generalNotes,
      });

      setResult(submitResult);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit this checklist.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-charcoal">
      <main className="mx-auto w-full max-w-[960px] px-4 pb-10 pt-8 sm:px-6 lg:px-8">
        <Link className="nav-link mb-6 inline-flex" to="/">
          Back
        </Link>
        <section className="mb-7">
          <p className="mb-2 text-lg font-bold text-recycle-800">
            {template.groupTitle}
          </p>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
            {template.title}
          </h1>
          <p className="mt-4 text-xl font-semibold text-slate-700">
            Type your name, complete the check, then submit.
          </p>
        </section>

        {error ? <p className="error-note mb-6">{error}</p> : null}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <section className="form-panel">
            <label htmlFor="operatorName" className="field-label">
              Your name
            </label>
            <input
              id="operatorName"
              className="field-input"
              type="text"
              autoComplete="name"
              value={operatorName}
              onChange={(event) => setOperatorName(event.target.value)}
              placeholder="Type your full name"
              required
            />
          </section>

          {template.sections.map((section) => (
            <section className="form-panel" key={section.id}>
              <h2 className="mb-5 text-2xl font-extrabold">{section.title}</h2>
              <div className="space-y-5">
                {section.items.map((item) => (
                  <ChecklistItemField
                    key={item.id}
                    prompt={item.prompt}
                    value={answers[item.id]?.response ?? ""}
                    notes={answers[item.id]?.notes ?? ""}
                    showMissing={showMissingAnswers && !answers[item.id]?.response}
                    onChange={(response) =>
                      setAnswers((current) => ({
                        ...current,
                        [item.id]: { ...current[item.id], response },
                      }))
                    }
                    onNotesChange={(notes) =>
                      setAnswers((current) => ({
                        ...current,
                        [item.id]: { ...current[item.id], notes },
                      }))
                    }
                  />
                ))}
              </div>
            </section>
          ))}

          <section className="form-panel">
            <label htmlFor="generalNotes" className="field-label">
              General notes
            </label>
            <textarea
              id="generalNotes"
              className="field-input min-h-32 py-3"
              value={generalNotes}
              onChange={(event) => setGeneralNotes(event.target.value)}
              placeholder="Add anything else your supervisor should know"
            />
          </section>

          <section className="form-panel">
            {error ? <p className="error-note mb-5">{error}</p> : null}
            <button className="primary-action" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </section>
        </form>
      </main>
    </div>
  );
}

function ChecklistItemField({
  prompt,
  value,
  notes,
  showMissing,
  onChange,
  onNotesChange,
}: {
  prompt: string;
  value: AnswerValue | "";
  notes: string;
  showMissing: boolean;
  onChange: (value: AnswerValue) => void;
  onNotesChange: (value: string) => void;
}) {
  return (
    <div
      className={`rounded-lg border bg-white p-4 ${
        showMissing ? "border-red-400 ring-4 ring-red-100" : "border-slate-200"
      }`}
    >
      <p className="text-xl font-extrabold text-charcoal">{prompt}</p>
      {showMissing ? (
        <p className="mt-2 text-lg font-bold text-safety-red">Choose one answer.</p>
      ) : null}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {(["pass", "fail", "na"] as const).map((option) => (
          <button
            className={`answer-button ${value === option ? `answer-button-${option}` : ""}`}
            type="button"
            key={option}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {value === option ? "Selected: " : ""}
            {option === "na" ? "N/A" : option[0].toUpperCase() + option.slice(1)}
          </button>
        ))}
      </div>
      <textarea
        className="field-input mt-4 min-h-24 py-3 text-lg"
        value={notes}
        onChange={(event) => onNotesChange(event.target.value)}
        placeholder="Notes if needed"
      />
    </div>
  );
}

function SimplePage({ title, children }: { title: string; children: React.ReactNode }) {
  const Check = icons.check;

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-8 text-charcoal">
      <section className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-tile sm:p-8">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-lg bg-recycle-50 text-recycle-800">
          <Check className="h-10 w-10" />
        </div>
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
        {children}
      </section>
    </main>
  );
}

function buildInitialAnswers(template: ChecklistTemplate | null): AnswerState {
  if (!template) {
    return {};
  }

  return Object.fromEntries(
    template.sections.flatMap((section) =>
      section.items.map((item) => [item.id, { response: "", notes: "" }]),
    ),
  );
}
