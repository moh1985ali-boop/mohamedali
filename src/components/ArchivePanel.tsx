import { Copy, Download, Eye, FolderOpen, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { normalizeArabic } from '../lib/correspondence';
import type { ArchivedFile, SavedLetter } from '../types';

interface ArchivePanelProps {
  letters: SavedLetter[];
  files: ArchivedFile[];
  storageOk: boolean;
  statusMessage: string;
  onUploadFiles: (fileList: FileList) => void;
  onUseLetter: (letter: SavedLetter) => void;
  onDeleteLetter: (id: number) => void;
  onViewFile: (file: ArchivedFile) => Promise<string | null>;
  onUseFile: (file: ArchivedFile) => void;
  onDownloadFile: (file: ArchivedFile) => void;
  onDeleteFile: (id: number) => void;
  onStatus: (msg: string) => void;
}

export function ArchivePanel({
  letters,
  files,
  storageOk,
  statusMessage,
  onUploadFiles,
  onUseLetter,
  onDeleteLetter,
  onViewFile,
  onUseFile,
  onDownloadFile,
  onDeleteFile,
  onStatus,
}: ArchivePanelProps) {
  const [query, setQuery] = useState('');
  const [viewerTitle, setViewerTitle] = useState('اضغط «عرض» لقراءة رسالة أو ملف');
  const [viewerText, setViewerText] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const viewerRef = useRef<HTMLTextAreaElement | null>(null);

  const normalizedQuery = useMemo(() => normalizeArabic(query.trim()), [query]);

  const filteredLetters = useMemo(
    () =>
      letters.filter((item) =>
        normalizeArabic(
          [item.subject, item.who, item.to, item.body, item.att, item.cc].join(' '),
        ).includes(normalizedQuery),
      ),
    [letters, normalizedQuery],
  );

  const filteredFiles = useMemo(
    () =>
      files.filter((file) =>
        normalizeArabic(`${file.name} ${file.text ?? ''}`).includes(normalizedQuery),
      ),
    [files, normalizedQuery],
  );

  const handleCopy = async () => {
    const el = viewerRef.current;
    if (!el || !el.value) return;
    const selected = el.value.slice(el.selectionStart, el.selectionEnd) || el.value;
    try {
      await navigator.clipboard.writeText(selected);
      onStatus('نُسخ النص بنجاح.');
    } catch {
      el.select();
      onStatus('النص محدد، اضغط Ctrl+C للنسخ.');
    }
  };

  const handleDeleteConfirm = (key: string, action: () => void) => {
    if (confirmDeleteKey === key) {
      setConfirmDeleteKey(null);
      action();
    } else {
      setConfirmDeleteKey(key);
    }
  };

  const totalMatches = filteredLetters.length + filteredFiles.length;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-start">
      {/* Left: List & Search */}
      <section className="rounded-2xl border border-[#d2ddd9] bg-white p-5 sm:p-6 dark:border-[#263834] dark:bg-[#172320]">
        <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#e0e8e5] pb-3 dark:border-[#253632]">
          <h1 className="text-xl font-bold text-[#16302b] dark:text-[#e6efec]">الأرشيف</h1>
          <span className="text-xs text-[#5d736e] dark:text-[#8ea59f] tabular-nums">
            {letters.length} رسالة · {files.length} ملف
          </span>
        </div>

        {!storageOk && (
          <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            تعذّر الوصول إلى التخزين المحلي للمتصفح.
          </p>
        )}

        <div className="space-y-3">
          <label className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#9dbab1] bg-[#f4f8f6] px-4 py-2.5 text-sm font-semibold text-[#0f6b57] transition-colors hover:bg-[#e8f2ee] dark:border-[#34544c] dark:bg-[#121e1b] dark:text-[#62c3a9] dark:hover:bg-[#192b26]">
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>إضافة ملفات Word أو مرفقات من جهازك</span>
            <input
              type="file"
              multiple
              className="sr-only"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onUploadFiles(e.target.files);
                }
                e.target.value = '';
              }}
            />
          </label>

          <div className="relative">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b827c]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث في العناوين وأسماء المرسل إليهم ونص الرسائل..."
              aria-label="بحث في الأرشيف"
              className="w-full rounded-lg border border-[#c7d4cf] bg-[#fbfdfc] py-2.5 pr-9 pl-3 text-sm text-[#16302b] placeholder:text-[#6e857f] transition-colors focus:border-[#0f6b57] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6b57]/25 dark:border-[#304540] dark:bg-[#131f1c] dark:text-[#e6efec] dark:placeholder:text-[#78918a] dark:focus:border-[#52bfa2]"
            />
          </div>
        </div>

        <div className="mt-4 max-h-[62vh] divide-y divide-[#e4ece9] overflow-y-auto dark:divide-[#243430]">
          {filteredLetters.map((letter) => {
            const deleteKey = `letter-${letter.id}`;
            return (
              <div
                key={deleteKey}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#16302b] dark:text-[#e6efec]">
                    {letter.subject || 'بلا موضوع'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5d736e] dark:text-[#8ea59f] tabular-nums">
                    {[letter.who, letter.date].filter(Boolean).join(' · ') || 'رسالة محفوظة'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setViewerTitle(letter.subject || 'بلا موضوع');
                      setViewerText(letter.body || '');
                      onStatus('');
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#b8cdc7] px-2.5 py-1 text-xs font-semibold text-[#0f6b57] hover:bg-[#edf4f2] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>عرض</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseLetter(letter)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#b8cdc7] px-2.5 py-1 text-xs font-semibold text-[#0f6b57] hover:bg-[#edf4f2] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
                  >
                    <span>استخدام</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteConfirm(deleteKey, () => onDeleteLetter(letter.id))
                    }
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      confirmDeleteKey === deleteKey
                        ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                        : 'border-[#d6dedb] text-[#5a6f6a] hover:border-red-300 hover:text-red-700 dark:border-[#2e403c] dark:text-[#9cb1ab] dark:hover:border-red-800 dark:hover:text-red-300'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{confirmDeleteKey === deleteKey ? 'تأكيد الحذف' : 'حذف'}</span>
                  </button>
                </div>
              </div>
            );
          })}

          {filteredFiles.map((file) => {
            const deleteKey = `file-${file.id}`;
            const isDocx = /\.docx$/i.test(file.name);
            return (
              <div
                key={deleteKey}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#16302b] dark:text-[#e6efec]">
                    {file.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5d736e] dark:text-[#8ea59f]">
                    {isDocx ? 'ملف Word محفوظ محلياً' : 'مرفق محفوظ محلياً'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {isDocx && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const text = await onViewFile(file);
                          if (text !== null) {
                            setViewerTitle(file.name);
                            setViewerText(text);
                            onStatus('');
                          }
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#b8cdc7] px-2.5 py-1 text-xs font-semibold text-[#0f6b57] hover:bg-[#edf4f2] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>عرض</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUseFile(file)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#b8cdc7] px-2.5 py-1 text-xs font-semibold text-[#0f6b57] hover:bg-[#edf4f2] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
                      >
                        <span>استخدام</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onDownloadFile(file)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#b8cdc7] px-2.5 py-1 text-xs font-semibold text-[#0f6b57] hover:bg-[#edf4f2] dark:border-[#34544c] dark:text-[#62c3a9] dark:hover:bg-[#1e312d] whitespace-nowrap cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تنزيل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteConfirm(deleteKey, () => onDeleteFile(file.id))}
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      confirmDeleteKey === deleteKey
                        ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                        : 'border-[#d6dedb] text-[#5a6f6a] hover:border-red-300 hover:text-red-700 dark:border-[#2e403c] dark:text-[#9cb1ab] dark:hover:border-red-800 dark:hover:text-red-300'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{confirmDeleteKey === deleteKey ? 'تأكيد الحذف' : 'حذف'}</span>
                  </button>
                </div>
              </div>
            );
          })}

          {totalMatches === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FolderOpen className="h-9 w-9 text-[#8ba19b]" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#2d4a44] dark:text-[#b9ccc6]">
                لا توجد نتائج في الأرشيف
              </p>
              <p className="mt-1 text-xs text-[#647a74] dark:text-[#8ea59f]">
                احفظ رسائلك من صفحة «إعداد الرسالة» أو أضف ملفات Word من جهازك.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Right: Reader */}
      <section className="rounded-2xl border border-[#d2ddd9] bg-white p-5 sm:p-6 dark:border-[#263834] dark:bg-[#172320]">
        <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#e0e8e5] pb-3 dark:border-[#253632]">
          <h2 className="truncate text-base font-bold text-[#16302b] dark:text-[#e6efec]">
            {viewerTitle}
          </h2>
        </div>

        <textarea
          ref={viewerRef}
          readOnly
          value={viewerText}
          aria-label="نص الرسالة المعروضة"
          placeholder="يظهر نص الرسالة أو محتوى ملف Word هنا..."
          className="min-h-[54vh] w-full resize-y rounded-lg border border-[#c7d4cf] bg-[#fbfdfc] p-4 text-[15px] leading-relaxed text-[#16302b] placeholder:text-[#6e857f] focus:outline-none dark:border-[#304540] dark:bg-[#131f1c] dark:text-[#e6efec] dark:placeholder:text-[#78918a]"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!viewerText}
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0f6b57] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5444] disabled:opacity-45 dark:bg-[#52bfa2] dark:text-[#07211a] dark:hover:bg-[#6bd0b5] whitespace-nowrap cursor-pointer"
          >
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>نسخ النص المحدد أو الكل</span>
          </button>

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
      </section>
    </div>
  );
}
