import { Archive, FileText, Moon, PenLine, Sun } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ArchivePanel } from './components/ArchivePanel';
import { ComposerPanel } from './components/ComposerPanel';
import { LetterPreview } from './components/LetterPreview';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  buildDocxFilename,
  createFreshDraft,
  extractDocxText,
  generateDocxBlob,
  importDocxDraft,
  triggerBlobDownload,
} from './lib/correspondence';
import {
  addArchivedFile,
  deleteArchivedFile,
  getAllArchivedFiles,
  loadPeople,
  loadSavedLetters,
  loadThemePreference,
  persistPeople,
  persistSavedLetters,
  persistThemePreference,
} from './lib/storage';
import type { ArchivedFile, LetterDraft, PersonSuggestion, SavedLetter } from './types';

type DesktopView = 'compose' | 'archive';
type MobileTab = 'compose' | 'preview' | 'archive';

export default function App() {
  const [view, setView] = useState<DesktopView>('compose');
  const [mobileTab, setMobileTab] = useState<MobileTab>('compose');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());

  const [draft, setDraft] = useState<LetterDraft>(() => createFreshDraft());
  const [people, setPeople] = useState<PersonSuggestion[]>(() => loadPeople());
  const [{ letters, ok: storageOk }, setLettersState] = useState(() => loadSavedLetters());
  const [files, setFiles] = useState<ArchivedFile[]>([]);

  const [customSourceBlob, setCustomSourceBlob] = useState<Blob | null>(null);
  const [customSourceId, setCustomSourceId] = useState<number | undefined>(undefined);
  const [customSourceName, setCustomSourceName] = useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState('');
  const [archiveStatus, setArchiveStatus] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    persistThemePreference(theme);
  }, [theme]);

  const refreshFiles = useCallback(async () => {
    try {
      const records = await getAllArchivedFiles();
      setFiles(records);
      const enriched = await Promise.all(
        records.map(async (f) => {
          if (/\.docx$/i.test(f.name)) {
            const text = await extractDocxText(f.blob).catch(() => '');
            return { ...f, text };
          }
          return f;
        }),
      );
      setFiles(enriched);
    } catch {
      setArchiveStatus('تعذّر فتح أرشيف الملفات المحلي.');
    }
  }, []);

  useEffect(() => {
    refreshFiles();
  }, [refreshFiles]);

  const updateField = <K extends keyof LetterDraft>(field: K, value: LetterDraft[K]) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectPerson = (name: string) => {
    const match = people.find((p) => p.who === name.trim());
    if (match) {
      setDraft((prev) => ({
        ...prev,
        who: name,
        to: match.to,
        g: match.g,
      }));
    } else {
      setDraft((prev) => ({ ...prev, who: name }));
    }
  };

  const savePersonEntry = (d: LetterDraft) => {
    const name = d.who.trim();
    if (!name) return false;
    const next: PersonSuggestion[] = [
      { who: name, to: d.to.trim(), g: d.g },
      ...people.filter((p) => p.who !== name),
    ];
    if (persistPeople(next)) {
      setPeople(next);
      return true;
    }
    setStatusMessage('تعذّر حفظ المقترحات.');
    return false;
  };

  const handleAddPerson = () => {
    if (!draft.who.trim()) {
      setStatusMessage('اكتب اسم المرسل إليه أولاً.');
      return;
    }
    if (savePersonEntry(draft)) {
      setStatusMessage('أُضيف الاسم إلى المقترحات.');
    }
  };

  const handleDeletePerson = () => {
    const name = draft.who.trim();
    if (!name) return;
    const next = people.filter((p) => p.who !== name);
    if (persistPeople(next)) {
      setPeople(next);
      setStatusMessage('حُذف الاسم من المقترحات.');
    } else {
      setStatusMessage('تعذّر تحديث المقترحات.');
    }
  };

  const updateLetters = (next: SavedLetter[]): boolean => {
    if (!storageOk) {
      setStatusMessage('تعذّر الوصول إلى الأرشيف.');
      return false;
    }
    if (persistSavedLetters(next)) {
      setLettersState({ letters: next, ok: true });
      return true;
    }
    setStatusMessage('لم يتم الحفظ في الأرشيف.');
    return false;
  };

  const handleSaveLetter = () => {
    const entry: SavedLetter = {
      id: Date.now(),
      file: customSourceId,
      date: draft.date.trim(),
      g: draft.g,
      who: draft.who.trim(),
      to: draft.to.trim(),
      subject: draft.subject.trim(),
      body: draft.body.trim(),
      att: draft.att.trim(),
      cc: draft.cc.trim(),
    };
    const next = [
      entry,
      ...letters.filter(
        (x) =>
          !(
            x.subject === entry.subject &&
            x.date === entry.date &&
            x.who === entry.who &&
            x.to === entry.to
          ),
      ),
    ];
    if (updateLetters(next)) {
      savePersonEntry(draft);
      setStatusMessage('تم الحفظ في الأرشيف.');
    }
  };

  const handleNewLetter = () => {
    setDraft(createFreshDraft());
    setCustomSourceBlob(null);
    setCustomSourceId(undefined);
    setCustomSourceName(null);
    setStatusMessage('');
  };

  const handleExportWord = async () => {
    setIsExporting(true);
    try {
      const blob = await generateDocxBlob(draft, customSourceBlob);
      triggerBlobDownload(buildDocxFilename(draft), blob);
      setStatusMessage('تم تجهيز وتنزيل ملف Word.');
    } catch {
      setStatusMessage('تعذّر إنشاء ملف Word.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList) => {
    try {
      for (const file of Array.from(fileList)) {
        await addArchivedFile(file);
      }
      setArchiveStatus('أُضيفت الملفات إلى الأرشيف.');
      await refreshFiles();
    } catch {
      setArchiveStatus('تعذّر حفظ الملف في الأرشيف.');
    }
  };

  const handleUseLetter = (letter: SavedLetter) => {
    setDraft({
      date: letter.date || '',
      g: letter.g || 'f',
      who: letter.who || '',
      to: letter.to || '',
      subject: letter.subject || '',
      body: letter.body || '',
      att: letter.att || '',
      cc: letter.cc || '',
    });
    const linkedFile = files.find((f) => f.id === letter.file);
    if (linkedFile) {
      setCustomSourceBlob(linkedFile.blob);
      setCustomSourceId(linkedFile.id);
      setCustomSourceName(linkedFile.name);
    } else {
      setCustomSourceBlob(null);
      setCustomSourceId(undefined);
      setCustomSourceName(null);
    }
    setView('compose');
    setMobileTab('compose');
    setStatusMessage('تم تحميل الرسالة من الأرشيف.');
  };

  const handleUseFile = async (file: ArchivedFile) => {
    try {
      const imported = await importDocxDraft(file.blob);
      if (!imported) {
        setArchiveStatus('لم أجد سطر «الموضوع» في هذا الملف.');
        return;
      }
      setDraft(imported);
      setCustomSourceBlob(file.blob);
      setCustomSourceId(file.id);
      setCustomSourceName(file.name);
      setView('compose');
      setMobileTab('compose');
      setStatusMessage('استُورد نص الملف، سيُصدَّر بترويسة وتذييل هذا الملف.');
    } catch {
      setArchiveStatus('تعذّرت قراءة ملف Word.');
    }
  };

  const handleViewFile = async (file: ArchivedFile): Promise<string | null> => {
    try {
      return await extractDocxText(file.blob);
    } catch {
      setArchiveStatus('تعذّرت قراءة محتوى الملف.');
      return null;
    }
  };

  const handleDeleteFile = async (id: number) => {
    try {
      await deleteArchivedFile(id);
      if (customSourceId === id) {
        setCustomSourceBlob(null);
        setCustomSourceId(undefined);
        setCustomSourceName(null);
      }
      await refreshFiles();
      setArchiveStatus('حُذف الملف من الأرشيف.');
    } catch {
      setArchiveStatus('تعذّر حذف الملف.');
    }
  };

  const switchDesktopView = (next: DesktopView) => {
    setView(next);
    setMobileTab(next === 'archive' ? 'archive' : 'compose');
  };

  return (
    <div className="min-h-screen bg-[#eef2f0] text-[#16302b] transition-colors dark:bg-[#0e1614] dark:text-[#e6efec]">
      {/* Top Bar: 3 clean zones */}
      <header className="print-hide sticky top-0 z-30 border-b border-[#d2ddd9] bg-white/95 backdrop-blur-md dark:border-[#243430] dark:bg-[#131e1b]/95">
        <div className="mx-auto flex h-14 max-w-[1220px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => switchDesktopView('compose')}
            className="text-lg font-bold tracking-tight text-[#16302b] dark:text-[#e6efec] whitespace-nowrap shrink-0 cursor-pointer"
          >
            مُعِدّ المراسلات
          </button>

          {/* Zone 2: Primary navigation (desktop) */}
          <nav
            className="hidden items-center gap-6 lg:flex"
            aria-label="التنقل الرئيسي"
          >
            <button
              type="button"
              onClick={() => switchDesktopView('compose')}
              className={`border-b-2 py-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'compose'
                  ? 'border-[#0f6b57] text-[#0f6b57] dark:border-[#52bfa2] dark:text-[#62c3a9]'
                  : 'border-transparent text-[#4e6560] hover:text-[#16302b] dark:text-[#98afa9] dark:hover:text-[#e6efec]'
              }`}
            >
              إعداد الرسالة
            </button>
            <button
              type="button"
              onClick={() => switchDesktopView('archive')}
              className={`border-b-2 py-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'archive'
                  ? 'border-[#0f6b57] text-[#0f6b57] dark:border-[#52bfa2] dark:text-[#62c3a9]'
                  : 'border-transparent text-[#4e6560] hover:text-[#16302b] dark:text-[#98afa9] dark:hover:text-[#e6efec]'
              }`}
            >
              الأرشيف
            </button>
          </nav>

          {/* Zone 3: Install CTA + theme toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#d2ddd9] bg-[#f5f8f7] text-[#2d4a44] transition-colors hover:bg-[#e5eeeb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:border-[#2c403b] dark:bg-[#192723] dark:text-[#c7d9d3] dark:hover:bg-[#22342f] cursor-pointer"
              aria-label={theme === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="print-only-container mb-safe-nav mx-auto max-w-[1220px] px-4 pt-5 sm:px-6 lg:pt-6">
        {view === 'archive' ? (
          <div className={mobileTab === 'archive' ? 'block' : 'hidden lg:block'}>
            <ArchivePanel
              letters={letters}
              files={files}
              storageOk={storageOk}
              statusMessage={archiveStatus}
              onUploadFiles={handleUploadFiles}
              onUseLetter={handleUseLetter}
              onDeleteLetter={(id) => {
                if (updateLetters(letters.filter((item) => item.id !== id))) {
                  setArchiveStatus('حُذفت الرسالة من الأرشيف.');
                }
              }}
              onViewFile={handleViewFile}
              onUseFile={handleUseFile}
              onDownloadFile={(file) => {
                triggerBlobDownload(file.name, file.blob);
                setArchiveStatus('تم تنزيل الملف.');
              }}
              onDeleteFile={handleDeleteFile}
              onStatus={setArchiveStatus}
            />
          </div>
        ) : (
          <div className="print-only-container grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-start">
            <div className={mobileTab === 'compose' ? 'block' : 'hidden lg:block'}>
              <ComposerPanel
                draft={draft}
                people={people}
                statusMessage={statusMessage}
                onChangeField={updateField}
                onSelectPerson={handleSelectPerson}
                onAddPerson={handleAddPerson}
                onDeletePerson={handleDeletePerson}
                onSaveLetter={handleSaveLetter}
                onNewLetter={handleNewLetter}
              />
            </div>

            <div
              className={`print-only-container ${
                mobileTab === 'preview' ? 'block' : 'hidden lg:block'
              }`}
            >
              <LetterPreview
                draft={draft}
                customSourceName={customSourceName}
                isExporting={isExporting}
                onExportWord={handleExportWord}
                onClearCustomSource={() => {
                  setCustomSourceBlob(null);
                  setCustomSourceId(undefined);
                  setCustomSourceName(null);
                  setStatusMessage('تم الرجوع إلى القالب الرسمي.');
                }}
              />
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="print-hide fixed bottom-0 left-0 right-0 z-40 grid grid-cols-3 border-t border-[#d2ddd9] bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-[#243430] dark:bg-[#131e1b]/95"
        aria-label="التنقل على الهاتف"
      >
        <button
          type="button"
          onClick={() => {
            setView('compose');
            setMobileTab('compose');
          }}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'compose'
              ? 'text-[#0f6b57] dark:text-[#62c3a9]'
              : 'text-[#5b716c] dark:text-[#8ea59f]'
          }`}
        >
          <PenLine className="h-5 w-5" aria-hidden="true" />
          <span>إعداد</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setView('compose');
            setMobileTab('preview');
          }}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'preview'
              ? 'text-[#0f6b57] dark:text-[#62c3a9]'
              : 'text-[#5b716c] dark:text-[#8ea59f]'
          }`}
        >
          <FileText className="h-5 w-5" aria-hidden="true" />
          <span>معاينة</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setView('archive');
            setMobileTab('archive');
          }}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTab === 'archive'
              ? 'text-[#0f6b57] dark:text-[#62c3a9]'
              : 'text-[#5b716c] dark:text-[#8ea59f]'
          }`}
        >
          <Archive className="h-5 w-5" aria-hidden="true" />
          <span>الأرشيف</span>
        </button>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
