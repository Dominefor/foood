import React, { useState } from 'react';
import { Share2 } from 'lucide-react';
import { TIP_CATEGORIES, WELLNESS_TIPS } from '../data/tips';
import type { TipCategory } from '../types';
import { playBambooTapSound } from '../utils/sounds';

interface TipsViewProps {
  onExportToNotes: (title: string, content: string, filename: string) => void;
}

export const TipsView: React.FC<TipsViewProps> = ({ onExportToNotes }) => {
  const [category, setCategory] = useState<TipCategory | 'all'>('all');

  const tips = WELLNESS_TIPS.filter((t) => category === 'all' || t.category === category);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
          Без жёсткости и мифов · бережные подсказки про еду, контейнеры и заботу о себе
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
          Советы и шпаргалки
        </h1>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {TIP_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              playBambooTapSound();
              setCategory(c.id);
            }}
            className={`min-h-[42px] px-4 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              category === c.id
                ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                : 'bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {tips.map((tip, index) => (
          <article
            key={tip.id}
            className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-[#D4B98C]">
                <span>
                  {String(index + 1).padStart(2, '0')}.{' '}
                  {TIP_CATEGORIES.find((c) => c.id === tip.category)?.label || 'Заметка'}
                </span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-snug">
                {tip.title}
              </h2>
              <p className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-200 leading-relaxed">
                {tip.summary}
              </p>

              <div className="mt-3 space-y-2.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {tip.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200/80 dark:border-stone-800 space-y-3">
              <p className="text-xs text-[#4B754A] dark:text-[#85AD84] leading-relaxed">
                <strong>На практике:</strong> {tip.practicalRule}
              </p>
              {tip.seasonalNote && (
                <p className="text-xs text-[#9A7B4F] dark:text-[#D4B98C] leading-relaxed">
                  <strong>Для Екатеринбурга:</strong> {tip.seasonalNote}
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  onExportToNotes(
                    tip.title,
                    [
                      tip.title,
                      '',
                      tip.summary,
                      '',
                      ...tip.paragraphs,
                      '',
                      `На практике: ${tip.practicalRule}`,
                    ].join('\n'),
                    `${tip.id}.txt`
                  )
                }
                className="min-h-[42px] px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <Share2 className="w-3.5 h-3.5 text-[#4B754A] dark:text-[#85AD84]" />
                <span>Сохранить в Заметки</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
