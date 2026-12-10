import React, { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, Scale, Sparkles, X } from 'lucide-react';
import {
  FEEL_GOOD_WINS,
  WEIGHT_LOG_TOASTS,
  WIN_TOASTS,
  pickRandomFrom,
} from '../data/warmMessages';
import type { DailyLog, UserProfile } from '../types';
import { playBambooTapSound } from '../utils/sounds';
import { addDaysToKey } from '../utils/storage';

interface WeightAndWinsPanelProps {
  selectedDate: string;
  log: DailyLog;
  logs: Record<string, DailyLog>;
  profile: UserProfile;
  onSetWeight: (weightKg: number | undefined) => void;
  onToggleWin: (winId: string) => void;
  onShowWarmToast: (msg: string) => void;
}

export const WeightAndWinsPanel: React.FC<WeightAndWinsPanelProps> = ({
  selectedDate,
  log,
  logs,
  profile,
  onSetWeight,
  onToggleWin,
  onShowWarmToast,
}) => {
  const latestLoggedWeight = useMemo(() => {
    const sorted = Object.values(logs)
      .filter((item) => typeof item.weightKg === 'number' && item.date <= selectedDate)
      .sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0]?.weightKg;
  }, [logs, selectedDate]);

  const initialDraft = log.weightKg ?? latestLoggedWeight ?? profile.currentWeightKg;
  const [draftWeight, setDraftWeight] = useState<number>(initialDraft);
  const [weightInput, setWeightInput] = useState<string>(String(initialDraft));

  useEffect(() => {
    const nextVal = log.weightKg ?? latestLoggedWeight ?? profile.currentWeightKg;
    setDraftWeight(nextVal);
    setWeightInput(String(nextVal));
  }, [selectedDate, log.weightKg, latestLoggedWeight, profile.currentWeightKg]);

  const window14 = useMemo(() => {
    const pts: { dateKey: string; dayNum: string; weight: number | null }[] = [];
    for (let offset = -13; offset <= 0; offset++) {
      const dateKey = addDaysToKey(selectedDate, offset);
      const dayNum = dateKey.slice(-2).replace(/^0/, '');
      const w = logs[dateKey]?.weightKg;
      pts.push({
        dateKey,
        dayNum,
        weight: typeof w === 'number' && w > 0 ? w : null,
      });
    }
    return pts;
  }, [logs, selectedDate]);

  const trendStats = useMemo(() => {
    const recent7 = window14
      .slice(7)
      .map((p) => p.weight)
      .filter((w): w is number => w !== null);
    const prev7 = window14
      .slice(0, 7)
      .map((p) => p.weight)
      .filter((w): w is number => w !== null);

    const avgRecent =
      recent7.length > 0
        ? Math.round((recent7.reduce((s, w) => s + w, 0) / recent7.length) * 10) / 10
        : null;
    const avgPrev =
      prev7.length > 0
        ? Math.round((prev7.reduce((s, w) => s + w, 0) / prev7.length) * 10) / 10
        : null;
    const diff =
      avgRecent !== null && avgPrev !== null
        ? Math.round((avgRecent - avgPrev) * 10) / 10
        : null;

    const loggedPoints = window14
      .map((p, idx) => ({ ...p, idx }))
      .filter((p): p is { dateKey: string; dayNum: string; weight: number; idx: number } => p.weight !== null);

    return { avgRecent, avgPrev, diff, loggedPoints };
  }, [window14]);

  const selectedWins = log.feelGoodWins || [];

  const handleAdjust = (delta: number) => {
    playBambooTapSound();
    const next = Math.max(30, Math.min(200, Math.round((draftWeight + delta) * 10) / 10));
    setDraftWeight(next);
    setWeightInput(String(next));
  };

  const handleSaveWeight = () => {
    const parsed = Number(weightInput.replace(',', '.').trim());
    const base = Number.isFinite(parsed) && parsed >= 30 && parsed <= 200 ? parsed : draftWeight;
    const clean = Math.max(30, Math.min(200, Math.round(base * 10) / 10));
    setDraftWeight(clean);
    setWeightInput(String(clean));
    playBambooTapSound();
    onSetWeight(clean);
    onShowWarmToast(pickRandomFrom(WEIGHT_LOG_TOASTS));
  };

  const handleClearWeight = () => {
    playBambooTapSound();
    onSetWeight(undefined);
  };

  // Параметры мини-графика плавного тренда
  const chartW = 320;
  const chartH = 88;
  const padX = 12;
  const padY = 14;
  const points = trendStats.loggedPoints;

  let minW = profile.targetWeightKg;
  let maxW = profile.targetWeightKg;
  if (points.length > 0) {
    const weights = points.map((p) => p.weight);
    minW = Math.min(...weights) - 0.6;
    maxW = Math.max(...weights) + 0.6;
  }
  if (maxW - minW < 1.5) {
    const mid = (maxW + minW) / 2;
    minW = mid - 0.8;
    maxW = mid + 0.8;
  }

  const getCoord = (idx: number, weight: number) => {
    const x = padX + (idx / 13) * (chartW - padX * 2);
    const y = padY + (1 - (weight - minW) / (maxW - minW)) * (chartH - padY * 2);
    return { x, y };
  };

  const polylinePoints = points
    .map((p) => {
      const { x, y } = getCoord(p.idx, p.weight);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
      {/* Мягкий трекер веса без давления */}
      <div className="lg:col-span-6 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">
              <Scale className="w-3.5 h-3.5" />
              <span>Плавный тренд веса · без спешки</span>
            </div>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Отмечается по желанию. Ориентир комфорта — около{' '}
              <span className="font-mono-num font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                {profile.targetWeightKg} кг
              </span>
              .
            </p>
          </div>
          {typeof log.weightKg === 'number' && (
            <button
              type="button"
              onClick={handleClearWeight}
              aria-label="Убрать запись веса за день"
              className="min-h-[34px] px-2.5 rounded-lg text-[11px] text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              <span>Убрать</span>
            </button>
          )}
        </div>

        {/* Кнопки ввода веса */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1F1C] p-0.5">
            <button
              type="button"
              onClick={() => handleAdjust(-0.1)}
              aria-label="Уменьшить на 0.1 кг"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              value={weightInput}
              onChange={(e) => {
                const raw = e.target.value;
                setWeightInput(raw);
                const parsed = Number(raw.replace(',', '.').trim());
                if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= 30 && parsed <= 200) {
                  setDraftWeight(Math.round(parsed * 10) / 10);
                }
              }}
              onBlur={() => {
                const parsed = Number(weightInput.replace(',', '.').trim());
                if (!Number.isFinite(parsed) || parsed < 30 || parsed > 200) {
                  setWeightInput(String(draftWeight));
                } else {
                  const clean = Math.round(parsed * 10) / 10;
                  setDraftWeight(clean);
                  setWeightInput(String(clean));
                }
              }}
              aria-label="Вес в килограммах"
              className="w-20 bg-transparent text-center font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6] focus:outline-none"
            />
            <span className="pr-1.5 text-xs text-stone-400">кг</span>
            <button
              type="button"
              onClick={() => handleAdjust(0.1)}
              aria-label="Увеличить на 0.1 кг"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveWeight}
            className="min-h-[44px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            {typeof log.weightKg === 'number' ? 'Обновить вес' : 'Записать вес'}
          </button>
        </div>

        {/* Сводка 7-дневного среднего */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200/80 dark:border-stone-800 px-3 py-2.5">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">
              Среднее за 7 дней
            </div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              {trendStats.avgRecent !== null ? `${trendStats.avgRecent.toFixed(1)} кг` : 'пока нет'}
            </div>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200/80 dark:border-stone-800 px-3 py-2.5">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">
              К прошлой неделе
            </div>
            <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-semibold text-[#4B754A] dark:text-[#D4B98C]">
              {trendStats.diff === null
                ? 'собираем тренд'
                : trendStats.diff === 0
                  ? 'ровно и спокойно'
                  : trendStats.diff < 0
                    ? `${trendStats.diff.toFixed(1)} кг плавно вниз`
                    : `+${trendStats.diff.toFixed(1)} кг (вода / сон)`}
            </div>
          </div>
        </div>

        {/* Мини-график 14 дней */}
        {points.length >= 2 ? (
          <div className="rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200/80 dark:border-stone-800 p-3">
            <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400 mb-1">
              <span>Линия последних 14 дней</span>
              <span className="font-mono-num">
                {points[0].weight.toFixed(1)} → {points[points.length - 1].weight.toFixed(1)} кг
              </span>
            </div>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-20 overflow-visible"
              role="img"
              aria-label="Плавный график веса за 14 дней"
            >
              <polyline
                fill="none"
                stroke="#4B754A"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="dark:stroke-[#85AD84]"
                points={polylinePoints}
              />
              {points.map((p) => {
                const { x, y } = getCoord(p.idx, p.weight);
                const isSelected = p.dateKey === selectedDate;
                return (
                  <g key={p.dateKey}>
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? 4.5 : 3}
                      className={
                        isSelected
                          ? 'fill-[#9A7B4F] dark:fill-[#D4B98C]'
                          : 'fill-[#4B754A] dark:fill-[#85AD84]'
                      }
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
            Когда отметишь вес 2–3 раза в разные дни, здесь появится плавная линия тренда без резких скачков.
          </p>
        )}

        <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
          Колебания ±0,8–1 кг за сутки — это обычная вода, сон, цикл или солёный ужин. Никаких красных цифр и критики здесь не будет.
        </p>
      </div>

      {/* Невесовые победы дня */}
      <div className="lg:col-span-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9A7B4F] dark:text-[#D4B98C]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Победы дня · важнее любых весов</span>
            </div>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              Отмечай любые тёплые шаги заботы о себе сегодня
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] shrink-0">
            {selectedWins.length} / {FEEL_GOOD_WINS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {FEEL_GOOD_WINS.map((win) => {
            const active = selectedWins.includes(win.id);
            return (
              <button
                key={win.id}
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  onToggleWin(win.id);
                  if (!active) {
                    onShowWarmToast(pickRandomFrom(WIN_TOASTS));
                  }
                }}
                className={`min-h-[56px] p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors ${
                  active
                    ? 'border-[#4B754A]/60 dark:border-[#85AD84]/60 bg-[#4B754A]/10 dark:bg-[#85AD84]/15'
                    : 'border-stone-200/80 dark:border-stone-800 bg-[#F7F4EE] dark:bg-[#121412] hover:border-[#4B754A]/40'
                }`}
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                    active
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1F1C]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    {win.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                    {win.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
