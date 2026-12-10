import React, { useEffect, useState } from 'react';
import {
  Check,
  Coffee,
  Heart,
  MoonStar,
  Smartphone,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  EVENING_DIGITAL_REST_TOASTS,
  EVENING_PROMPT_QUESTIONS,
  EVENING_TEA_TOASTS,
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
    eveningPromptKey?: string;
    eveningTeaDone?: boolean;
    eveningDigitalRestDone?: boolean;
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
  const [activePromptId, setActivePromptId] = useState<string>(
    () => log.eveningPromptKey || 'praise'
  );
  const [noteDraft, setNoteDraft] = useState(log.eveningGratitude || '');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setNoteDraft(log.eveningGratitude || '');
    if (log.eveningPromptKey) {
      setActivePromptId(log.eveningPromptKey);
    }
    setSavedFlag(false);
  }, [log.date, log.eveningGratitude, log.eveningPromptKey]);

  const activePrompt =
    EVENING_PROMPT_QUESTIONS.find((q) => q.id === activePromptId) ||
    EVENING_PROMPT_QUESTIONS[0];

  const handleSaveNote = (text: string, promptId = activePromptId) => {
    const clean = text.trim();
    onUpdateEvening({
      eveningGratitude: clean,
      eveningPromptKey: promptId,
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2400);
  };

  const handleSelectIdea = (idea: string) => {
    playBambooTapSound();
    let nextText = idea;
    if (noteDraft.trim() && !noteDraft.includes(idea)) {
      nextText = `${noteDraft.trim()} · ${idea}`;
    }
    setNoteDraft(nextText);
    handleSaveNote(nextText);
    onShowWarmToast('Тёплая благодарность себе сохранена!');
  };

  const kitchenClosed = Boolean(log.eveningKitchenClosed);
  const teaDone = Boolean(log.eveningTeaDone);
  const digitalRestDone = Boolean(log.eveningDigitalRestDone);

  // Считаем прогресс закрытия дня
  const closureItemsCount =
    (kitchenClosed ? 1 : 0) +
    (teaDone ? 1 : 0) +
    (digitalRestDone ? 1 : 0) +
    (Boolean(log.eveningGratitude?.trim()) ? 1 : 0);

  const isDayWoundDown = kitchenClosed && (Boolean(log.eveningGratitude?.trim()) || teaDone);

  return (
    <div className="space-y-4 pt-1">
      {/* Шаг 1: Уютный вопрос для выдоха и похвалы себе */}
      <div className="rounded-2xl bg-white/85 dark:bg-[#121412]/80 border border-stone-200/80 dark:border-stone-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200/70 dark:border-stone-800/80 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#9A7B4F]/15 dark:bg-[#D4B98C]/20 text-[#9A7B4F] dark:text-[#D4B98C] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              1. Уютный вопрос для выдоха дня
            </span>
            <span className="text-[11px] font-serif text-[#9A7B4F] dark:text-[#D4B98C] px-1.5 py-0.5 rounded bg-[#9A7B4F]/10 dark:bg-[#D4B98C]/15 border border-[#9A7B4F]/20 dark:border-[#D4B98C]/20">
              裕 · Покой
            </span>
          </div>

          {savedFlag && (
            <span className="text-xs font-medium text-[#4B754A] dark:text-[#85AD84] inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              Сохранено с теплом
            </span>
          )}
        </div>

        {/* Переключатель уютных тем/вопросов */}
        <div className="flex flex-wrap gap-1.5">
          {EVENING_PROMPT_QUESTIONS.map((q) => {
            const isSelected = activePromptId === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setActivePromptId(q.id);
                  onUpdateEvening({ eveningPromptKey: q.id });
                }}
                className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-[#9A7B4F] text-white dark:bg-[#D4B98C] dark:text-[#121412] shadow-sm'
                    : 'bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:border-[#9A7B4F]/40'
                }`}
              >
                {q.badge}
              </button>
            );
          })}
        </div>

        {/* Текущий выбранный вопрос */}
        <div className="rounded-xl bg-[#F7F4EE]/80 dark:bg-[#1B1F1C]/80 border border-stone-200/60 dark:border-stone-800/60 p-3.5">
          <p className="font-display text-base sm:text-lg font-semibold text-[#1E211E] dark:text-[#EFECE6]">
            {activePrompt.question}
          </p>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {activePrompt.hint}
          </p>
        </div>

        {/* Быстрые идеи-лепестки под этот вопрос */}
        <div>
          <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1.5">
            Нажми, если откликается:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activePrompt.ideas.map((idea) => {
              const selected = noteDraft.includes(idea);
              return (
                <button
                  key={idea}
                  type="button"
                  onClick={() => handleSelectIdea(idea)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-xl text-xs text-left transition-colors ${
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
        </div>

        {/* Поле для свободной записи мысли */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            onBlur={() => {
              if (noteDraft.trim() !== (log.eveningGratitude || '').trim()) {
                handleSaveNote(noteDraft);
              }
            }}
            placeholder="Или напиши своими словами — даже пара тёплых фраз дают спокойствие..."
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
            className="min-h-[44px] px-5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1F1C] text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Heart className="w-3.5 h-3.5 text-[#9A7B4F] dark:text-[#D4B98C]" />
            <span>Сохранить</span>
          </button>
        </div>
      </div>

      {/* Шаг 2: Мягкое завершение дня (4 опоры уюта) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#4B754A]/15 dark:bg-[#85AD84]/20 text-[#4B754A] dark:text-[#85AD84] flex items-center justify-center">
              <MoonStar className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              2. Мягкое завершение дня · 湯 Тепло
            </span>
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400 font-mono-num">
            {closureItemsCount} из 4 выполнено
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Пункт 1: Тёплый вечерний напиток */}
          <button
            type="button"
            onClick={() => {
              const nextVal = !teaDone;
              onUpdateEvening({ eveningTeaDone: nextVal });
              if (nextVal) {
                playWaterDropSound();
                onShowWarmToast(pickRandomFrom(EVENING_TEA_TOASTS));
              } else {
                playBambooTapSound();
              }
            }}
            className={`min-h-[72px] p-3.5 rounded-xl border text-left flex items-start gap-3 transition-colors ${
              teaDone
                ? 'border-[#9A7B4F]/60 dark:border-[#D4B98C]/60 bg-[#9A7B4F]/10 dark:bg-[#D4B98C]/15'
                : 'border-stone-200/80 dark:border-stone-800 bg-white/85 dark:bg-[#121412]/80 hover:border-[#9A7B4F]/40'
            }`}
          >
            <span
              className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                teaDone
                  ? 'bg-[#9A7B4F] text-white dark:bg-[#D4B98C] dark:text-[#121412]'
                  : 'border border-stone-300 dark:border-stone-700 bg-[#F7F4EE] dark:bg-[#1B1F1C]'
              }`}
            >
              {teaDone ? <Check className="w-4 h-4" /> : <Coffee className="w-3.5 h-3.5 text-stone-500" />}
            </span>
            <span className="min-w-0">
              <span className="block text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Тёплый согревающий напиток
              </span>
              <span className="mt-0.5 block text-[11px] text-stone-600 dark:text-stone-400 leading-snug">
                Ромашка, мята, ройбуш или стакан тёплой воды для спокойного сна.
              </span>
            </span>
          </button>

          {/* Пункт 2: Кухня закрыта с теплом */}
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
            className={`min-h-[72px] p-3.5 rounded-xl border text-left flex items-start gap-3 transition-colors ${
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
                {kitchenClosed ? 'Кухня закрыта с теплом ✓' : 'Закрыть кухню на сегодня'}
              </span>
              <span className="mt-0.5 block text-[11px] text-stone-600 dark:text-stone-400 leading-snug">
                Тело сыто, холодильник отдыхает. Если голодно — кефир с корицей всегда можно.
              </span>
            </span>
          </button>

          {/* Пункт 3: Телефон и чаты в сторону */}
          <button
            type="button"
            onClick={() => {
              const nextVal = !digitalRestDone;
              onUpdateEvening({ eveningDigitalRestDone: nextVal });
              if (nextVal) {
                playBambooTapSound();
                onShowWarmToast(pickRandomFrom(EVENING_DIGITAL_REST_TOASTS));
              } else {
                playBambooTapSound();
              }
            }}
            className={`min-h-[72px] p-3.5 rounded-xl border text-left flex items-start gap-3 transition-colors ${
              digitalRestDone
                ? 'border-[#4B754A]/60 dark:border-[#85AD84]/60 bg-[#4B754A]/10 dark:bg-[#85AD84]/12'
                : 'border-stone-200/80 dark:border-stone-800 bg-white/85 dark:bg-[#121412]/80 hover:border-[#4B754A]/40'
            }`}
          >
            <span
              className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                digitalRestDone
                  ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                  : 'border border-stone-300 dark:border-stone-700 bg-[#F7F4EE] dark:bg-[#1B1F1C]'
              }`}
            >
              {digitalRestDone ? <Check className="w-4 h-4" /> : <Smartphone className="w-3.5 h-3.5 text-stone-500" />}
            </span>
            <span className="min-w-0">
              <span className="block text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Телефон в сторону · без чатов
              </span>
              <span className="mt-0.5 block text-[11px] text-stone-600 dark:text-stone-400 leading-snug">
                Все рабочие вопросы подождут до утра. Глаза и мозг отдыхают в тишине.
              </span>
            </span>
          </button>

          {/* Пункт 4: 2 минуты мягкого дыхания */}
          <button
            type="button"
            onClick={() => {
              playBambooTapSound();
              onOpenBreathing();
            }}
            className="min-h-[72px] p-3.5 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white/85 dark:bg-[#121412]/80 hover:border-[#4B754A]/50 text-left flex items-start gap-3 transition-colors group"
          >
            <span className="mt-0.5 w-6 h-6 rounded-lg bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Wind className="w-3.5 h-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                2 минуты дыхания перед сном
              </span>
              <span className="mt-0.5 block text-[11px] text-stone-600 dark:text-stone-400 leading-snug">
                Мягкая волна 4–4–6: расслабляет плечи и шею, снижает ночной кортизол.
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Финальная тёплая карточка завершения дня */}
      {isDayWoundDown && (
        <div className="rounded-2xl border border-[#9A7B4F]/30 dark:border-[#D4B98C]/35 bg-gradient-to-r from-[#9A7B4F]/10 via-[#4B754A]/10 to-[#9A7B4F]/10 dark:from-[#D4B98C]/15 dark:via-[#85AD84]/15 dark:to-[#D4B98C]/15 p-4 sm:p-5 text-center transition-all animate-fadeIn">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-serif font-medium text-[#9A7B4F] dark:text-[#D4B98C] bg-white/80 dark:bg-black/40 border border-[#9A7B4F]/25 dark:border-[#D4B98C]/30 mb-2">
            裕 · 湯 · Покой и тепло
          </div>
          <p className="font-display text-lg sm:text-xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
            День бережно закрыт. Ты сегодня умница, Юля!
          </p>
          <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
            Все рабочие задачи закрыты до утра. Опусти плечи, укутайся в тепло и сладко спи. Завтра будет новый добрый день!
          </p>
        </div>
      )}
    </div>
  );
};
