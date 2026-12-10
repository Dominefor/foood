import React from 'react';
import { X } from 'lucide-react';
import { NUTRIENT_GUIDES } from '../data/nutrients';
import type { NutrientId } from '../types';

interface NutrientSheetProps {
  nutrientId: NutrientId | null;
  currentValue?: number;
  targetValue?: number;
  onClose: () => void;
}

export const NutrientSheet: React.FC<NutrientSheetProps> = ({
  nutrientId,
  currentValue,
  targetValue,
  onClose,
}) => {
  if (!nutrientId) return null;

  const guide = NUTRIENT_GUIDES[nutrientId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Памятка по нутриенту · ориентир: {guide.dailyTargetText}
            </p>
            <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              {guide.name}
            </h3>
            {typeof currentValue === 'number' && typeof targetValue === 'number' && (
              <p className="mt-1.5 text-sm font-mono-num text-[#4B754A] dark:text-[#85AD84]">
                Сегодня: {Math.round(currentValue * 10) / 10} / {targetValue} {guide.unit}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть разбор нутриента"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-[#1E211E] dark:text-[#EFECE6]">
          <section>
            <h4 className="text-xs font-semibold text-stone-500 dark:text-[#D4B98C] mb-1">
              Как работает и зачем нужен
            </h4>
            <p className="text-stone-700 dark:text-stone-300">{guide.whatItDoes}</p>
          </section>

          <section className="pt-4 border-t border-stone-200/80 dark:border-stone-800/80">
            <h4 className="text-xs font-semibold text-stone-500 dark:text-[#D4B98C] mb-1">
              Дозировка в граммах и простых ложках
            </h4>
            <p className="text-stone-700 dark:text-stone-300">{guide.doseGramsAndSpoons}</p>
          </section>

          <section className="pt-4 border-t border-stone-200/80 dark:border-stone-800/80">
            <h4 className="text-xs font-semibold text-stone-500 dark:text-[#D4B98C] mb-1">
              С чем лучше сочетать
            </h4>
            <p className="text-stone-700 dark:text-stone-300">{guide.combineWith}</p>
          </section>

          <section className="pt-4 border-t border-stone-200/80 dark:border-stone-800/80">
            <h4 className="text-xs font-semibold text-[#A64B35] dark:text-[#D98B74] mb-1">
              Возможные риски и влияние на холестерин
            </h4>
            <p className="text-stone-700 dark:text-stone-300">{guide.risks}</p>
          </section>

          <section className="pt-4 border-t border-stone-200/80 dark:border-stone-800/80">
            <h4 className="text-xs font-semibold text-[#A64B35] dark:text-[#D98B74] mb-1">
              Почему нельзя перебирать или лучше избегать
            </h4>
            <p className="text-stone-700 dark:text-stone-300">{guide.whyLimitOrAvoid}</p>
          </section>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[44px] rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          Понятно, закрыть
        </button>
      </div>
    </div>
  );
};
