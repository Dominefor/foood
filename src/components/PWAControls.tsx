import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? <Download className="w-4 h-4 shrink-0" /> : <Smartphone className="w-4 h-4 shrink-0" />}
        <span>{isIOS ? 'На экран iPhone' : 'Установить'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Добавить на экран iPhone
                </h3>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  Приложение будет открываться как отдельная программа на твоём телефоне и работать даже без интернета.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Закрыть подсказку"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-[#1E211E] dark:text-[#EFECE6]">
              <li className="flex items-start gap-3 p-3 rounded-xl bg-white/80 dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800">
                <span className="font-mono-num text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] mt-0.5">
                  01
                </span>
                <span>
                  Открой «Ю-Баланс» в браузере <strong>Safari</strong> на iPhone.
                </span>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-xl bg-white/80 dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800">
                <span className="font-mono-num text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] mt-0.5">
                  02
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Нажми кнопку <strong>Поделиться</strong> <Share className="w-4 h-4 inline text-[#4B754A] dark:text-[#85AD84]" /> на нижней панели Safari.
                </span>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-xl bg-white/80 dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800">
                <span className="font-mono-num text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] mt-0.5">
                  03
                </span>
                <span>
                  Пролистай вниз и выбери <strong>«На экран „Домой“»</strong> → «Добавить».
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#272B27] text-[#EFECE6] border border-[#D4B98C]/40 px-3.5 py-2 text-xs font-medium shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-[#D4B98C] shrink-0" />
      <span>Офлайн-режим — рецепты и дневник работают с телефона</span>
    </div>
  );
};
