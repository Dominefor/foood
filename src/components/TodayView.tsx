import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Coffee,
  Cookie,
  Droplets,
  Feather,
  HardDriveDownload,
  Heart,
  HeartHandshake,
  HelpCircle,
  Info,
  MoonStar,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Share2,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  Utensils,
  Wind,
  X,
} from 'lucide-react';
import { CAFE_PRESETS, SMART_SNACK_OPTIONS, type CafeDishPreset } from '../data/cafeAndSnacks';
import { NUTRIENT_GUIDES } from '../data/nutrients';
import { WELLNESS_TIPS } from '../data/tips';
import {
  CAFE_TOASTS,
  DAILY_CHEER_MESSAGES,
  FEEL_GOOD_WINS,
  SMILE_REPLIES,
  SNACK_TOASTS,
  TEA_TOASTS,
  WATER_TOASTS,
  getContextualNudge,
  pickRandomFrom,
} from '../data/warmMessages';
import type {
  DailyLog,
  FoodEntry,
  MealType,
  MoodTag,
  NutrientId,
  PlannedMealSlot,
  Recipe,
  TodaySectionId,
  UserProfile,
} from '../types';
import { formatDailySummaryForAppleNotes } from '../utils/notesExport';
import { assetUrl } from '../utils/assets';
import { playBambooTapSound, playWaterDropSound } from '../utils/sounds';
import { getTodayKey, loadTodaySections, saveTodaySections } from '../utils/storage';
import { CollapsibleSection } from './CollapsibleSection';
import { EveningRitualPanel } from './EveningRitualPanel';
import { WeeklyChartsPanel } from './WeeklyChartsPanel';
import { WeightAndWinsPanel } from './WeightAndWinsPanel';

interface TodayViewProps {
  profile: UserProfile;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  log: DailyLog;
  logs: Record<string, DailyLog>;
  recipesCount: number;
  todayPlanSlots: PlannedMealSlot[];
  recipesById: Record<string, Recipe>;
  onAddWater: (deltaMl: number) => void;
  onAddFoodEntry: (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => void;
  onRemoveFoodEntry: (entryId: string) => void;
  onSetMood: (mood: MoodTag) => void;
  onToggleGentleDay: () => void;
  onSetWeight: (weightKg: number | undefined) => void;
  onToggleFeelGoodWin: (winId: string) => void;
  onUpdateEveningRitual: (patch: {
    eveningGratitude?: string;
    eveningKitchenClosed?: boolean;
    eveningPromptKey?: string;
    eveningTeaDone?: boolean;
    eveningDigitalRestDone?: boolean;
  }) => void;
  onLogPlannedSlot: (slot: PlannedMealSlot, recipe: Recipe) => void;
  onInspectNutrient: (id: NutrientId, current?: number, target?: number) => void;
  onExportToNotes: (title: string, content: string, filename: string) => void;
  onGoToTab: (tab: 'recipes' | 'products' | 'workouts' | 'tips', openPlanner?: boolean) => void;
  onOpenTour: () => void;
  onOpenBreathing: () => void;
  waterReminderDue: boolean;
  onDismissWaterReminder: () => void;
  showBackupReminder: boolean;
  onBackupNow: () => void;
  onSnoozeBackup: () => void;
  onShowWarmToast: (msg: string) => void;
}

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Завтрак',
  lunch: 'Обед',
  dinner: 'Ужин',
  snack: 'Перекус',
};

const MOOD_OPTIONS: {
  id: MoodTag;
  label: string;
  reply: string;
}[] = [
  {
    id: 'light',
    label: 'Лёгкость',
    reply: 'Чудесное состояние! Закрепи его стаканом воды и прогулкой или мягкой разминкой.',
  },
  {
    id: 'energetic',
    label: 'Бодрость',
    reply: 'Отличный настрой — сегодня легко зайдёт тренировка на осанку и вкусный белковый обед.',
  },
  {
    id: 'cozy',
    label: 'Уютно',
    reply: 'Самое время для тёплого мисо-супа, любимой чашки чая и спокойного ужина без спешки.',
  },
  {
    id: 'tired',
    label: 'Устала',
    reply: 'Береги себя: включи «Режим бережного дня», сделай 2-минутную дыхательную паузу и выбери еду без лишней готовки.',
  },
  {
    id: 'hungry',
    label: 'Хочется вкусного',
    reply: 'И это совершенно нормально! Загляни ниже в помощник перекусов «Хочется пожеваться?» или выбери тёплый рецепт.',
  },
];

const RESCUE_FIVE_MIN_MEALS = [
  {
    id: 'rescue-cottage-apple',
    name: 'Творог 5% + яблоко + корица (без плиты)',
    mealType: 'breakfast' as MealType,
    grams: 260,
    measure: '1 пачка творога + 1 яблоко',
    calories: 255,
    protein: 23,
    fat: 7.5,
    saturatedFat: 4.1,
    carbs: 22,
    fiber: 3.6,
  },
  {
    id: 'rescue-tuna-beans',
    name: 'Тунец в собственном соку + белая фасоль + огурец',
    mealType: 'dinner' as MealType,
    grams: 280,
    measure: '1 банка тунца + 4 ст. л. фасоли + огурец',
    calories: 265,
    protein: 32,
    fat: 3.5,
    saturatedFat: 0.7,
    carbs: 23,
    fiber: 6.4,
  },
  {
    id: 'rescue-eggs-bread',
    name: '2 варёных яйца + помидоры черри + 2 хлебца',
    mealType: 'lunch' as MealType,
    grams: 240,
    measure: '2 яйца + горсть черри + 2 хлебца',
    calories: 245,
    protein: 16,
    fat: 11,
    saturatedFat: 3.2,
    carbs: 18,
    fiber: 3.1,
  },
];

export const TodayView: React.FC<TodayViewProps> = ({
  profile,
  selectedDate,
  onSelectDate,
  log,
  logs,
  recipesCount,
  todayPlanSlots,
  recipesById,
  onAddWater,
  onAddFoodEntry,
  onRemoveFoodEntry,
  onSetMood,
  onToggleGentleDay,
  onSetWeight,
  onToggleFeelGoodWin,
  onUpdateEveningRitual,
  onLogPlannedSlot,
  onInspectNutrient,
  onExportToNotes,
  onGoToTab,
  onOpenTour,
  onOpenBreathing,
  waterReminderDue,
  onDismissWaterReminder,
  showBackupReminder,
  onBackupNow,
  onSnoozeBackup,
  onShowWarmToast,
}) => {
  const [sectionsOpen, setSectionsOpen] = useState<Record<TodaySectionId, boolean>>(() =>
    loadTodaySections()
  );
  const toggleSection = (id: TodaySectionId, forceVal?: boolean) => {
    setSectionsOpen((prev) => {
      const next = { ...prev, [id]: typeof forceVal === 'boolean' ? forceVal : !prev[id] };
      saveTodaySections(next);
      return next;
    });
  };

  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickTab, setQuickTab] = useState<'cafe' | 'manual'>('cafe');
  const [cafeSearch, setCafeSearch] = useState('');
  const [cafePortionScale, setCafePortionScale] = useState<0.75 | 1 | 1.35>(1);
  const [cafeFastMode, setCafeFastMode] = useState(false);
  const [cafeFastName, setCafeFastName] = useState('');
  const [cafeFastMeal, setCafeFastMeal] = useState<MealType>('lunch');
  const [cafeFastKcal, setCafeFastKcal] = useState(420);

  const [snackMood, setSnackMood] = useState<'crunchy' | 'protein' | 'warm_sweet' | 'savory'>('crunchy');
  const [showSnackHelper, setShowSnackHelper] = useState(false);

  const [heroImgError, setHeroImgError] = useState(false);
  const [cafeImgError, setCafeImgError] = useState(false);
  const [cheerIndex, setCheerIndex] = useState(0);
  const [smiledToday, setSmiledToday] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const [tipIndex, setTipIndex] = useState<number>(() =>
    Math.floor(Math.random() * WELLNESS_TIPS.length)
  );
  const [quickForm, setQuickForm] = useState({
    mealType: 'lunch' as MealType,
    name: '',
    grams: 150,
    householdMeasure: '1 порция',
    calories: 280,
    protein: 18,
    fat: 9,
    saturatedFat: 1.5,
    carbs: 28,
    fiber: 4,
  });

  const showWarmToast = (msg: string) => {
    onShowWarmToast(msg);
  };

  const handleNextCheer = () => {
    playBambooTapSound();
    if (DAILY_CHEER_MESSAGES.length <= 1) return;
    setCheerIndex((prev) => (prev + 1) % DAILY_CHEER_MESSAGES.length);
  };

  const handleNextRandomTip = () => {
    playBambooTapSound();
    if (WELLNESS_TIPS.length <= 1) return;
    let next = tipIndex;
    while (next === tipIndex) {
      next = Math.floor(Math.random() * WELLNESS_TIPS.length);
    }
    setTipIndex(next);
  };

  const currentTip = WELLNESS_TIPS[tipIndex] || WELLNESS_TIPS[0];
  const currentCheer = DAILY_CHEER_MESSAGES[cheerIndex] || DAILY_CHEER_MESSAGES[0];

  const dateStrip = useMemo(() => {
    const days: { key: string; weekday: string; dayNum: string; isToday: boolean }[] = [];
    const todayKey = getTodayKey();
    const weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    for (let offset = -5; offset <= 2; offset++) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const key = getTodayKey(d);
      days.push({
        key,
        weekday: weekdays[d.getDay()],
        dayNum: String(d.getDate()),
        isToday: key === todayKey,
      });
    }
    return days;
  }, []);

  const totals = useMemo(() => {
    return log.entries.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        protein: acc.protein + item.protein,
        fat: acc.fat + item.fat,
        saturatedFat: acc.saturatedFat + item.saturatedFat,
        carbs: acc.carbs + item.carbs,
        fiber: acc.fiber + item.fiber,
        sodiumMg: acc.sodiumMg + (item.sodiumMg || 0),
        cholesterolMg: acc.cholesterolMg + (item.cholesterolMg || 0),
      }),
      {
        calories: 0,
        protein: 0,
        fat: 0,
        saturatedFat: 0,
        carbs: 0,
        fiber: 0,
        sodiumMg: 0,
        cholesterolMg: 0,
      }
    );
  }, [log.entries]);

  const timeGreeting = useMemo(() => {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) {
      return {
        title: 'Доброе утро',
        sub: 'Начни день со стакана тёплой воды и спокойного завтрака — без спешки и строгих запретов.',
      };
    }
    if (h >= 12 && h < 17) {
      return {
        title: 'Добрый день',
        sub: 'Пусть обед будет вкусным и тёплым, а плечи и спина получат пару минут мягкой разминки.',
      };
    }
    if (h >= 17 && h < 23) {
      return {
        title: 'Уютного вечера',
        sub: 'Время выдохнуть после дня: лёгкий белково-овощной ужин и забота о хорошем сне.',
      };
    }
    return {
      title: 'Спокойной ночи',
      sub: 'Если ещё не спишь — завари травяной чай или отдохни. Здоровый сон помогает лучше любой диеты.',
    };
  }, []);

  const filteredCafePresets = useMemo(() => {
    if (!cafeSearch.trim()) return CAFE_PRESETS;
    const q = cafeSearch.trim().toLowerCase();
    return CAFE_PRESETS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q)
    );
  }, [cafeSearch]);

  const visibleSnacks = useMemo(
    () => SMART_SNACK_OPTIONS.filter((s) => s.mood === snackMood),
    [snackMood]
  );

  const kcalPct = Math.min(100, Math.round((totals.calories / profile.dailyCalories) * 100));
  const remainingKcal = Math.round(profile.dailyCalories - totals.calories);
  const waterPct = Math.min(100, Math.round((log.waterMl / profile.waterTargetMl) * 100));
  const satFatHigh = totals.saturatedFat > profile.satFatLimitG;
  const activeMood = MOOD_OPTIONS.find((m) => m.id === log.moodTag);
  const isGentle = Boolean(log.gentleDayMode);

  const nutrientCards: {
    id: NutrientId;
    label: string;
    value: number;
    target: number;
    unit: string;
    warn?: boolean;
  }[] = [
    {
      id: 'protein',
      label: NUTRIENT_GUIDES.protein.shortName,
      value: Math.round(totals.protein),
      target: profile.proteinTargetG,
      unit: 'г',
    },
    {
      id: 'fat',
      label: NUTRIENT_GUIDES.fat.shortName,
      value: Math.round(totals.fat),
      target: profile.fatTargetG,
      unit: 'г',
    },
    {
      id: 'saturatedFat',
      label: 'Насыщ. жиры',
      value: Math.round(totals.saturatedFat * 10) / 10,
      target: profile.satFatLimitG,
      unit: 'г',
      warn: !isGentle && satFatHigh,
    },
    {
      id: 'fiber',
      label: NUTRIENT_GUIDES.fiber.shortName,
      value: Math.round(totals.fiber * 10) / 10,
      target: profile.fiberTargetG,
      unit: 'г',
    },
    {
      id: 'carbs',
      label: NUTRIENT_GUIDES.carbs.shortName,
      value: Math.round(totals.carbs),
      target: profile.carbsTargetG,
      unit: 'г',
    },
    {
      id: 'sodium',
      label: NUTRIENT_GUIDES.sodium.shortName,
      value: Math.round(totals.sodiumMg),
      target: 1900,
      unit: 'мг',
      warn: !isGentle && totals.sodiumMg > 2100,
    },
    {
      id: 'cholesterol',
      label: NUTRIENT_GUIDES.cholesterol.shortName,
      value: Math.round(totals.cholesterolMg),
      target: 220,
      unit: 'мг',
      warn: !isGentle && totals.cholesterolMg > 250,
    },
  ];

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickForm.name.trim()) return;
    playBambooTapSound();
    onAddFoodEntry({
      date: selectedDate,
      mealType: quickForm.mealType,
      name: quickForm.name.trim(),
      grams: quickForm.grams,
      householdMeasure: quickForm.householdMeasure.trim() || `${quickForm.grams} г`,
      calories: quickForm.calories,
      protein: quickForm.protein,
      fat: quickForm.fat,
      saturatedFat: quickForm.saturatedFat,
      carbs: quickForm.carbs,
      fiber: quickForm.fiber,
      sodiumMg: 200,
      cholesterolMg: 25,
      sourceType: 'manual',
    });
    setQuickForm({ ...quickForm, name: '' });
    setShowQuickAdd(false);
    showWarmToast('Добавлено в дневник! Вкусный и осознанный выбор.');
  };

  const handleLogCafePreset = (preset: CafeDishPreset) => {
    playBambooTapSound();
    const scaleLabel =
      cafePortionScale === 0.75
        ? 'малая порция'
        : cafePortionScale === 1.35
          ? 'большая порция'
          : preset.defaultPortionLabel;
    onAddFoodEntry({
      date: selectedDate,
      mealType: preset.mealType,
      name: `${preset.name} (кафе)`,
      grams: Math.round(preset.grams * cafePortionScale),
      householdMeasure: scaleLabel,
      calories: Math.round(preset.calories * cafePortionScale),
      protein: Math.round(preset.protein * cafePortionScale * 10) / 10,
      fat: Math.round(preset.fat * cafePortionScale * 10) / 10,
      saturatedFat: Math.round(preset.saturatedFat * cafePortionScale * 10) / 10,
      carbs: Math.round(preset.carbs * cafePortionScale * 10) / 10,
      fiber: Math.round(preset.fiber * cafePortionScale * 10) / 10,
      sodiumMg: Math.round(preset.sodiumMg * cafePortionScale),
      cholesterolMg: Math.round(preset.cholesterolMg * cafePortionScale),
      sourceType: 'cafe',
    });
    setShowQuickAdd(false);
    showWarmToast(`${pickRandomFrom(CAFE_TOASTS)} (${preset.tip})`);
  };

  const handleLogCafeFast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafeFastName.trim()) return;
    playBambooTapSound();
    const kcal = Math.max(40, cafeFastKcal);
    onAddFoodEntry({
      date: selectedDate,
      mealType: cafeFastMeal,
      name: `${cafeFastName.trim()} (кафе)`,
      grams: 280,
      householdMeasure: 'порция в кафе',
      calories: kcal,
      protein: Math.round((kcal * 0.18) / 4),
      fat: Math.round((kcal * 0.32) / 9),
      saturatedFat: Math.round(((kcal * 0.09) / 9) * 10) / 10,
      carbs: Math.round((kcal * 0.5) / 4),
      fiber: 3.5,
      sodiumMg: 580,
      cholesterolMg: 45,
      sourceType: 'cafe',
    });
    setCafeFastName('');
    setCafeFastMode(false);
    setShowQuickAdd(false);
    showWarmToast('Записано за 5 секунд без лишних цифр — просто, честно и вкусно!');
  };

  const handleWaterClick = (amountMl: number, isTea = false) => {
    playWaterDropSound();
    const nextWater = log.waterMl + amountMl;
    const half = profile.waterTargetMl * 0.5;
    onAddWater(amountMl);

    if (log.waterMl < profile.waterTargetMl && nextWater >= profile.waterTargetMl) {
      showWarmToast('Ура! Дневная норма воды выполнена на 100% — ты просто космос!');
    } else if (log.waterMl < half && nextWater >= half) {
      showWarmToast('Половина нормы воды уже есть — организм говорит: «Юля, так держать!»');
    } else {
      showWarmToast(pickRandomFrom(isTea ? TEA_TOASTS : WATER_TOASTS));
    }
  };

  const contextualNudge = useMemo(
    () =>
      getContextualNudge({
        hour: new Date().getHours(),
        waterMl: log.waterMl,
        waterTargetMl: profile.waterTargetMl,
        completedWorkoutsCount: log.completedWorkouts.length,
        gentleDayMode: isGentle,
      }),
    [log.waterMl, profile.waterTargetMl, log.completedWorkouts.length, isGentle]
  );

  return (
    <div className="space-y-6">
      {/* Тёплое приветствие по времени суток */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
                  {profile.city} · твой бережный ритм
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      onOpenTour();
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-[11px] font-medium text-stone-600 dark:text-stone-300 inline-flex items-center gap-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#4B754A] dark:text-[#85AD84]" />
                    <span>Гид по Ю-Балансу</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      onToggleGentleDay();
                      showWarmToast(
                        !isGentle
                          ? 'Включён Режим бережного дня: сегодня только тепло и никакой строгости.'
                          : 'Вернулись в обычный режим ориентиров.'
                      );
                    }}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      isGentle
                        ? 'bg-[#D4B98C] text-[#121412]'
                        : 'border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    <Feather className="w-3.5 h-3.5" />
                    <span>{isGentle ? 'Бережный день: вкл' : 'Бережный день'}</span>
                  </button>
                </div>
              </div>

              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-tight">
                {timeGreeting.title}, {profile.name}
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 max-w-xl leading-relaxed">
                {isGentle ? (
                  'Сегодня — день восстановления сил. Главная задача — пить воду, поесть теплой еды за 5 минут и не требовать от себя подвигов.'
                ) : (
                  <>
                    {timeGreeting.sub} Ориентир дня — около{' '}
                    <span className="font-mono-num font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                      {profile.dailyCalories} ккал
                    </span>{' '}
                    (белок {profile.proteinTargetG} г).
                  </>
                )}
              </p>
            </div>

            {/* Горизонтальная лента дат */}
            <div className="mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {dateStrip.map((d) => {
                const active = d.key === selectedDate;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      onSelectDate(d.key);
                    }}
                    className={`min-h-[44px] min-w-[52px] px-3 py-2 rounded-xl flex flex-col items-center justify-center text-xs transition-colors shrink-0 ${
                      active
                        ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] font-semibold'
                        : 'bg-[#F7F4EE] dark:bg-[#121412] text-stone-600 dark:text-stone-400 hover:text-[#1E211E] dark:hover:text-[#EFECE6] border border-stone-200/70 dark:border-stone-800'
                    }`}
                  >
                    <span className="text-[11px]">{d.isToday ? 'Сег' : d.weekday}</span>
                    <span className="font-mono-num text-sm mt-0.5">{d.dayNum}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-[240px] bg-stone-900">
            {!heroImgError ? (
              <img
                src={assetUrl(
                  isGentle
                    ? '/src/assets/images/zen_antistress_tea_1796903063056.jpg'
                    : '/src/assets/images/hero_zen_tea_1796900681204.jpg'
                )}
                alt="Чаша зелёного чая и спокойная атмосфера заботы о себе"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B1F1C] to-[#263025] p-6 text-center">
                <span className="font-display text-2xl text-[#D4B98C]">Итиго итиэ · баланс дня</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end p-5">
              <div className="text-xs text-[#EFECE6]/90">
                {isGentle
                  ? 'Тихий режим заботы · выдохни и согрейся чаем'
                  : 'Вкусно, тепло и с заботой о сосудах каждый день'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Тёплая карточка поддержки и улыбки */}
      <section className="rounded-2xl border border-[#D4B98C]/45 bg-gradient-to-br from-[#FBF8F2] to-[#F3ECE0] dark:from-[#1B1F1C] dark:to-[#21251F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#D4B98C]/25 dark:bg-[#D4B98C]/15 flex items-center justify-center shrink-0">
            <Sun className="w-5 h-5 text-[#9A7B4F] dark:text-[#D4B98C]" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#9A7B4F] dark:text-[#D4B98C]">
              {currentCheer.tag}
            </p>
            <p className="mt-0.5 text-sm text-[#1E211E] dark:text-[#EFECE6] leading-relaxed">
              {currentCheer.text}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playWaterDropSound();
              setSmiledToday(true);
              showWarmToast(pickRandomFrom(SMILE_REPLIES));
            }}
            className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              smiledToday
                ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                : 'bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 text-[#1E211E] dark:text-[#EFECE6] hover:border-[#4B754A]'
            }`}
          >
            {smiledToday ? (
              <Heart className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Smile className="w-3.5 h-3.5 text-[#4B754A] dark:text-[#85AD84]" />
            )}
            <span>{smiledToday ? 'Улыбнулась!' : 'Улыбнуться'}</span>
          </button>
          <button
            type="button"
            onClick={handleNextCheer}
            className="min-h-[42px] px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-[#121412]/80 text-xs font-medium text-stone-700 dark:text-stone-300 inline-flex items-center gap-1.5 hover:bg-white dark:hover:bg-[#121412] whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9A7B4F] dark:text-[#D4B98C]" />
            <span>Ещё тёплых слов</span>
          </button>
        </div>
      </section>

      {/* Мягкая контекстная напоминалочка (можно закрыть) */}
      {!nudgeDismissed && (
        <section className="rounded-2xl border border-[#4B754A]/30 dark:border-[#85AD84]/35 bg-[#4B754A]/8 dark:bg-[#85AD84]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <HeartHandshake className="w-5 h-5 text-[#4B754A] dark:text-[#85AD84] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                {contextualNudge.title}
              </p>
              <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                {contextualNudge.text}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (contextualNudge.kind === 'water') {
                  handleWaterClick(250, false);
                } else if (contextualNudge.kind === 'evening') {
                  playBambooTapSound();
                  onOpenBreathing();
                } else {
                  playWaterDropSound();
                  showWarmToast(pickRandomFrom(SMILE_REPLIES));
                }
                setNudgeDismissed(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold hover:opacity-90 whitespace-nowrap"
            >
              {contextualNudge.ctaLabel}
            </button>
            <button
              type="button"
              onClick={() => setNudgeDismissed(true)}
              aria-label="Скрыть напоминание"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/60 dark:hover:bg-stone-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Панель Режима бережного дня (при усталости и загруженности на работе) */}
      {isGentle && (
        <section className="rounded-2xl border border-[#D4B98C]/50 bg-[#D4B98C]/12 dark:bg-[#D4B98C]/10 p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7B4F] dark:text-[#D4B98C]">
                <Feather className="w-4 h-4" />
                <span>Режим бережного дня для директора · без стресса</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Если устала — еда за 5 минут и спокойный выдох
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed max-w-2xl">
                Сейчас важнее всего поддержать нервную систему. Ниже — 3 готовых приёма пищи вообще без плиты и две короткие кнопки восстановления.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  onOpenBreathing();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
              >
                <Wind className="w-4 h-4" />
                <span>2 мин дыхания антистресс</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  onGoToTab('workouts');
                }}
                className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1B1F1C] text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                5 мин в кабинете →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {RESCUE_FIVE_MIN_MEALS.map((meal) => (
              <div
                key={meal.id}
                className="rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] text-stone-500 dark:text-[#D4B98C] font-mono-num">
                    {meal.calories} ккал · Б {meal.protein} г · {meal.measure}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    {meal.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    onAddFoodEntry({
                      date: selectedDate,
                      mealType: meal.mealType,
                      name: meal.name,
                      grams: meal.grams,
                      householdMeasure: meal.measure,
                      calories: meal.calories,
                      protein: meal.protein,
                      fat: meal.fat,
                      saturatedFat: meal.saturatedFat,
                      carbs: meal.carbs,
                      fiber: meal.fiber,
                      sodiumMg: 260,
                      cholesterolMg: 45,
                      sourceType: 'manual',
                    });
                    showWarmToast(`«${meal.name}» добавлено — забота за 5 минут!`);
                  }}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#4B754A]/12 dark:bg-[#85AD84]/15 text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] hover:opacity-85"
                >
                  + Съела это
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Напоминание о резервной копии */}
      {showBackupReminder && (
        <section className="rounded-2xl border border-[#D4B98C]/40 bg-[#D4B98C]/10 dark:bg-[#D4B98C]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <HardDriveDownload className="w-5 h-5 text-[#9A7B4F] dark:text-[#D4B98C] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Пора сохранить резервную копию дневника
              </h2>
              <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300">
                Все записи хранятся прямо в телефоне — выгрузи файл в «Файлы» iPhone, чтобы ничего не пропало при случайной очистке кэша Safari.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSnoozeBackup}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              Позже
            </button>
            <button
              type="button"
              onClick={onBackupNow}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#D4B98C] dark:text-[#121412] text-xs font-semibold hover:opacity-90 whitespace-nowrap"
            >
              Сохранить копию
            </button>
          </div>
        </section>
      )}

      {/* Всплывающее напоминание о воде */}
      {waterReminderDue && (
        <section className="rounded-2xl border border-[#85AD84]/50 bg-[#85AD84]/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#4B754A] dark:text-[#85AD84] shrink-0" />
            <p className="text-sm text-[#1E211E] dark:text-[#EFECE6]">
              Юля, время сделать пару тёплых глотков воды для лёгкости и обмена веществ.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleWaterClick(250, false);
                  onDismissWaterReminder();
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold whitespace-nowrap"
              >
                Выпила +250 мл
              </button>
            <button
              type="button"
              onClick={onDismissWaterReminder}
              className="min-h-[44px] px-3 py-2 rounded-xl text-xs text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800"
            >
              Отложить
            </button>
          </div>
        </section>
      )}

      {/* Основные метрики дня: Калории + Вода (чистый фокус дня) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Калории и компактная строка БЖУ */}
        <section className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() =>
                    onInspectNutrient('calories', totals.calories, profile.dailyCalories)
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 hover:text-[#4B754A] dark:hover:text-[#85AD84] transition-colors"
                >
                  <span>Калорийность и нутриенты</span>
                  <Info className="w-3.5 h-3.5" />
                </button>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono-num text-3xl sm:text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    {Math.round(totals.calories)}
                  </span>
                  <span className="text-sm font-mono-num text-stone-500 dark:text-stone-400">
                    / {profile.dailyCalories} ккал
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                  {isGentle
                    ? 'Режим бережного дня: цифры носят только справочный характер, без оценок и давления.'
                    : remainingKcal >= 0
                      ? `В запасе ещё около ${remainingKcal} ккал для сытной и вкусной еды`
                      : `Чуть выше коридора на ${Math.abs(remainingKcal)} ккал — никакой вины, просто лёгкий чай и спокойствие`}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onExportToNotes(
                    `Дневник Ю-Баланс (${selectedDate})`,
                    formatDailySummaryForAppleNotes(log, profile),
                    `yu-balance-${selectedDate}.txt`
                  )
                }
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 inline-flex items-center gap-2 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
                <span>День в Заметки</span>
              </button>
            </div>

            <div className="mt-4 h-2.5 w-full rounded-full bg-stone-200 dark:bg-[#121412] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  !isGentle && remainingKcal < -150
                    ? 'bg-[#C97B63]'
                    : 'bg-[#4B754A] dark:bg-[#85AD84]'
                }`}
                style={{ width: `${kcalPct}%` }}
              />
            </div>
          </div>

          {/* Компактная сводка 4 главных макросов */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              {
                id: 'protein' as NutrientId,
                label: 'Белки',
                val: Math.round(totals.protein),
                target: profile.proteinTargetG,
              },
              {
                id: 'fat' as NutrientId,
                label: 'Жиры',
                val: Math.round(totals.fat),
                target: profile.fatTargetG,
              },
              {
                id: 'carbs' as NutrientId,
                label: 'Углеводы',
                val: Math.round(totals.carbs),
                target: profile.carbsTargetG,
              },
              {
                id: 'fiber' as NutrientId,
                label: 'Клетчатка',
                val: Math.round(totals.fiber * 10) / 10,
                target: profile.fiberTargetG,
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  onInspectNutrient(m.id, m.val, m.target);
                }}
                className="text-left rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 px-3.5 py-2.5 hover:border-[#4B754A]/60 dark:hover:border-[#85AD84]/60 transition-colors"
              >
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  {m.label}
                </span>
                <div className="mt-0.5 font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {m.val}
                  <span className="text-xs font-normal text-stone-500 dark:text-stone-400">
                    /{m.target} г
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Трекер воды и разминки */}
        <section className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Водный баланс
              </span>
              <span className="text-xs text-stone-500 dark:text-[#D4B98C]">
                {profile.waterRemindersEnabled
                  ? `Напоминание: ${profile.waterReminderIntervalMin} мин`
                  : 'Без напоминаний'}
              </span>
            </div>

            <div className="mt-2 flex items-baseline gap-2">
              <Droplets className="w-5 h-5 text-[#4B754A] dark:text-[#85AD84] self-center" />
              <span className="font-mono-num text-3xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                {log.waterMl}
              </span>
              <span className="font-mono-num text-sm text-stone-500 dark:text-stone-400">
                / {profile.waterTargetMl} мл
              </span>
            </div>

            <div className="mt-3 h-2 w-full rounded-full bg-stone-200 dark:bg-[#121412] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4B754A] dark:bg-[#85AD84] transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleWaterClick(250, false)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                + 250 мл (стакан)
              </button>
              <button
                type="button"
                onClick={() => handleWaterClick(150, true)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                + 150 мл (чай)
              </button>
            </div>
            {log.waterMl > 0 && (
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  onAddWater(-100);
                }}
                className="mt-2 w-full min-h-[40px] text-xs text-stone-500 hover:text-stone-700 dark:hover:text-stone-300"
              >
                Убрать 100 мл
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Домашнее движение сегодня
              </span>
              <span className="font-mono-num text-xs text-[#4B754A] dark:text-[#85AD84]">
                {log.completedWorkouts.length} вып.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                onGoToTab('workouts');
              }}
              className="mt-2.5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:border-[#4B754A]/60 dark:hover:border-[#85AD84]/60 transition-colors"
            >
              <span>
                {log.completedWorkouts.length > 0
                  ? 'Умница! Открыть ещё комплексы'
                  : isGentle
                    ? 'Открыть 5 мин антистресса'
                    : 'Открыть 8-минутную разминку'}
              </span>
              <CheckCircle2
                className={`w-4 h-4 ${
                  log.completedWorkouts.length > 0
                    ? 'text-[#4B754A] dark:text-[#85AD84]'
                    : 'text-stone-400'
                }`}
              />
            </button>
          </div>
        </section>
      </div>

      {/* Дневник питания (всегда под рукой) */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Приёмы пищи
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Добавляй блюда из {recipesCount} рецептов, продукты из магазина или обед в кафе
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onGoToTab('recipes', false)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Из рецептов</span>
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('products')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Из продуктов</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                setQuickTab('cafe');
                setShowQuickAdd(true);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D4B98C]/25 border border-[#D4B98C]/50 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E211E] dark:text-[#D4B98C] hover:opacity-90 whitespace-nowrap"
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>Ела в кафе</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                setQuickTab('manual');
                setShowQuickAdd(true);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Своя запись</span>
            </button>
          </div>
        </div>

        {log.entries.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              За этот день пока нет записей. Начни с тёплого завтрака, мисо-супа, блюда из кафе или перекуса.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-200/80 dark:divide-stone-800/80">
            {log.entries.map((entry) => (
              <div
                key={entry.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-stone-500 dark:text-[#D4B98C]">
                    {MEAL_LABELS[entry.mealType]} · {entry.grams} г ({entry.householdMeasure})
                    {entry.sourceType === 'cafe' ? ' · кафе' : ''}
                    {entry.sourceType === 'snack' ? ' · перекус' : ''}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-[#1E211E] dark:text-[#EFECE6] truncate">
                    {entry.name}
                  </div>
                  <div className="mt-1 text-xs font-mono-num text-stone-500 dark:text-stone-400">
                    Б {Math.round(entry.protein)} г · Ж {Math.round(entry.fat)} г (насыщ.{' '}
                    {entry.saturatedFat.toFixed(1)} г) · У {Math.round(entry.carbs)} г · Клетч.{' '}
                    {entry.fiber.toFixed(1)} г
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    {Math.round(entry.calories)} ккал
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      onRemoveFoodEntry(entry.id);
                    }}
                    aria-label={`Удалить ${entry.name}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-400 hover:text-[#A64B35] dark:hover:text-[#D98B74] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Сворачиваемые детали для чистоты экрана */}
      <div className="space-y-3">
        {/* 1. Подробнее о БЖУ, клетчатке и холестерине */}
        <CollapsibleSection
          title="Подробнее о БЖУ, клетчатке и холестерине"
          summary={`Насыщ. жиры ${totals.saturatedFat.toFixed(1)}/${profile.satFatLimitG} г · Натрий ${Math.round(totals.sodiumMg)} мг · Холестерин ${Math.round(totals.cholesterolMg)} мг`}
          isOpen={sectionsOpen.nutrients}
          onToggle={() => toggleSection('nutrients')}
          icon={<Info className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />}
        >
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Нажми на любой элемент — узнаешь норму, риски для холестерина и лучшие сочетания:
          </p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {nutrientCards.map((item) => {
              const pct = Math.min(100, Math.round((item.value / item.target) * 100));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    onInspectNutrient(item.id, item.value, item.target);
                  }}
                  className="text-left p-3 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 hover:border-[#4B754A]/60 dark:hover:border-[#85AD84]/60 transition-colors min-h-[76px] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium text-stone-600 dark:text-stone-300 truncate">
                      {item.label}
                    </span>
                    <Info className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  </div>
                  <div className="mt-2">
                    <div
                      className={`font-mono-num text-sm font-semibold ${
                        item.warn
                          ? 'text-[#A64B35] dark:text-[#D98B74]'
                          : 'text-[#1E211E] dark:text-[#EFECE6]'
                      }`}
                    >
                      {item.value}
                      <span className="text-xs font-normal text-stone-500 dark:text-stone-400">
                        /{item.target} {item.unit}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.warn
                            ? 'bg-[#C97B63]'
                            : item.id === 'fiber'
                              ? 'bg-[#D4B98C]'
                              : 'bg-[#4B754A] dark:bg-[#85AD84]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </CollapsibleSection>

        {/* 2. Самочувствие, пауза дыхания и перекусы */}
        <CollapsibleSection
          title="Самочувствие, пауза дыхания и «Пожеваться?»"
          summary={`${activeMood ? `Настроение: ${activeMood.label}` : 'Отметь, как ты сегодня'} · 24 мягких перекуса`}
          isOpen={sectionsOpen.moodSnacks}
          onToggle={() => toggleSection('moodSnacks')}
          icon={<HeartHandshake className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />}
        >
          <div className="pt-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {MOOD_OPTIONS.map((m) => {
                  const selected = log.moodTag === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        playBambooTapSound();
                        onSetMood(m.id);
                        if (m.id === 'tired' && !isGentle) {
                          showWarmToast('Можно включить «Режим бережного дня» вверху или сделать 2 мин дыхания.');
                        }
                        if (m.id === 'hungry') {
                          setShowSnackHelper(true);
                        }
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        selected
                          ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                          : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-[#4B754A]/50'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    onOpenBreathing();
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-xs font-medium text-[#4B754A] dark:text-[#85AD84] inline-flex items-center gap-1.5 hover:border-[#4B754A]/50"
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Пауза дыхания 2 мин</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setShowSnackHelper((v) => !v);
                  }}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    showSnackHelper
                      ? 'bg-[#D4B98C] text-[#121412]'
                      : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-[#9A7B4F] dark:text-[#D4B98C]'
                  }`}
                >
                  <Cookie className="w-3.5 h-3.5" />
                  <span>Хочется пожеваться?</span>
                </button>
              </div>
            </div>

            {activeMood && (
              <p className="text-xs text-[#4B754A] dark:text-[#85AD84] leading-relaxed">
                {activeMood.reply}
              </p>
            )}

            {showSnackHelper && (
              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                      Умный помощник: если хочется перекусить или «пожеваться»
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      Сначала сделай 3 глотка воды и разожми челюсть. Если желание осталось — выбери лёгкий вариант без срыва:
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'crunchy' as const, label: 'Похрустеть (≤115 ккал)' },
                      { id: 'protein' as const, label: 'Сытный белок' },
                      { id: 'warm_sweet' as const, label: 'Тёплое и к чаю' },
                      { id: 'savory' as const, label: 'Яркое и пикантное' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          playBambooTapSound();
                          setSnackMood(tab.id);
                        }}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-medium transition-colors ${
                          snackMood === tab.id
                            ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                            : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {visibleSnacks.map((sn) => (
                    <div
                      key={sn.id}
                      className="rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="font-mono-num text-[11px] text-[#4B754A] dark:text-[#85AD84] font-semibold">
                          {sn.calories} ккал · Б {sn.protein} г · Клетч. {sn.fiber} г
                        </div>
                        <h4 className="mt-1 text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                          {sn.name}
                        </h4>
                        <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                          {sn.whyGood}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playBambooTapSound();
                          onAddFoodEntry({
                            date: selectedDate,
                            mealType: 'snack',
                            name: sn.name,
                            grams: sn.grams,
                            householdMeasure: sn.measure,
                            calories: sn.calories,
                            protein: sn.protein,
                            fat: sn.fat,
                            saturatedFat: sn.saturatedFat,
                            carbs: sn.carbs,
                            fiber: sn.fiber,
                            sodiumMg: 120,
                            cholesterolMg: 10,
                            sourceType: 'snack',
                          });
                          showWarmToast(pickRandomFrom(SNACK_TOASTS));
                        }}
                        className="w-full min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6] hover:border-[#4B754A] dark:hover:border-[#85AD84]"
                      >
                        + Записать перекус
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* 3. Мягкий трекер веса и победы дня */}
        <CollapsibleSection
          title="Вес, лёгкость и победы дня"
          summary={`${typeof log.weightKg === 'number' ? `${log.weightKg.toFixed(1)} кг · ` : 'Плавный тренд без стресса · '}Побед сегодня: ${(log.feelGoodWins || []).length} из ${FEEL_GOOD_WINS.length}`}
          isOpen={sectionsOpen.weightWins}
          onToggle={() => toggleSection('weightWins')}
          icon={<Scale className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />}
        >
          <WeightAndWinsPanel
            selectedDate={selectedDate}
            log={log}
            logs={logs}
            profile={profile}
            onSetWeight={onSetWeight}
            onToggleWin={onToggleFeelGoodWin}
            onShowWarmToast={showWarmToast}
          />
        </CollapsibleSection>

        {/* 4. Вечерний ритуал выдоха и благодарности */}
        <CollapsibleSection
          title="Вечерний ритуал выдоха и благодарности"
          summary={`${
            log.eveningKitchenClosed
              ? 'Кухня закрыта с теплом'
              : 'Уютный вопрос · чай · закрыть кухню · дыхание'
          }${log.eveningGratitude ? ' · запись есть' : ''}${
            log.eveningTeaDone ? ' · чай' : ''
          }`}
          isOpen={sectionsOpen.evening}
          onToggle={() => toggleSection('evening')}
          highlight={new Date().getHours() >= 19 || log.eveningKitchenClosed ? 'warm' : 'default'}
          icon={<MoonStar className="w-4 h-4 text-[#9A7B4F] dark:text-[#D4B98C]" />}
        >
          <EveningRitualPanel
            log={log}
            onUpdateEvening={onUpdateEveningRitual}
            onOpenBreathing={onOpenBreathing}
            onShowWarmToast={showWarmToast}
          />
        </CollapsibleSection>

        {/* 5. Тёплые итоги недели и графики */}
        <CollapsibleSection
          title="Тёплые итоги недели и графики"
          summary="Похвала за шаги недели · калории, вода, клетчатка и насыщенные жиры"
          isOpen={sectionsOpen.weekly}
          onToggle={() => toggleSection('weekly')}
          icon={<BarChart3 className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />}
        >
          <WeeklyChartsPanel
            embedded
            logs={logs}
            profile={profile}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
          />
        </CollapsibleSection>

        {/* 6. План на 1–3 дня и тёплый совет дня */}
        <CollapsibleSection
          title="План на 1–3 дня и тёплый совет дня"
          summary={`${todayPlanSlots.length > 0 ? `Запланировано блюд: ${todayPlanSlots.length}` : 'Подобрать меню на 1–3 дня'} · «${currentTip.title}»`}
          isOpen={sectionsOpen.planTip}
          onToggle={() => toggleSection('planTip')}
          icon={<CalendarDays className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
            {/* Случайный совет с кнопкой "Ещё совет" */}
            <div className="lg:col-span-6 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-500 dark:text-[#D4B98C]">
                    Тёплый совет для тебя
                  </span>
                  <button
                    type="button"
                    onClick={handleNextRandomTip}
                    className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-700 text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] inline-flex items-center gap-1.5 hover:opacity-85"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Ещё совет</span>
                  </button>
                </div>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-snug">
                  {currentTip.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {currentTip.summary}
                </p>
                <p className="mt-2.5 text-xs text-[#4B754A] dark:text-[#85AD84] leading-relaxed">
                  <strong>На практике:</strong> {currentTip.practicalRule}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-stone-200/70 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => onGoToTab('tips')}
                  className="text-xs font-semibold text-stone-600 dark:text-stone-300 hover:underline"
                >
                  Все советы ({WELLNESS_TIPS.length}) →
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onExportToNotes(
                      currentTip.title,
                      [
                        currentTip.title,
                        '',
                        currentTip.summary,
                        '',
                        ...currentTip.paragraphs,
                        '',
                        `На практике: ${currentTip.practicalRule}`,
                      ].join('\n'),
                      `${currentTip.id}.txt`
                    )
                  }
                  className="min-h-[38px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#4B754A] dark:text-[#85AD84]" />
                  <span>В Заметки</span>
                </button>
              </div>
            </div>

            {/* Меню на выбранный день / переход к плану */}
            <div className="lg:col-span-6 rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200/80 dark:border-stone-800 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#D4B98C]">
                    <CalendarDays className="w-4 h-4" />
                    <span>План на выбранный день и контейнеры</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToTab('recipes', true)}
                    className="text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] hover:underline"
                  >
                    План на 1–3 дня →
                  </button>
                </div>

                {todayPlanSlots.length === 0 ? (
                  <div className="mt-3 space-y-2.5">
                    <h3 className="font-display text-xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                      Подобрать вкусное меню на день или на 3 дня?
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                      Подберём завтрак, контейнер на работу и тёплый ужин без повторов одного блюда в течение дня — сразу со списком покупок.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-3 divide-y divide-stone-200/70 dark:divide-stone-800/70">
                    {todayPlanSlots.map((slot) => {
                      const recipe = recipesById[slot.recipeId];
                      if (!recipe) return null;
                      return (
                        <li key={slot.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] text-stone-500 dark:text-[#D4B98C] flex items-center gap-1.5">
                              <span>{MEAL_LABELS[slot.mealType]}</span>
                              {slot.isLunchbox && (
                                <span className="inline-flex items-center gap-1">
                                  · <Briefcase className="w-3 h-3" /> контейнер
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-sm font-medium truncate ${
                                slot.cooked
                                  ? 'line-through text-stone-400 dark:text-stone-500'
                                  : 'text-[#1E211E] dark:text-[#EFECE6]'
                              }`}
                            >
                              {recipe.title}
                            </p>
                          </div>
                          {!slot.cooked ? (
                            <button
                              type="button"
                              onClick={() => {
                                playBambooTapSound();
                                onLogPlannedSlot(slot, recipe);
                                showWarmToast(`«${recipe.title}» добавлено в дневник!`);
                              }}
                              className="min-h-[36px] px-3 rounded-lg bg-[#4B754A]/12 dark:bg-[#85AD84]/15 text-[#4B754A] dark:text-[#85AD84] text-xs font-semibold shrink-0"
                            >
                              Съела
                            </button>
                          ) : (
                            <span className="text-xs text-[#4B754A] dark:text-[#85AD84] shrink-0">
                              Записано
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <button
                type="button"
                onClick={() => onGoToTab('recipes', true)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold hover:opacity-90"
              >
                {todayPlanSlots.length > 0
                  ? 'Настроить план на 1–3 дня и покупки'
                  : 'Подобрать рецепты на день и покупки'}
              </button>
            </div>
          </div>
        </CollapsibleSection>
      </div>

      {/* Модал добавления: Ела в кафе + Своя запись */}
      {showQuickAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowQuickAdd(false)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
              <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setQuickTab('cafe');
                  }}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    quickTab === 'cafe'
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Ела в кафе</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setQuickTab('manual');
                  }}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                    quickTab === 'manual'
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Своя запись
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {quickTab === 'cafe' ? (
              <div className="mt-4 space-y-4">
                <div className="relative rounded-xl overflow-hidden h-28 bg-stone-900">
                  {!cafeImgError ? (
                    <img
                      src={assetUrl('/src/assets/images/cafe_smart_bowl_1796903063505.jpg')}
                      alt="Лёгкий боул и чай в уютном кафе"
                      referrerPolicy="no-referrer"
                      onError={() => setCafeImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#1B1F1C] to-[#263025]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-4">
                    <p className="text-xs text-[#EFECE6]">
                      Не по рецепту — выбери похожее блюдо или запиши своими словами за 5 секунд
                    </p>
                  </div>
                </div>

                {/* Быстрая запись без КБЖУ */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { scale: 0.75, label: 'Малая 0.75×' },
                        { scale: 1, label: 'Обычная 1×' },
                        { scale: 1.35, label: 'Большая 1.35×' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.scale}
                        type="button"
                        onClick={() => {
                          playBambooTapSound();
                          setCafePortionScale(s.scale);
                        }}
                        className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium ${
                          cafePortionScale === s.scale
                            ? 'bg-stone-900 text-white dark:bg-[#EFECE6] dark:text-[#121412]'
                            : 'bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      setCafeFastMode((v) => !v);
                    }}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] border border-[#4B754A]/40 dark:border-[#85AD84]/40"
                  >
                    {cafeFastMode ? 'Выбрать из меню кафе' : 'Записать своими словами'}
                  </button>
                </div>

                {cafeFastMode ? (
                  <form onSubmit={handleLogCafeFast} className="space-y-3 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Просто напиши, что было в кафе, и примерные ккал — белки, жиры и углеводы я прикину автоматически:
                    </p>
                    <input
                      type="text"
                      required
                      placeholder="Например: Рамен с курицей и яйцом / Салат в кофейне"
                      value={cafeFastName}
                      onChange={(e) => setCafeFastName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-stone-500 dark:text-stone-400">Приём пищи</span>
                        <select
                          value={cafeFastMeal}
                          onChange={(e) => setCafeFastMeal(e.target.value as MealType)}
                          className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                        >
                          <option value="breakfast">Завтрак</option>
                          <option value="lunch">Обед</option>
                          <option value="dinner">Ужин</option>
                          <option value="snack">Перекус</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs text-stone-500 dark:text-stone-400">Примерно ккал</span>
                        <input
                          type="number"
                          min={30}
                          step={10}
                          value={cafeFastKcal}
                          onChange={(e) => setCafeFastKcal(Number(e.target.value) || 350)}
                          className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[44px] rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold"
                    >
                      Записать блюдо из кафе
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="relative">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={cafeSearch}
                        onChange={(e) => setCafeSearch(e.target.value)}
                        placeholder="Поиск (поке, роллы, том-ям, фо, бизнес-ланч, сырники)..."
                        className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                      />
                    </div>

                    <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
                      {filteredCafePresets.map((preset) => {
                        const kcal = Math.round(preset.calories * cafePortionScale);
                        const prot = Math.round(preset.protein * cafePortionScale);
                        return (
                          <div
                            key={preset.id}
                            className="rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] text-stone-500 dark:text-[#D4B98C]">
                                {preset.categoryLabel} · {Math.round(preset.grams * cafePortionScale)} г
                              </div>
                              <div className="text-sm font-medium text-[#1E211E] dark:text-[#EFECE6] leading-snug">
                                {preset.name}
                              </div>
                              <div className="mt-1 font-mono-num text-xs text-stone-500 dark:text-stone-400">
                                {kcal} ккал · Б {prot} г
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleLogCafePreset(preset)}
                              className="min-h-[38px] px-3.5 rounded-lg bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold shrink-0 hover:opacity-90"
                            >
                              Записать
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <form onSubmit={handleQuickAddSubmit} className="mt-4 space-y-3">
                <div className="grid grid-cols-4 gap-1.5">
                  {(Object.keys(MEAL_LABELS) as MealType[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setQuickForm({ ...quickForm, mealType: m })}
                      className={`min-h-[42px] rounded-xl text-xs font-medium transition-colors ${
                        quickForm.mealType === m
                          ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                          : 'bg-white dark:bg-[#121412] text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800'
                      }`}
                    >
                      {MEAL_LABELS[m]}
                    </button>
                  ))}
                </div>

                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Что съедено</span>
                  <input
                    type="text"
                    required
                    placeholder="Например: Суп том-ям домашний или яблоко"
                    value={quickForm.name}
                    onChange={(e) => setQuickForm({ ...quickForm, name: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Граммы</span>
                    <input
                      type="number"
                      min={1}
                      value={quickForm.grams}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, grams: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      В ложках / штуках
                    </span>
                    <input
                      type="text"
                      value={quickForm.householdMeasure}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, householdMeasure: e.target.value })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Ккал</span>
                    <input
                      type="number"
                      min={0}
                      value={quickForm.calories}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, calories: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Белок (г)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={quickForm.protein}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, protein: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Жиры (г)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={quickForm.fat}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, fat: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Насыщ. (г)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={quickForm.saturatedFat}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, saturatedFat: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Углеводы (г)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={quickForm.carbs}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, carbs: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">Клетчатка (г)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={quickForm.fiber}
                      onChange={(e) =>
                        setQuickForm({ ...quickForm, fiber: Number(e.target.value) || 0 })
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold hover:opacity-90"
                >
                  Добавить в дневник
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
