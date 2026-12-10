import React, { useMemo, useState } from 'react';
import { BarChart3, Sparkles } from 'lucide-react';
import type { DailyLog, UserProfile } from '../types';
import { addDaysToKey } from '../utils/storage';
import { playBambooTapSound } from '../utils/sounds';

interface WeeklyChartsPanelProps {
  logs: Record<string, DailyLog>;
  profile: UserProfile;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  embedded?: boolean;
}

type ChartMetric = 'calories' | 'water' | 'fiber' | 'satFat';

const METRIC_META: Record<
  ChartMetric,
  {
    label: string;
    unit: string;
    targetLabel: string;
    color: string;
    darkColor: string;
    hint: string;
  }
> = {
  calories: {
    label: 'Калории',
    unit: 'ккал',
    targetLabel: 'Коридор',
    color: '#4B754A',
    darkColor: '#85AD84',
    hint: 'Главное — спокойный средний уровень за неделю, а не один отдельный день.',
  },
  water: {
    label: 'Вода',
    unit: 'мл',
    targetLabel: 'Цель',
    color: '#5B8A8B',
    darkColor: '#7DB2B3',
    hint: 'Регулярные 1,5–2 л воды помогают текучести жёлчи и убирают лишние отёки.',
  },
  fiber: {
    label: 'Клетчатка',
    unit: 'г',
    targetLabel: 'Цель ≥',
    color: '#9A7B4F',
    darkColor: '#D4B98C',
    hint: '25–30 г клетчатки в день мягко связывают и выводят лишний холестерин.',
  },
  satFat: {
    label: 'Насыщ. жиры',
    unit: 'г',
    targetLabel: 'Лимит ≤',
    color: '#C97B63',
    darkColor: '#D98B74',
    hint: 'Стараемся держать до лимита — так печень спокойнее регулирует ЛПНП.',
  },
};

function pluralRu(n: number, one: string, few: string, many: string): string {
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export const WeeklyChartsPanel: React.FC<WeeklyChartsPanelProps> = ({
  logs,
  profile,
  selectedDate,
  onSelectDate,
  embedded = false,
}) => {
  const [metric, setMetric] = useState<ChartMetric>('calories');
  const [focusedIdx, setFocusedIdx] = useState<number>(6);

  const days = useMemo(() => {
    const weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const result: {
      dateKey: string;
      shortDay: string;
      dayNum: string;
      calories: number;
      water: number;
      fiber: number;
      satFat: number;
      winsCount: number;
      workoutsCount: number;
      entriesCount: number;
      hasEntries: boolean;
    }[] = [];

    for (let offset = -6; offset <= 0; offset++) {
      const dateKey = addDaysToKey(selectedDate, offset);
      const [y, m, d] = dateKey.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const log = logs[dateKey];
      const entries = log?.entries || [];
      const sums = entries.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          fiber: acc.fiber + e.fiber,
          satFat: acc.satFat + e.saturatedFat,
        }),
        { calories: 0, fiber: 0, satFat: 0 }
      );
      result.push({
        dateKey,
        shortDay: weekdays[dt.getDay()],
        dayNum: String(d),
        calories: Math.round(sums.calories),
        water: Math.round(log?.waterMl || 0),
        fiber: Math.round(sums.fiber * 10) / 10,
        satFat: Math.round(sums.satFat * 10) / 10,
        winsCount: log?.feelGoodWins?.length || 0,
        workoutsCount: log?.completedWorkouts?.length || 0,
        entriesCount: entries.length,
        hasEntries: entries.length > 0 || (log?.waterMl || 0) > 0,
      });
    }
    return result;
  }, [logs, selectedDate]);

  const weeklySummary = useMemo(() => {
    const waterDays = days.filter((d) => d.water >= profile.waterTargetMl * 0.75).length;
    const fiberOrFoodDays = days.filter((d) => d.fiber >= 18 || d.calories >= 900).length;
    const totalWins = days.reduce((s, d) => s + d.winsCount, 0);
    const totalWorkouts = days.reduce((s, d) => s + d.workoutsCount, 0);

    const highlights: string[] = [];
    if (waterDays > 0) {
      highlights.push(
        `хороший водный баланс ${waterDays} ${pluralRu(waterDays, 'день', 'дня', 'дней')}`
      );
    }
    if (fiberOrFoodDays > 0) {
      highlights.push(
        `осознанная тарелка с клетчаткой ${fiberOrFoodDays} ${pluralRu(fiberOrFoodDays, 'день', 'дня', 'дней')}`
      );
    }
    if (totalWins > 0) {
      highlights.push(
        `${totalWins} ${pluralRu(totalWins, 'победа заботы о себе', 'победы заботы о себе', 'побед заботы о себе')}`
      );
    }
    if (totalWorkouts > 0) {
      highlights.push(
        `${totalWorkouts} ${pluralRu(totalWorkouts, 'мягкая разминка', 'мягкие разминки', 'мягких разминок')}`
      );
    }

    const message =
      highlights.length === 0
        ? 'Эта неделя только начинается — даже стакан воды, тёплый обед или галочка благодарности уже станут мягким шагом к лёгкости.'
        : `Ты большая молодец: за эти 7 дней у тебя ${highlights.join(', ')}. Именно из такого бережного ритма без срывов и строится устойчивый результат.`;

    return { waterDays, fiberOrFoodDays, totalWins, totalWorkouts, message };
  }, [days, profile.waterTargetMl]);

  const target = useMemo(() => {
    if (metric === 'calories') return profile.dailyCalories;
    if (metric === 'water') return profile.waterTargetMl;
    if (metric === 'fiber') return profile.fiberTargetG;
    return profile.satFatLimitG;
  }, [metric, profile]);

  const values = days.map((d) => d[metric]);
  const maxVal = Math.max(target * 1.15, ...values, 1);

  const loggedDays = days.filter((d) => d[metric] > 0);
  const avgVal =
    loggedDays.length > 0
      ? Math.round(
          (loggedDays.reduce((s, d) => s + d[metric], 0) / loggedDays.length) * 10
        ) / 10
      : 0;

  const focusedDay = days[focusedIdx] || days[days.length - 1];
  const meta = METRIC_META[metric];

  // SVG dimensions
  const width = 460;
  const height = 156;
  const padTop = 18;
  const padBottom = 32;
  const chartHeight = height - padTop - padBottom;
  const colWidth = width / 7;
  const barWidth = 34;

  const targetY = padTop + chartHeight - (target / maxVal) * chartHeight;

  const Wrapper = embedded ? 'div' : 'section';
  const wrapperClass = embedded
    ? 'space-y-4 pt-2'
    : 'rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-6 space-y-4';

  return (
    <Wrapper className={wrapperClass}>
      {/* Тёплые итоги недели */}
      <div className="rounded-xl bg-[#FBF8F2] dark:bg-[#121412] border border-[#D4B98C]/40 dark:border-stone-800 p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#9A7B4F] dark:text-[#D4B98C] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Тёплые итоги недели
            </h3>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              {weeklySummary.message}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="rounded-lg bg-white dark:bg-[#1B1F1C] border border-stone-200/70 dark:border-stone-800 px-3 py-2">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">Дней с водой</div>
            <div className="font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              {weeklySummary.waterDays} / 7
            </div>
          </div>
          <div className="rounded-lg bg-white dark:bg-[#1B1F1C] border border-stone-200/70 dark:border-stone-800 px-3 py-2">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">Сытых дней</div>
            <div className="font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              {weeklySummary.fiberOrFoodDays} / 7
            </div>
          </div>
          <div className="rounded-lg bg-white dark:bg-[#1B1F1C] border border-stone-200/70 dark:border-stone-800 px-3 py-2">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">Побед дня</div>
            <div className="font-mono-num text-sm font-semibold text-[#4B754A] dark:text-[#85AD84]">
              {weeklySummary.totalWins}
            </div>
          </div>
          <div className="rounded-lg bg-white dark:bg-[#1B1F1C] border border-stone-200/70 dark:border-stone-800 px-3 py-2">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">Разминок</div>
            <div className="font-mono-num text-sm font-semibold text-[#9A7B4F] dark:text-[#D4B98C]">
              {weeklySummary.totalWorkouts}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#D4B98C]">
            <BarChart3 className="w-4 h-4" />
            <span>Твоя неделя в балансе · 7 дней по {focusedDay.dateKey}</span>
          </div>
          {!embedded && (
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Динамика без давления
            </h2>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(METRIC_META) as ChartMetric[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                playBambooTapSound();
                setMetric(m);
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-medium transition-colors ${
                metric === m
                  ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                  : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
              }`}
            >
              {METRIC_META[m].label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto select-none overflow-visible"
            role="img"
            aria-label={`Недельный график: ${meta.label}`}
          >
            {/* Линия ориентира */}
            <line
              x1={8}
              y1={targetY}
              x2={width - 8}
              y2={targetY}
              stroke="currentColor"
              strokeDasharray="4 4"
              className="text-stone-300 dark:text-stone-700"
              strokeWidth={1.2}
            />
            <text
              x={width - 8}
              y={Math.max(11, targetY - 5)}
              textAnchor="end"
              className="fill-stone-400 dark:fill-stone-500 text-[10px] font-mono-num"
            >
              {meta.targetLabel} {target} {meta.unit}
            </text>

            {/* Столбики по дням */}
            {days.map((d, idx) => {
              const val = d[metric];
              const barH = Math.max(val > 0 ? 6 : 3, (val / maxVal) * chartHeight);
              const x = idx * colWidth + (colWidth - barWidth) / 2;
              const y = padTop + chartHeight - barH;
              const isFocused = idx === focusedIdx;
              const isSelectedDate = d.dateKey === selectedDate;
              const warnSatFat = metric === 'satFat' && val > target;

              return (
                <g
                  key={d.dateKey}
                  className="cursor-pointer"
                  onClick={() => {
                    playBambooTapSound();
                    setFocusedIdx(idx);
                    onSelectDate(d.dateKey);
                  }}
                >
                  {/* Невидимая зона клика */}
                  <rect
                    x={idx * colWidth}
                    y={0}
                    width={colWidth}
                    height={height}
                    fill="transparent"
                  />

                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barH}
                    rx={8}
                    fill={
                      val === 0
                        ? 'currentColor'
                        : warnSatFat
                          ? '#C97B63'
                          : meta.color
                    }
                    className={
                      val === 0
                        ? 'text-stone-200 dark:text-stone-800'
                        : 'transition-opacity'
                    }
                    opacity={isFocused || val === 0 ? 1 : 0.72}
                  />

                  {isFocused && val > 0 && (
                    <text
                      x={x + barWidth / 2}
                      y={Math.max(11, y - 5)}
                      textAnchor="middle"
                      className="fill-[#1E211E] dark:fill-[#EFECE6] text-[10px] font-mono-num font-semibold"
                    >
                      {val}
                    </text>
                  )}

                  <text
                    x={x + barWidth / 2}
                    y={height - 14}
                    textAnchor="middle"
                    className={`text-[10px] ${
                      isSelectedDate
                        ? 'fill-[#4B754A] dark:fill-[#85AD84] font-semibold'
                        : 'fill-stone-500 dark:fill-stone-400'
                    }`}
                  >
                    {d.shortDay}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={height - 2}
                    textAnchor="middle"
                    className="fill-stone-400 dark:fill-stone-500 text-[9px] font-mono-num"
                  >
                    {d.dayNum}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-[#D4B98C]">
            <span>
              День: {focusedDay.shortDay}, {focusedDay.dayNum}
            </span>
            <span className="font-mono-num font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              {focusedDay[metric]} {meta.unit}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span>Среднее за заполненные дни</span>
            <span className="font-mono-num font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              {avgVal > 0 ? `${avgVal} ${meta.unit}` : 'пока нет данных'}
            </span>
          </div>
          <p className="pt-2 border-t border-stone-200/70 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {meta.hint}
          </p>
        </div>
      </div>
    </Wrapper>
  );
};
