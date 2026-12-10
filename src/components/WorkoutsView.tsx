import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  SkipForward,
  X,
} from 'lucide-react';
import { WORKOUT_PLANS } from '../data/workouts';
import type { DailyLog, WorkoutCategory, WorkoutPlan } from '../types';
import { formatWorkoutForAppleNotes } from '../utils/notesExport';
import { assetUrl } from '../utils/assets';
import { playBambooTapSound, playZenBellSound } from '../utils/sounds';

interface WorkoutsViewProps {
  log: DailyLog;
  onCompleteWorkout: (workoutId: string) => void;
  onToggleExercise: (exerciseId: string) => void;
  onExportToNotes: (title: string, content: string, filename: string) => void;
}

const WORKOUT_CATS: { id: WorkoutCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Все комплексы' },
  { id: 'antistress', label: 'Антистресс' },
  { id: 'warmup', label: 'Разминка' },
  { id: 'strength', label: 'Тонус дома' },
  { id: 'lymph', label: 'Лимфодренаж' },
  { id: 'evening', label: 'Вечер и сон' },
];

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  log,
  onCompleteWorkout,
  onToggleExercise,
  onExportToNotes,
}) => {
  const [cat, setCat] = useState<WorkoutCategory | 'all'>('all');
  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'work' | 'rest'>('work');
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [isRunning, setIsRunning] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [brokenCardImgs, setBrokenCardImgs] = useState<Record<string, boolean>>({});

  const visiblePlans = WORKOUT_PLANS.filter((w) => cat === 'all' || w.category === cat);

  const openPlan = (plan: WorkoutPlan) => {
    playBambooTapSound();
    setActivePlan(plan);
    setStepIdx(0);
    setPhase('work');
    setSecondsLeft(plan.exercises[0]?.durationSec || 45);
    setIsRunning(false);
  };

  useEffect(() => {
    if (!isRunning || !activePlan) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        const currentEx = activePlan.exercises[stepIdx];
        if (phase === 'work' && currentEx && currentEx.restSec > 0) {
          playBambooTapSound();
          setPhase('rest');
          return currentEx.restSec;
        }

        // Advance to next exercise
        if (stepIdx + 1 < activePlan.exercises.length) {
          playBambooTapSound();
          const nextIdx = stepIdx + 1;
          setStepIdx(nextIdx);
          setPhase('work');
          return activePlan.exercises[nextIdx].durationSec;
        }

        // Finished whole plan
        playZenBellSound();
        setIsRunning(false);
        onCompleteWorkout(activePlan.id);
        return 0;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, activePlan, stepIdx, phase, onCompleteWorkout]);

  const currentExercise = activePlan?.exercises[stepIdx];

  const handleNextStep = () => {
    if (!activePlan) return;
    if (stepIdx + 1 < activePlan.exercises.length) {
      playBambooTapSound();
      const next = stepIdx + 1;
      setStepIdx(next);
      setPhase('work');
      setSecondsLeft(activePlan.exercises[next].durationSec);
    } else {
      playZenBellSound();
      setIsRunning(false);
      onCompleteWorkout(activePlan.id);
    }
  };

  const handleResetStep = () => {
    if (!currentExercise) return;
    playBambooTapSound();
    setIsRunning(false);
    setPhase('work');
    setSecondsLeft(currentExercise.durationSec);
  };

  return (
    <div className="space-y-6">
      {/* Баннер раздела */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
                Дома и в кабинете · бережно для суставов, спины и нервной системы
              </p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Разминка, движение и антистресс
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
                В 42 года регулярное мягкое движение и короткие антистресс-паузы работают для обмена веществ, сна и холестерина лучше изнуряющих тренировок.
              </p>
            </div>

            <div className="mt-5 text-xs text-stone-600 dark:text-stone-400">
              Рекомендуемый ритм: <strong>Антистресс (5 мин)</strong> в загруженные дни ·{' '}
              <strong>Утренняя разминка</strong> почти каждый день ·{' '}
              <strong>Тонус без прыжков</strong> 2–3 раза в неделю.
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[170px] bg-stone-900">
            {!heroImgError ? (
              <img
                src={assetUrl('/src/assets/images/workout_morning_stretch_1796900682547.jpg')}
                alt="Спокойная домашняя комната для утренней разминки с ковриком и чашкой чая"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B1F1C] to-[#262B24] p-6">
                <span className="font-display text-2xl text-[#D4B98C]">Син-тай · единство движения</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Фильтры */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {WORKOUT_CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              playBambooTapSound();
              setCat(c.id);
            }}
            className={`min-h-[42px] px-4 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              cat === c.id
                ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                : 'bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Сетка тренировок */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visiblePlans.map((plan) => {
          const isDoneToday = log.completedWorkouts.includes(plan.id);
          const showImg = Boolean(plan.image) && !brokenCardImgs[plan.id];
          return (
            <article
              key={plan.id}
              className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] overflow-hidden flex flex-col justify-between"
            >
              <div>
                {showImg && plan.image && (
                  <div className="h-40 w-full bg-stone-900 overflow-hidden">
                    <img
                      src={assetUrl(plan.image)}
                      alt={plan.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenCardImgs((prev) => ({ ...prev, [plan.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-6 pb-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-[#D4B98C]">
                    <span>
                      {plan.durationMin} мин · {plan.levelLabel} · {plan.exercises.length} упр.
                    </span>
                    {isDoneToday && (
                      <span className="inline-flex items-center gap-1 text-[#4B754A] dark:text-[#85AD84] font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Выполнено сегодня
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    {plan.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                    {plan.subtitle}
                  </p>
                  <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
                    Фокус: {plan.focus}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-4 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center gap-2.5 mt-2">
                <button
                  type="button"
                  onClick={() => openPlan(plan)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
                >
                  <Play className="w-4 h-4" />
                  <span>Открыть с таймером</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playZenBellSound();
                    onCompleteWorkout(plan.id);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  {isDoneToday ? 'Засчитано ✓' : 'Отметить'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Интерактивный плеер тренировки */}
      {activePlan && currentExercise && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => {
            setIsRunning(false);
            setActivePlan(null);
          }}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
                  Упражнение {stepIdx + 1} из {activePlan.exercises.length} · {activePlan.durationMin} мин
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {activePlan.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setActivePlan(null);
                }}
                aria-label="Закрыть тренировку"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Блок таймера */}
            <div className="mt-5 rounded-2xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span
                    className={`text-xs font-semibold ${
                      phase === 'work'
                        ? 'text-[#4B754A] dark:text-[#85AD84]'
                        : 'text-[#9A7B4F] dark:text-[#D4B98C]'
                    }`}
                  >
                    {phase === 'work' ? 'Выполнение' : 'Спокойный отдых и глоток воды'}
                  </span>
                  <h4 className="mt-1 text-lg font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    {currentExercise.name}
                  </h4>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    Ориентир: {currentExercise.repsOrCue}
                  </p>
                </div>

                <div className="font-mono-num text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                  {String(secondsLeft % 60).padStart(2, '0')}
                </div>
              </div>

              <p className="mt-4 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                {currentExercise.technique}
              </p>
              <p className="mt-2 text-xs text-[#4B754A] dark:text-[#85AD84]">
                Бережно: {currentExercise.gentleModification}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isRunning ? 'Пауза' : 'Старт'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetStep}
                  aria-label="Сбросить таймер упражнения"
                  className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="min-h-[46px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5"
                >
                  <span>{stepIdx + 1 < activePlan.exercises.length ? 'Дальше' : 'Завершить'}</span>
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Чеклист всех упражнений */}
            <div className="mt-5">
              <h4 className="text-xs font-semibold text-stone-500 dark:text-stone-400 mb-2">
                Все упражнения комплекса
              </h4>
              <div className="divide-y divide-stone-200/80 dark:divide-stone-800 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800">
                {activePlan.exercises.map((ex, i) => {
                  const checked = log.completedExercises.includes(ex.id);
                  const active = i === stepIdx;
                  return (
                    <div
                      key={ex.id}
                      className={`px-4 py-3 flex items-center justify-between gap-3 ${
                        active ? 'bg-[#4B754A]/10 dark:bg-[#85AD84]/10' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setStepIdx(i);
                          setPhase('work');
                          setSecondsLeft(ex.durationSec);
                          setIsRunning(false);
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-sm font-medium text-[#1E211E] dark:text-[#EFECE6] truncate">
                          {i + 1}. {ex.name}
                        </div>
                        <div className="text-xs font-mono-num text-stone-500 dark:text-stone-400">
                          {ex.durationSec} сек · {ex.repsOrCue}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleExercise(ex.id)}
                        aria-label={`Отметить ${ex.name}`}
                        className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border transition-colors ${
                          checked
                            ? 'bg-[#4B754A] border-[#4B754A] text-white dark:bg-[#85AD84] dark:border-[#85AD84] dark:text-[#121412]'
                            : 'border-stone-300 dark:border-stone-700 text-stone-400'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onCompleteWorkout(activePlan.id);
                  setIsRunning(false);
                  setActivePlan(null);
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-stone-900 text-white dark:bg-[#EFECE6] dark:text-[#121412] text-xs font-semibold"
              >
                Отметить тренировку выполненной
              </button>
              <button
                type="button"
                onClick={() =>
                  onExportToNotes(
                    activePlan.title,
                    formatWorkoutForAppleNotes(activePlan),
                    `${activePlan.id}.txt`
                  )
                }
                className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
                <span>В Заметки</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
