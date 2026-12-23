import JSZip from 'jszip';
import type { LetterDraft, LetterPart, PersonSuggestion, Salutation } from '../types';

export const DEFAULT_CC =
  'سعادة الوكيل المساعد لتطوير سياسات التعليم والتعلم\nسعادة الوكيل المساعد للتعليم';

export const DEFAULT_ATT = 'المراسلات ذات الصلة.';

export const DEFAULT_UNITS: string[] = [
  'مدير إدارة العمليات التعليمية المنطقة (1)',
  'مدير إدارة العمليات التعليمية المنطقة (2)',
  'مدير إدارة العمليات التعليمية المنطقة (3)',
  'مدير إدارة العمليات التعليمية المنطقة (4)',
];

export const DEFAULT_PEOPLE: PersonSuggestion[] = [
  { who: 'نادية سعيد المريسي', to: 'مدير إدارة تقنية المعلومات والتعليم الرقمي', g: 'f' },
  { who: 'علي سلمان زهير', to: 'مدير إدارة العمليات التعليمية المنطقة (1)', g: 'm' },
  { who: 'نسرين عبدالرضا علي', to: 'مدير إدارة العمليات التعليمية المنطقة (2)', g: 'f' },
  { who: 'انتصار قائد البناء', to: 'مدير إدارة العمليات التعليمية المنطقة (3)', g: 'f' },
  { who: 'أمل عبدالله الكعبي', to: 'مدير إدارة العمليات التعليمية المنطقة (4)', g: 'f' },
];

export const SALUTATION_OPTIONS: { value: Salutation; label: string }[] = [
  { value: 'f', label: 'الأستاذة' },
  { value: 'm', label: 'الأستاذ' },
  { value: 'df', label: 'الدكتورة' },
  { value: 'dm', label: 'الدكتور' },
];

export function formatTodayArabic(): string {
  return (
    new Date().toLocaleDateString('ar-BH-u-nu-latn', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }) + 'م'
  );
}

export function createFreshDraft(): LetterDraft {
  return {
    date: formatTodayArabic(),
    g: 'f',
    who: '',
    to: '',
    subject: '',
    body: '',
    att: DEFAULT_ATT,
    cc: DEFAULT_CC,
  };
}

export function parseListItems(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.replace(/[\s\-•.]/g, '').length > 0 &&
        !/^[\s-]*(المرفقات|نسخة منه)\s*:?\s*$/.test(line),
    )
    .map((line) => '- ' + line.replace(/^\s*-\s*/, ''));
}

export function normalizeArabic(text: string): string {
  return text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u0652ـ]/g, '')
    .toLowerCase();
}

export function buildLetterParts(draft: LetterDraft): LetterPart[] {
  const isFemale = draft.g.endsWith('f');
  const isDoctor = draft.g.startsWith('d');
  const prefix = isDoctor
    ? isFemale
      ? 'الدكتورة الفاضلة / '
      : 'الدكتور الفاضل / '
    : isFemale
      ? 'الأستاذة الفاضلة / '
      : 'الأستاذ الفاضل / ';
  const honorific = isFemale ? 'المحترمة' : 'المحترم';

  const parts: LetterPart[] = [];
  const add = (part: LetterPart) => parts.push(part);

  add({ paragraphIndex: 0, text: '' });
  add({ paragraphIndex: 1, text: '' });
  add({ paragraphIndex: 2, text: '' });
  add({ paragraphIndex: 3, text: `التاريخ: ${draft.date.trim()}`, bold: true });
  add({ paragraphIndex: 4, text: '' });
  add({
    paragraphIndex: 6,
    text: `${prefix}${draft.who.trim()}          ${honorific}`,
    isHeading: true,
    align: 'center',
  });

  if (draft.to.trim()) {
    add({
      paragraphIndex: 7,
      text: draft.to.trim(),
      isHeading: true,
      align: 'center',
    });
  }

  add({ paragraphIndex: 8, text: 'تحية طيبة وبعد،،،', isHeading: true });
  add({ paragraphIndex: 9, text: '' });
  add({
    paragraphIndex: 10,
    text: `الموضوع: ${draft.subject.trim()}`,
    isHeading: true,
    align: 'center',
    underline: true,
  });
  add({ paragraphIndex: 11, text: '' });

  draft.body
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .forEach((line) => {
      add({ paragraphIndex: 12, text: line, align: 'justify' });
    });

  add({ paragraphIndex: 14, text: '' });
  add({
    paragraphIndex: 15,
    text: 'وتفضلوا بقبول فائق التقدير والاحترام ،،،،',
    isHeading: true,
    align: 'center',
  });
  add({ paragraphIndex: 16, text: '' });
  add({ paragraphIndex: 17, text: '' });

  const attachments = parseListItems(draft.att);
  if (attachments.length > 0) {
    add({ paragraphIndex: 18, text: 'المرفقات:', isHeading: true, small: true });
    attachments.forEach((item) => add({ paragraphIndex: 19, text: item, small: true }));
    add({ paragraphIndex: 20, text: '' });
  }

  const copies = parseListItems(draft.cc);
  if (copies.length > 0) {
    add({ paragraphIndex: 21, text: 'نسخة منه:', isHeading: true, small: true });
    copies.forEach((item) => add({ paragraphIndex: 22, text: item, small: true }));
  }

  return parts;
}

export function buildDocxFilename(draft: LetterDraft): string {
  const clean = (s: string) =>
    s
      .replace(/\(\s*\)/g, '')
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const unit = clean(
    draft.to.replace(/^\s*(القائم(ة)? بأعمال\s+)?((مدير|مديرة|رئيس|رئيسة)\s+)?/, ''),
  );
  const subjectPart = clean(draft.subject).slice(0, 100) || 'رسالة';
  const unitPart = unit.slice(0, 60);
  return [subjectPart, unitPart].filter(Boolean).join(' - ') + '.docx';
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function extractDocxText(blob: Blob): Promise<string> {
  const zip = await JSZip.loadAsync(blob);
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) {
    throw new Error('ملف Word غير صالح.');
  }
  const xmlStr = await xmlFile.async('string');
  const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('w:p'));
  return paragraphs
    .map((p) =>
      Array.from(p.getElementsByTagName('w:t'))
        .map((t) => t.textContent ?? '')
        .join(''),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function importDocxDraft(blob: Blob): Promise<LetterDraft | null> {
  const zip = await JSZip.loadAsync(blob);
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) {
    return null;
  }
  const xmlStr = await xmlFile.async('string');
  const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
  const lines = Array.from(doc.getElementsByTagName('w:p'))
    .map((p) =>
      Array.from(p.getElementsByTagName('w:t'))
        .map((t) => t.textContent ?? '')
        .join('')
        .trim(),
    )
    .filter(Boolean);

  const findAt = (re: RegExp) => lines.findIndex((line) => re.test(line));
  const dtIdx = findAt(/^التاريخ/);
  const whoIdx = findAt(/^(ال[أا]ستاذ|الدكتور)/);
  const subjIdx = findAt(/^الموضوع/);
  const endIdx = findAt(/^وتفضلوا/);
  const attIdx = findAt(/^المرفقات/);
  const ccIdx = findAt(/^نسخة/);

  if (subjIdx < 0) {
    return null;
  }

  const salutationLine = whoIdx >= 0 ? lines[whoIdx] : '';
  const g: Salutation =
    whoIdx < 0
      ? 'f'
      : (((/^الدكتور/.test(salutationLine) ? 'd' : '') +
          (/^(الدكتورة|ال[أا]ستاذة)/.test(salutationLine) ? 'f' : 'm')) as Salutation);

  const bodyEnd = endIdx >= 0 ? endIdx : attIdx >= 0 ? attIdx : ccIdx >= 0 ? ccIdx : lines.length;
  const attEnd = ccIdx >= 0 ? ccIdx : lines.length;

  return {
    date: dtIdx >= 0 ? lines[dtIdx].replace(/^التاريخ\s*:?\s*/, '') : '',
    g,
    who:
      whoIdx >= 0
        ? (salutationLine.split('/')[1] ?? '').replace(/المحترم[ةه]?/, '').trim()
        : '',
    to: whoIdx >= 0 && !/^تحية/.test(lines[whoIdx + 1] ?? '') ? lines[whoIdx + 1] ?? '' : '',
    subject: lines[subjIdx].replace(/^الموضوع\s*:?\s*/, ''),
    body: lines.slice(subjIdx + 1, bodyEnd).join('\n'),
    att: attIdx >= 0 ? lines.slice(attIdx + 1, attEnd).join('\n') : '',
    cc: ccIdx >= 0 ? lines.slice(ccIdx + 1).join('\n') : '',
  };
}

export async function generateDocxBlob(
  draft: LetterDraft,
  customSourceBlob: Blob | null,
): Promise<Blob> {
  const response = await fetch('/template.docx');
  if (!response.ok) {
    throw new Error('تعذّر تحميل قالب Word الرسمي.');
  }
  const templateBuffer = await response.arrayBuffer();
  const templateZip = await JSZip.loadAsync(templateBuffer);
  const targetZip = customSourceBlob ? await JSZip.loadAsync(customSourceBlob) : templateZip;

  const templateXml = await templateZip.file('word/document.xml')!.async('string');
  const targetXml = await targetZip.file('word/document.xml')!.async('string');
  const templateParagraphs = templateXml.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g);

  if (!templateParagraphs) {
    throw new Error('تعذّر قراءة بنية قالب Word.');
  }

  const parts = buildLetterParts(draft);
  const makeXmlRows = (rows: LetterPart[]) =>
    rows
      .map(({ paragraphIndex, text }) => {
        const p = templateParagraphs[paragraphIndex] ?? templateParagraphs[12];
        const pPr = (p.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) ?? [''])[0];
        const rPr = (p.match(/<w:r[ >][\s\S]*?(<w:rPr>[\s\S]*?<\/w:rPr>)/) ?? ['', ''])[1];
        const runs = text
          .split(/(\d+)/)
          .filter(Boolean)
          .map(
            (seg) => `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(seg)}</w:t></w:r>`,
          )
          .join('');
        return `<w:p>${pPr}${runs}</w:p>`;
      })
      .join('');

  const doc = new DOMParser().parseFromString(targetXml, 'application/xml');
  const bodyEl = doc.getElementsByTagName('w:body')[0];
  const children = Array.from(bodyEl.children);
  const dateIdx = children.findIndex((el) =>
    /^\s*التاريخ/.test(
      Array.from(el.getElementsByTagName('w:t'))
        .map((t) => t.textContent ?? '')
        .join(''),
    ),
  );

  children
    .slice(Math.max(dateIdx, 0))
    .filter((el) => el.nodeName !== 'w:sectPr')
    .forEach((el) => el.remove());

  const sectPr = Array.from(bodyEl.children).find((el) => el.nodeName === 'w:sectPr') ?? null;
  bodyEl.insertBefore(doc.createComment('CORRESPONDENCE_BODY'), sectPr);

  const generatedXml = makeXmlRows(parts.filter((part) => dateIdx < 0 || part.paragraphIndex >= 3));
  const serialized = new XMLSerializer()
    .serializeToString(doc)
    .replace('<!--CORRESPONDENCE_BODY-->', () => generatedXml);

  targetZip.file('word/document.xml', serialized);

  return targetZip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
