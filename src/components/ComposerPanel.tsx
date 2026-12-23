import { Check, Loader2, RotateCcw, Save, Trash2, UserPlus, FilePlus2, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_UNITS, SALUTATION_OPTIONS } from '../lib/correspondence';
import type { LetterDraft, PersonSuggestion, Salutation } from '../types';

interface ComposerPanelProps {
  draft: LetterDraft;
  people: PersonSuggestion[];
  statusMessage: string;
  onChangeField: <K extends keyof LetterDraft>(field: K, value: LetterDraft[K]) => void;
  onSelectPerson: (name: string) => void;
  onAddPerson: () => void;
  onDeletePerson: () => void;
  onSaveLetter: () => void;
  onNewLetter: () => void;
}

const AI_PRESETS = [
  {
    label: 'تدقيق الأخطاء',
    task: 'صحّح الإملاء والنحو وعلامات الترقيم فقط دون تغيير الأسلوب',
  },
  {
    label: 'تحسين العبارات',
    task: 'أعد صياغة النص بعبارات أفضل وأبلغ بأسلوب المراسلات الحكومية الرسمية',
  },
  {
    label: 'صياغة من نقاط',
    task: 'صغ من هذه النقاط متن خطاب رسمي متكامل',
  },
];

const inputClass =
  'w-full rounded-lg border border-[#c7d4cf] bg-[#fbfdfc] px-3 py-2.5 text-[15px] text-[#16302b] placeholder:text-[#6e857f] transition-colors focus:border-[#0f6b57] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6b57]/25 dark:border-[#304540] dark:bg-[#131f1c] dark:text-[#e6efec] dark:placeholder:text-[#78918a] dark:focus:border-[#52bfa2] dark:focus-visible:ring-[#52bfa2]/25';

const labelClass =
  'mb-1.5 block text-[13px] font-semibold text-[#2d4a44] dark:text-[#b9ccc6]';

export function ComposerPanel({
  draft,
  people,
  statusMessage,
  onChangeField,
  onSelectPerson,
  onAddPerson,
  onDeletePerson,
  onSaveLetter,
  onNewLetter,
}: ComposerPanelProps) {
  const [customPrompt, setCustomPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutput, setAiOutput] = useState('');
  const [aiError, setAiError] = useState('');
  const [hasProposal, setHasProposal] = useState(false);
  const [previousBody, setPreviousBody] = useState<string | null>(null);

  const runAssistant = async (task: string) => {
    const trimmedBody = draft.body.trim();
    setAiError('');
    setHasProposal(false);

    if (!trimmedBody) {
      setAiOutput('');
      setAiError('اكتب نص الرسالة أولاً ثم اختر المهمة المطلوبة.');
      return;
    }

    setAiLoading(true);
    setAiOutput('جارٍ تنفيذ الطلب...');

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task,
          subject: draft.subject,
          text: trimmedBody,
        }),
      });

      const data = (await response.json()) as { text?: string; error?: string };

      if (!response.ok || !data.text) {
        setAiOutput('');
        setAiError(data.error || 'تعذّر تنفيذ الطلب الآن. حاول مرة أخرى.');
        return;
      }

      setAiOutput(data.text.trim());
      setHasProposal(true);
    } catch {
      setAiOutput('');
      setAiError('تعذّر الاتصال بالمساعد الذكي. تأكد من اتصالك بالإنترنت.');
    } finally {
      setAiLoading(false);
    }
  };

  const applyProposal = () => {
    if (!aiOutput || !hasProposal) return;
    setPreviousBody(draft.body);
    onChangeField('body', aiOutput);
    setHasProposal(false);
  };

  const undoProposal = () => {
    if (previousBody === null) return;
    onChangeField('body', previousBody);
    setPreviousBody(null);
  };

  return (
    <section
      className="print-hide rounded-2xl border border-[#d2ddd9] bg-white p-5 sm:p-6 dark:border-[#263834] dark:bg-[#172320]"
      aria-label="إعداد الرسالة"
    >
      <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-[#e0e8e5] pb-3 dark:border-[#253632]">
        <h1 className="text-xl font-bold text-[#16302b] dark:text-[#e6efec]">إعداد الرسالة</h1>
        <span className="text-xs text-[#5d736e] dark:text-[#8ea59f] whitespace-nowrap">
          معاينة فورية وحفظ محلي
        </span>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <div>
            <label htmlFor="field-date" className={labelClass}>
              التاريخ
            </label>
            <input
              id="field-date"
              type="text"
              className={`${inputClass} tabular-nums`}
              value={draft.date}
              onChange={(e) => onChangeField('date', e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="field-salutation" className={labelClass}>
              صيغة المخاطبة
            </label>
            <select
              id="field-salutation"
              className={inputClass}
              value={draft.g}
              onChange={(e) => onChangeField('g', e.target.value as Salutation)}
            >
              {SALUTATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="field-who" className={labelClass}>
            اسم المرسل إليه
          </label>
          <input
            id="field-who"
            type="text"
            list="people-suggestions"
            autoComplete="off"
            placeholder="اختر من المقترحات أو اكتب اسماً جديداً"
            className={inputClass}
            value={draft.who}
            onChange={(e) => onSelectPerson(e.target.value)}
          />
          <datalist id="people-suggestions">
            {people.map((person) => (
              <option key={person.who} value={person.who} label={person.to} />
            ))}
          </datalist>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onAddPerson}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#b8cdc7] bg-transparent px-3 py-1.5 text-xs font-semibold text-[#0f6b57] transition-colors hover:bg-[#edf4f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>إضافة للمقترحات</span>
            </button>
            <button
              type="button"
              onClick={onDeletePerson}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d6dedb] bg-transparent px-3 py-1.5 text-xs font-semibold text-[#5a6f6a] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 dark:border-[#2e403c] dark:text-[#9cb1ab] dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>حذف من المقترحات</span>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="field-to" className={labelClass}>
            المسمى الوظيفي
          </label>
          <input
            id="field-to"
            type="text"
            list="unit-suggestions"
            autoComplete="off"
            placeholder="اختر أو اكتب المسمى الوظيفي"
            className={inputClass}
            value={draft.to}
            onChange={(e) => onChangeField('to', e.target.value)}
          />
          <datalist id="unit-suggestions">
            {DEFAULT_UNITS.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="field-subject" className={labelClass}>
            الموضوع
          </label>
          <input
            id="field-subject"
            type="text"
            placeholder="عنوان الخطاب الرسمي"
            className={inputClass}
            value={draft.subject}
            onChange={(e) => onChangeField('subject', e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="field-body" className={labelClass}>
            نص الرسالة
          </label>
          <textarea
            id="field-body"
            rows={7}
            placeholder="اكتب متن الرسالة هنا..."
            className={`${inputClass} min-h-[168px] resize-y leading-relaxed`}
            value={draft.body}
            onChange={(e) => onChangeField('body', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="field-att" className={labelClass}>
              المرفقات (سطر لكل مرفق)
            </label>
            <textarea
              id="field-att"
              rows={3}
              className={`${inputClass} min-h-[82px] resize-y text-sm leading-relaxed`}
              value={draft.att}
              onChange={(e) => onChangeField('att', e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="field-cc" className={labelClass}>
              نسخة منه (سطر لكل جهة)
            </label>
            <textarea
              id="field-cc"
              rows={3}
              className={`${inputClass} min-h-[82px] resize-y text-sm leading-relaxed`}
              value={draft.cc}
              onChange={(e) => onChangeField('cc', e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onSaveLetter}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0f6b57] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:bg-[#52bfa2] dark:text-[#07211a] dark:hover:bg-[#6bd0b5] whitespace-nowrap cursor-pointer"
          >
            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>حفظ في الأرشيف</span>
          </button>

          <button
            type="button"
            onClick={onNewLetter}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#b8cdc7] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#0f6b57] transition-colors hover:bg-[#edf4f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>رسالة جديدة</span>
          </button>
        </div>

        {statusMessage && (
          <p
            role="status"
            aria-live="polite"
            className="text-sm font-medium text-[#0f6b57] dark:text-[#62c3a9]"
          >
            {statusMessage}
          </p>
        )}
      </div>

      {/* Smart Assistant Section */}
      <div className="mt-8 border-t border-[#dde6e2] pt-6 dark:border-[#263834]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#16302b] dark:text-[#e6efec]">
            المساعد الذكي
          </h2>
          <span className="text-xs text-[#5d736e] dark:text-[#8ea59f]">
            تجنّب إدخال بيانات شخصية حساسة
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {AI_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={aiLoading}
              onClick={() => runAssistant(preset.task)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#16302b] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#234840] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:bg-[#233d37] dark:text-[#e6efec] dark:hover:bg-[#2d4e47] whitespace-nowrap cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{preset.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && customPrompt.trim() && !aiLoading) {
                e.preventDefault();
                runAssistant(customPrompt.trim());
              }
            }}
            placeholder="طلب خاص (مثال: اختصر الفقرة الثانية بأسلوب رسمي)"
            aria-label="طلب خاص للمساعد الذكي"
            className={`${inputClass} text-sm`}
          />
          <button
            type="button"
            disabled={aiLoading || !customPrompt.trim()}
            onClick={() => runAssistant(customPrompt.trim())}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#0f6b57] bg-transparent px-4 py-2 text-sm font-semibold text-[#0f6b57] transition-colors hover:bg-[#edf4f2] disabled:opacity-45 dark:border-[#52bfa2] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap shrink-0 cursor-pointer"
          >
            تنفيذ الطلب
          </button>
        </div>

        {aiError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            {aiError}
          </p>
        )}

        {aiOutput && (
          <div className="mt-3 rounded-lg border border-[#c7d4cf] bg-[#f5f9f8] p-3.5 text-sm leading-relaxed text-[#16302b] whitespace-pre-wrap dark:border-[#2e443e] dark:bg-[#111b19] dark:text-[#e6efec]">
            {aiOutput}
          </div>
        )}

        {(hasProposal || previousBody !== null) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {hasProposal && (
              <button
                type="button"
                onClick={applyProposal}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0f6b57] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0b5444] dark:bg-[#52bfa2] dark:text-[#07211a] dark:hover:bg-[#6bd0b5] whitespace-nowrap cursor-pointer"
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>اعتماد النص المقترح</span>
              </button>
            )}
            {previousBody !== null && (
              <button
                type="button"
                onClick={undoProposal}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#c7d4cf] bg-transparent px-4 py-2 text-xs font-semibold text-[#2d4a44] transition-colors hover:bg-[#edf4f2] dark:border-[#34544c] dark:text-[#b9ccc6] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>تراجع عن الاعتماد</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
