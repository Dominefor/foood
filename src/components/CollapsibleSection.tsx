import React from 'react';
import { ChevronDown } from 'lucide-react';
import { playBambooTapSound } from '../utils/sounds';

interface CollapsibleSectionProps {
  title: string;
  summary?: string;
  isOpen: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
  highlight?: 'warm' | 'sage' | 'default';
  children: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  summary,
  isOpen,
  onToggle,
  icon,
  highlight = 'default',
  children,
}) => {
  const containerClasses =
    highlight === 'warm'
      ? 'border-[#D4B98C]/50 bg-gradient-to-br from-[#FBF8F2] to-[#F4ECE0] dark:from-[#1B1F1C] dark:to-[#22231C]'
      : highlight === 'sage'
        ? 'border-[#4B754A]/35 dark:border-[#85AD84]/35 bg-[#4B754A]/[0.04] dark:bg-[#85AD84]/[0.06]'
        : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C]';

  return (
    <section className={`rounded-2xl border transition-colors ${containerClasses}`}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          playBambooTapSound();
          onToggle();
        }}
        className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left rounded-2xl hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          {icon && <span className="shrink-0">{icon}</span>}
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-snug">
              {title}
            </h2>
            {summary && (
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400 truncate">
                {summary}
              </p>
            )}
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-5 pb-5 pt-2 border-t border-stone-200/70 dark:border-stone-800/70">
          {children}
        </div>
      )}
    </section>
  );
};
