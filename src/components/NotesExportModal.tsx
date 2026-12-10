import React, { useState } from 'react';
import { Check, Copy, FileDown, Share2, X } from 'lucide-react';
import {
  copyTextToClipboard,
  downloadTextFile,
  shareToAppleNotes,
} from '../utils/notesExport';

interface NotesExportModalProps {
  title: string;
  content: string;
  filename?: string;
  onClose: () => void;
}

export const NotesExportModal: React.FC<NotesExportModalProps> = ({
  title,
  content,
  filename = 'midori-note.txt',
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleShareNotes = async () => {
    const result = await shareToAppleNotes(title, content);
    if (result === 'shared') {
      setFeedback('Открыто меню «Поделиться» — выберите «Заметки».');
    } else if (result === 'copied') {
      setFeedback('Текст скопирован — вставьте его в приложение «Заметки» на iPhone.');
    }
  };

  const handleCopy = async () => {
    await copyTextToClipboard(content);
    setFeedback('Готово! Скопировано в буфер обмена.');
  };

  const handleDownload = () => {
    downloadTextFile(filename, content);
    setFeedback('Текстовый файл сохранён.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Экспорт в Заметки iPhone
            </h3>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Чеклисты ☐ автоматически превращаются в интерактивные кружочки в Apple Notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно экспорта"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <pre className="mt-4 flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4 text-xs leading-relaxed text-[#1E211E] dark:text-[#EFECE6] font-sans">
          {content}
        </pre>

        {feedback && (
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleShareNotes}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <Share2 className="w-4 h-4" />
            <span>Отправить в Заметки iPhone</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>Копировать текст</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              <FileDown className="w-4 h-4" />
              <span>Скачать .txt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
