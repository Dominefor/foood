import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  CalendarDays,
  Compass,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AppTourModal } from './components/AppTourModal';
import { GentleBreathingModal } from './components/GentleBreathingModal';
import { NotesExportModal } from './components/NotesExportModal';
import { NutrientSheet } from './components/NutrientSheet';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { ProductsView } from './components/ProductsView';
import { ProfileAndBackupModal } from './components/ProfileAndBackupModal';
import { RecipesView } from './components/RecipesView';
import { TipsView } from './components/TipsView';
import { TodayView } from './components/TodayView';
import { WorkoutsView } from './components/WorkoutsView';
import { BUILTIN_RECIPES } from './data/recipes';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  ActiveTab,
  DailyLog,
  FoodEntry,
  MealType,
  MoodTag,
  NutrientId,
  PlannedMealSlot,
  Recipe,
  ThemeMode,
  UserProfile,
} from './types';
import { downloadTextFile } from './utils/notesExport';
import { applyPwaUpdate, subscribePwaUpdate } from './utils/pwaUpdate';
import { playBambooTapSound, setGlobalSoundEnabled } from './utils/sounds';
import { WORKOUT_TOASTS, pickRandomFrom } from './data/warmMessages';
import {
  applyThemeClass,
  buildBackupPayload,
  getEmptyLog,
  getTodayKey,
  loadCustomRecipes,
  loadFavoriteIds,
  loadLogs,
  loadMealPlan,
  loadPantrySelection,
  loadProfile,
  loadSessionTheme,
  loadShoppingChecked,
  loadTourSeen,
  parseBackupPayload,
  saveCustomRecipes,
  saveFavoriteIds,
  saveLogs,
  saveMealPlan,
  savePantrySelection,
  saveProfile,
  saveSessionTheme,
  saveShoppingChecked,
  saveTheme,
  saveTourSeen,
  shouldShowBackupReminder,
  snoozeBackupReminder,
} from './utils/storage';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Сегодня', icon: CalendarDays },
  { id: 'recipes', label: 'Рецепты', icon: UtensilsCrossed },
  { id: 'products', label: 'Продукты', icon: BookOpen },
  { id: 'workouts', label: 'Движение', icon: Activity },
  { id: 'tips', label: 'Советы', icon: Compass },
];

function isInsideQuietHours(startHHMM: string, endHHMM: string): boolean {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  if (start > end) {
    return mins >= start || mins < end;
  }
  return mins >= start && mins < end;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [recipesMode, setRecipesMode] = useState<'catalog' | 'planner'>('catalog');
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [theme, setTheme] = useState<ThemeMode>(
    () => loadSessionTheme() || loadProfile().defaultTheme
  );
  const [logs, setLogs] = useState<Record<string, DailyLog>>(() => loadLogs());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteIds());
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>(() => loadCustomRecipes());
  const [pantrySelection, setPantrySelection] = useState<string[]>(() => loadPantrySelection());
  const [mealPlan, setMealPlan] = useState<PlannedMealSlot[]>(() => loadMealPlan());
  const [shoppingChecked, setShoppingChecked] = useState<string[]>(() => loadShoppingChecked());

  const [inspectedNutrient, setInspectedNutrient] = useState<{
    id: NutrientId;
    current?: number;
    target?: number;
  } | null>(null);
  const [notesExport, setNotesExport] = useState<{
    title: string;
    content: string;
    filename: string;
  } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState<boolean>(() => !loadTourSeen());
  const [breathingOpen, setBreathingOpen] = useState(false);

  const [lastWaterTick, setLastWaterTick] = useState<number>(() => Date.now());
  const [waterReminderDue, setWaterReminderDue] = useState(false);
  const [backupReminderTick, setBackupReminderTick] = useState(0);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(false);
  const [pwaBannerDismissed, setPwaBannerDismissed] = useState(false);
  const [warmToast, setWarmToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const { isInstalled } = usePWAInstall();

  const showWarmToast = useCallback((msg: string) => {
    setWarmToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setWarmToast(null);
    }, 3800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    return subscribePwaUpdate((available) => {
      setPwaUpdateReady(available);
      if (available) {
        setPwaBannerDismissed(false);
      }
    });
  }, []);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  useEffect(() => {
    setGlobalSoundEnabled(profile.soundEffectsEnabled);
  }, [profile.soundEffectsEnabled]);

  useEffect(() => {
    if (!profile.waterRemindersEnabled) {
      setWaterReminderDue(false);
      return;
    }

    const intervalMs = profile.waterReminderIntervalMin * 60 * 1000;
    const checker = window.setInterval(() => {
      if (isInsideQuietHours(profile.quietHoursStart, profile.quietHoursEnd)) {
        return;
      }
      if (Date.now() - lastWaterTick >= intervalMs && !waterReminderDue) {
        setWaterReminderDue(true);
        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Ю-Баланс · глоток воды', {
              body: 'Юля, время выпить немного тёплой воды для лёгкости и обмена веществ.',
            });
          } catch {
            // ignore notification errors
          }
        }
      }
    }, 30_000);

    return () => window.clearInterval(checker);
  }, [
    profile.waterRemindersEnabled,
    profile.waterReminderIntervalMin,
    profile.quietHoursStart,
    profile.quietHoursEnd,
    lastWaterTick,
    waterReminderDue,
  ]);

  const currentLog = useMemo(
    () => logs[selectedDate] || getEmptyLog(selectedDate),
    [logs, selectedDate]
  );

  const allRecipes = useMemo(
    () => [...customRecipes, ...BUILTIN_RECIPES],
    [customRecipes]
  );

  const recipesById = useMemo(() => {
    const map: Record<string, Recipe> = {};
    allRecipes.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [allRecipes]);

  const loggedTodayRecipeIds = useMemo(() => {
    const ids: string[] = [];
    currentLog.entries.forEach((e) => {
      if (e.recipeId) {
        ids.push(e.recipeId);
      } else if (e.sourceType === 'recipe') {
        const matched = allRecipes.find((r) => r.title === e.name);
        if (matched) ids.push(matched.id);
      }
    });
    return Array.from(new Set(ids));
  }, [currentLog.entries, allRecipes]);

  const todayPlanSlots = useMemo(
    () => mealPlan.filter((s) => s.date === selectedDate),
    [mealPlan, selectedDate]
  );

  const showBackupReminder = useMemo(
    () => shouldShowBackupReminder(profile, logs, customRecipes.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile, logs, customRecipes.length, backupReminderTick]
  );

  const updateCurrentLog = (updater: (prev: DailyLog) => DailyLog) => {
    setLogs((prev) => {
      const base = prev[selectedDate] || getEmptyLog(selectedDate);
      const next = { ...prev, [selectedDate]: updater(base) };
      saveLogs(next);
      return next;
    });
  };

  const handleAddWater = (deltaMl: number) => {
    updateCurrentLog((prev) => ({
      ...prev,
      waterMl: Math.max(0, prev.waterMl + deltaMl),
    }));
    if (deltaMl > 0) {
      setLastWaterTick(Date.now());
      setWaterReminderDue(false);
    }
  };

  const handleSetMood = (mood: MoodTag) => {
    updateCurrentLog((prev) => ({
      ...prev,
      moodTag: mood,
    }));
  };

  const handleToggleGentleDay = () => {
    updateCurrentLog((prev) => ({
      ...prev,
      gentleDayMode: !prev.gentleDayMode,
    }));
  };

  const handleSetWeight = (weightKg: number | undefined) => {
    updateCurrentLog((prev) => ({
      ...prev,
      weightKg,
    }));
  };

  const handleToggleFeelGoodWin = (winId: string) => {
    updateCurrentLog((prev) => {
      const current = prev.feelGoodWins || [];
      const next = current.includes(winId)
        ? current.filter((id) => id !== winId)
        : [...current, winId];
      return {
        ...prev,
        feelGoodWins: next,
      };
    });
  };

  const handleUpdateEveningRitual = (patch: {
    eveningGratitude?: string;
    eveningKitchenClosed?: boolean;
    eveningPromptKey?: string;
    eveningTeaDone?: boolean;
    eveningDigitalRestDone?: boolean;
  }) => {
    updateCurrentLog((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  const handleCloseTour = () => {
    saveTourSeen();
    setTourOpen(false);
  };

  const handleAddFoodEntry = (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => {
    const newEntry: FoodEntry = {
      ...entry,
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setLogs((prev) => {
      const targetDate = entry.date;
      const base = prev[targetDate] || getEmptyLog(targetDate);
      const next = {
        ...prev,
        [targetDate]: {
          ...base,
          entries: [newEntry, ...base.entries],
        },
      };
      saveLogs(next);
      return next;
    });
  };

  const handleRemoveFoodEntry = (entryId: string) => {
    updateCurrentLog((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entryId),
    }));
  };

  const handleToggleFavorite = (recipeId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(recipeId)
        ? prev.filter((id) => id !== recipeId)
        : [...prev, recipeId];
      saveFavoriteIds(next);
      return next;
    });
  };

  const handleTogglePantryKey = (key: string) => {
    setPantrySelection((prev) => {
      const next = prev.includes(key)
        ? prev.filter((k) => k !== key)
        : [...prev, key];
      savePantrySelection(next);
      return next;
    });
  };

  const handleClearPantry = () => {
    setPantrySelection([]);
    savePantrySelection([]);
  };

  const handleAddCustomRecipe = (recipe: Recipe) => {
    setCustomRecipes((prev) => {
      const next = [recipe, ...prev];
      saveCustomRecipes(next);
      return next;
    });
    setFavoriteIds((prev) => {
      const next = prev.includes(recipe.id) ? prev : [recipe.id, ...prev];
      saveFavoriteIds(next);
      return next;
    });
  };

  const handleDeleteCustomRecipe = (recipeId: string) => {
    setCustomRecipes((prev) => {
      const next = prev.filter((r) => r.id !== recipeId);
      saveCustomRecipes(next);
      return next;
    });
  };

  const handleUpdateMealPlan = (next: PlannedMealSlot[]) => {
    setMealPlan(next);
    saveMealPlan(next);
  };

  const handleAddRecipeToPlan = (
    recipe: Recipe,
    dateKey: string,
    mealType: MealType,
    servings: number,
    isLunchbox: boolean
  ) => {
    setMealPlan((prev) => {
      const filtered = prev.filter(
        (s) => !(s.date === dateKey && s.mealType === mealType)
      );
      const nextSlot: PlannedMealSlot = {
        id: `plan-${dateKey}-${mealType}-${Date.now()}`,
        date: dateKey,
        mealType,
        recipeId: recipe.id,
        servings,
        isLunchbox,
      };
      const next = [...filtered, nextSlot];
      saveMealPlan(next);
      return next;
    });
  };

  const handleToggleShoppingItem = (key: string) => {
    setShoppingChecked((prev) => {
      const next = prev.includes(key)
        ? prev.filter((k) => k !== key)
        : [...prev, key];
      saveShoppingChecked(next);
      return next;
    });
  };

  const handleClearShoppingChecked = () => {
    setShoppingChecked([]);
    saveShoppingChecked([]);
  };

  const handleLogPlannedSlot = (slot: PlannedMealSlot, recipe: Recipe) => {
    const totalGrams = recipe.ingredients.reduce((acc, i) => acc + i.grams, 0) || 280;
    handleAddFoodEntry({
      date: slot.date,
      mealType: slot.mealType,
      name: recipe.title,
      recipeId: recipe.id,
      grams: Math.round(totalGrams / (recipe.servings || 1)),
      householdMeasure: '1 порция',
      calories: recipe.perServing.calories,
      protein: recipe.perServing.protein,
      fat: recipe.perServing.fat,
      saturatedFat: recipe.perServing.saturatedFat,
      carbs: recipe.perServing.carbs,
      fiber: recipe.perServing.fiber,
      sodiumMg: recipe.perServing.sodiumMg || 450,
      cholesterolMg: recipe.perServing.cholesterolMg || 40,
      sourceType: 'recipe',
    });
    handleUpdateMealPlan(
      mealPlan.map((s) => (s.id === slot.id ? { ...s, cooked: true } : s))
    );
  };

  const handleCompleteWorkout = (workoutId: string) => {
    const alreadyDone = currentLog.completedWorkouts.includes(workoutId);
    updateCurrentLog((prev) => ({
      ...prev,
      completedWorkouts: prev.completedWorkouts.includes(workoutId)
        ? prev.completedWorkouts
        : [...prev.completedWorkouts, workoutId],
    }));
    if (!alreadyDone) {
      showWarmToast(pickRandomFrom(WORKOUT_TOASTS));
    }
  };

  const handleToggleExercise = (exerciseId: string) => {
    updateCurrentLog((prev) => ({
      ...prev,
      completedExercises: prev.completedExercises.includes(exerciseId)
        ? prev.completedExercises.filter((id) => id !== exerciseId)
        : [...prev.completedExercises, exerciseId],
    }));
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const handleQuickToggleTheme = () => {
    playBambooTapSound();
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      saveSessionTheme(next);
      return next;
    });
  };

  const handleSelectDefaultTheme = (nextDefault: ThemeMode) => {
    saveSessionTheme(null);
    saveTheme(nextDefault);
    setTheme(nextDefault);
  };

  const handleExportBackup = () => {
    const nowIso = new Date().toISOString();
    const updatedProfile = { ...profile, lastBackupAt: nowIso };
    setProfile(updatedProfile);
    saveProfile(updatedProfile);

    const payload = buildBackupPayload(
      updatedProfile,
      logs,
      favoriteIds,
      customRecipes,
      pantrySelection,
      mealPlan
    );
    const filename = `midori-backup-${getTodayKey()}.json`;
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json');
    setBackupReminderTick((t) => t + 1);
  };

  const handleImportBackup = (jsonText: string) => {
    const payload = parseBackupPayload(jsonText);
    setProfile(payload.profile);
    saveProfile(payload.profile);
    setLogs(payload.logs);
    saveLogs(payload.logs);
    setFavoriteIds(payload.favoriteRecipeIds);
    saveFavoriteIds(payload.favoriteRecipeIds);
    setCustomRecipes(payload.customRecipes);
    saveCustomRecipes(payload.customRecipes);
    setPantrySelection(payload.pantrySelection);
    savePantrySelection(payload.pantrySelection);
    if (payload.mealPlan) {
      setMealPlan(payload.mealPlan);
      saveMealPlan(payload.mealPlan);
    }
    setBackupReminderTick((t) => t + 1);
  };

  const handleSnoozeBackup = () => {
    snoozeBackupReminder(48);
    setBackupReminderTick((t) => t + 1);
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1E211E] dark:bg-[#121412] dark:text-[#EFECE6] transition-colors">
      {/* Компактная 3-зонная шапка */}
      <header className="sticky top-0 z-30 h-14 pt-safe bg-[#F7F4EE]/90 dark:bg-[#121412]/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800/80">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="flex items-center gap-2 group text-left shrink-0"
          >
            <span className="font-display text-2xl font-semibold tracking-tight text-[#1E211E] dark:text-[#EFECE6] whitespace-nowrap">
              Ю-Баланс
            </span>
            <span
              title="裕 — душевный покой и изобилие · 湯 — согревающее тепло · 夢 — мечта"
              className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-serif font-medium bg-[#9A7B4F]/10 dark:bg-[#D4B98C]/15 text-[#9A7B4F] dark:text-[#D4B98C] border border-[#9A7B4F]/25 dark:border-[#D4B98C]/30 tracking-wider"
            >
              裕 · 湯
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#4B754A] dark:text-[#85AD84] border-[#4B754A] dark:border-[#85AD84]'
                      : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-[#1E211E] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickToggleTheme}
              aria-label={
                theme === 'dark' ? 'Включить дневную тему' : 'Включить ночную тему'
              }
              title={theme === 'dark' ? 'Дневная тема' : 'Ночная тема'}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-stone-300 dark:border-stone-700 text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 inline-flex items-center justify-center shrink-0 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#D4B98C]" />
              ) : (
                <Moon className="w-4 h-4 text-[#4B754A]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#4B754A] dark:text-[#85AD84]" />
              <span>Профиль</span>
            </button>
          </div>
        </div>
      </header>

      {/* Основной контент */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {pwaUpdateReady && !pwaBannerDismissed && (
          <div className="mb-5 rounded-2xl border border-[#4B754A]/35 dark:border-[#85AD84]/40 bg-[#4B754A]/8 dark:bg-[#85AD84]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <RefreshCw className="w-5 h-5 text-[#4B754A] dark:text-[#85AD84] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Вышло обновление «Ю-Баланс»
                </p>
                <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
                  Нажми «Обновить», чтобы загрузить свежую версию. Дневник, рецепты и настройки сохранятся.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  applyPwaUpdate();
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Обновить
              </button>
              <button
                type="button"
                onClick={() => setPwaBannerDismissed(true)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800 whitespace-nowrap"
              >
                Позже
              </button>
            </div>
          </div>
        )}

        {activeTab === 'today' && (
          <div className="space-y-6">
            <TodayView
              profile={profile}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              log={currentLog}
              logs={logs}
              recipesCount={allRecipes.length}
              todayPlanSlots={todayPlanSlots}
              recipesById={recipesById}
              onAddWater={handleAddWater}
              onAddFoodEntry={handleAddFoodEntry}
              onRemoveFoodEntry={handleRemoveFoodEntry}
              onSetMood={handleSetMood}
              onToggleGentleDay={handleToggleGentleDay}
              onSetWeight={handleSetWeight}
              onToggleFeelGoodWin={handleToggleFeelGoodWin}
              onUpdateEveningRitual={handleUpdateEveningRitual}
              onLogPlannedSlot={handleLogPlannedSlot}
              onInspectNutrient={(id, current, target) =>
                setInspectedNutrient({ id, current, target })
              }
              onExportToNotes={(title, content, filename) =>
                setNotesExport({ title, content, filename })
              }
              onGoToTab={(tab, openPlanner) => {
                if (tab === 'recipes') {
                  setRecipesMode(openPlanner ? 'planner' : 'catalog');
                }
                setActiveTab(tab);
              }}
              onOpenTour={() => setTourOpen(true)}
              onOpenBreathing={() => setBreathingOpen(true)}
              waterReminderDue={waterReminderDue}
              onDismissWaterReminder={() => {
                setWaterReminderDue(false);
                setLastWaterTick(Date.now());
              }}
              showBackupReminder={showBackupReminder}
              onBackupNow={handleExportBackup}
              onSnoozeBackup={handleSnoozeBackup}
              onShowWarmToast={showWarmToast}
            />

            {!isInstalled && (
              <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                    Поставь «Ю-Баланс» на экран «Домой» iPhone
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                    Чтобы открывать свой дневник, рецепты и список покупок с иконки как обычное приложение — и без интернета.
                  </p>
                </div>
                <PWAInstallButton />
              </section>
            )}
          </div>
        )}

        {activeTab === 'recipes' && (
          <RecipesView
            recipes={allRecipes}
            profile={profile}
            favoriteIds={favoriteIds}
            pantrySelection={pantrySelection}
            selectedDate={selectedDate}
            loggedTodayRecipeIds={loggedTodayRecipeIds}
            mealPlan={mealPlan}
            shoppingChecked={shoppingChecked}
            recipesMode={recipesMode}
            onChangeRecipesMode={setRecipesMode}
            onToggleFavorite={handleToggleFavorite}
            onTogglePantryKey={handleTogglePantryKey}
            onClearPantry={handleClearPantry}
            onAddCustomRecipe={handleAddCustomRecipe}
            onDeleteCustomRecipe={handleDeleteCustomRecipe}
            onLogRecipe={handleAddFoodEntry}
            onUpdateMealPlan={handleUpdateMealPlan}
            onAddRecipeToPlan={handleAddRecipeToPlan}
            onToggleShoppingItem={handleToggleShoppingItem}
            onClearShoppingChecked={handleClearShoppingChecked}
            onLogPlannedSlot={handleLogPlannedSlot}
            onExportToNotes={(title, content, filename) =>
              setNotesExport({ title, content, filename })
            }
          />
        )}

        {activeTab === 'products' && (
          <ProductsView
            selectedDate={selectedDate}
            onLogProduct={handleAddFoodEntry}
            onInspectNutrient={(id) => setInspectedNutrient({ id })}
            onExportToNotes={(title, content, filename) =>
              setNotesExport({ title, content, filename })
            }
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsView
            log={currentLog}
            onCompleteWorkout={handleCompleteWorkout}
            onToggleExercise={handleToggleExercise}
            onExportToNotes={(title, content, filename) =>
              setNotesExport({ title, content, filename })
            }
          />
        )}

        {activeTab === 'tips' && (
          <TipsView
            onExportToNotes={(title, content, filename) =>
              setNotesExport({ title, content, filename })
            }
          />
        )}
      </main>

      {/* Нижняя панель навигации на мобильном */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F7F4EE]/95 dark:bg-[#121412]/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 pb-safe">
        <div className="grid grid-cols-5 items-center h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center px-1 transition-colors ${
                  active
                    ? 'text-[#4B754A] dark:text-[#85AD84]'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight mt-1 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Шторки и модалы */}
      <NutrientSheet
        nutrientId={inspectedNutrient?.id || null}
        currentValue={inspectedNutrient?.current}
        targetValue={inspectedNutrient?.target}
        onClose={() => setInspectedNutrient(null)}
      />

      {notesExport && (
        <NotesExportModal
          title={notesExport.title}
          content={notesExport.content}
          filename={notesExport.filename}
          onClose={() => setNotesExport(null)}
        />
      )}

      <ProfileAndBackupModal
        isOpen={profileOpen}
        profile={profile}
        onSelectDefaultTheme={handleSelectDefaultTheme}
        onUpdateProfile={handleUpdateProfile}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onOpenTour={() => {
          setProfileOpen(false);
          setTourOpen(true);
        }}
        onClose={() => setProfileOpen(false)}
      />

      <AppTourModal isOpen={tourOpen} onClose={handleCloseTour} />

      <GentleBreathingModal
        isOpen={breathingOpen}
        onClose={() => setBreathingOpen(false)}
      />

      <OfflineIndicator />

      {warmToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#4B754A]/45 dark:border-[#85AD84]/50 bg-[#F7F4EE]/95 dark:bg-[#1E241F]/95 backdrop-blur-md px-4 py-3 shadow-xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84] shrink-0" />
            <span className="text-xs sm:text-sm font-medium text-[#1E211E] dark:text-[#EFECE6] leading-snug">
              {warmToast}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setWarmToast(null)}
            aria-label="Скрыть сообщение"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
