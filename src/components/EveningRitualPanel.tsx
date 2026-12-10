import React, { useEffect, useState } from 'react';
import { Check, Coffee, MoonStar, Sparkles, Wind } from 'lucide-react';
import {
  GRATITUDE_QUICK_IDEAS,
  KITCHEN_CLOSED_TOASTS,
  pickRandomFrom,
} from '../data/warmMessages';
import type { DailyLog } from '../types';
import { playBambooTapSound, playWaterDropSound } from '../utils/sounds';

interface EveningRitualPanelProps {
  log: DailyLog;
  onUpdateEvening: (patch: {
    eveningGratitude?: string;
    eveningKitchenClosed?: boolean;
  }) => void;
  onOpenBreathing: () => void;
  onShowWarmToast: (msg: string) => void;
}

export const EveningRitualPanel: React.FC<EveningRitualPanelProps> = ({
  log,
  onUpdateEvening,
  onOpenBreathing,
  onShowWarmToast,
}) => {
  const [noteDraft, setNoteDraft] = useState(log.eveningGratitude || '');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setNoteDraft(log.eveningGratitude || '');
    setSavedFlag(false);
  }, [log.date, log.eveningGratitude]);

  const handleSaveNote = (text: string) => {
    const clean = text.trim();
    onUpdateEvening({ eveningGratitude: clean });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2200);
  };

  const kitchenClosed = Boolean(log.eveningKitchenClosed);

  return (
    <div className="space-y-4 pt-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Шаг 1: За что похвалить себя сегодня */}
        <div className="lg:col-span-7 rounded-xl bg-white/85 dark:bg-[#121412]/80 border border-stone-200/80 dark:border-stone-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7B4F] dark:text-[#D4B98C]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>1. За что хочется поблагодарить себя сегодня?</span>
            </div>
            {savedFlag && (
              <span className="text-[11px] font-medium text-[#4B754A] dark:text-[#85AD84]">
                Сохранено
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GRATITUDE_QUICK_IDEAS.map((idea) => {
              const selected = noteDraft.trim() === idea;
              return (
                <button
                  key={idea}
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setNoteDraft(idea);
                    handleSaveNote(idea);
                    onShowWarmToast('Тёплая благодарность себе сохранена!');
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs text-left transition-colors ${
                    selected
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] font-medium'
                      : 'bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-[#4B754A]/50'
                  }`}
                >
                  {idea}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={() => {
                if (noteDraft.trim() !== (log.eveningGratitude || '').trim()) {
                  handleSaveNote(noteDraft);
                }
              }}
              placeholder="Или напиши пару слов от себя — даже самая маленькая радость считается..."
              className="flex-1 min-h-[44px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3.5 text-xs sm:text-sm text-[#1E211E] dark:text-[#EFECE6] placeholder:text-stone-400"
            />
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                handleSaveNote(noteDraft);
                if (noteDraft.trim()) {
                  onShowWarmToast('Записано в твой спокойный вечер.');
                }
              }}
              className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1F1C] text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
            >
              Сохранить
            </button>
          </div>
        </div>

        {/* Шаг 2 и 3: Кухня закрыта с теплом + дыхание перед сном */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              const nextVal = !kitchenClosed;
              onUpdateEvening({ eveningKitchenClosed: nextVal });
              if (nextVal) {
                playWaterDropSound();
                onShowWarmToast(pickRandomFrom(KITCHEN_CLOSED_TOASTS));
              } else {
                playBambooTapSound();
              }
            }}
            className={`w-full min-h-[68px] p-4 rounded-xl border text-left flex items-start gap-3 transition-colors ${
              kitchenClosed
                ? 'border-[#4B754A]/60 dark:border-[#85AD84]/60 bg-[#4B754A]/12 dark:bg-[#85AD84]/15'
                : 'border-stone-200/80 dark:border-stone-800 bg-white/85 dark:bg-[#121412]/80 hover:border-[#4B754A]/50'
            }`}
          >
            <span
              className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                kitchenClosed
                  ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                  : 'border border-stone-300 dark:border-stone-700 bg-[#F7F4EE] dark:bg-[#1B1F1C]'
              }`}
            >
              {kitchenClosed ? <Check className="w-4 h-4" /> : <Coffee className="w-3.5 h-3.5 text-stone-500" />}
            </span>
            <span className="min-w-0">
              <span className="block text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                {kitchenClosed
                  ? 'Кухня закрыта с теплом · спокойной ночи'
                  : '2. Закрыть кухню на сегодня с теплом'}
              </span>
              <span className="mt-1 block text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                После этого — только вода, ромашка или мятный чай. Если вдруг очень голодно, тёплый кефир с корицей всегда можно без вины.
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playBambooTapSound();
              onOpenBreathing();
            }}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Wind className="w-4 h-4" />
            <span>3. 2 минуты дыхания перед сном</span>
            <MoonStar className="w-4 h-4 opacity-80" />
          </button>
        </div>
      </div>
    </div>
  );
};
