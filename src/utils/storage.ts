import type {
  AppBackupPayload,
  DailyLog,
  GoalMode,
  MacroCalcMode,
  PlannedMealSlot,
  Recipe,
  ThemeMode,
  TodaySectionId,
  UserProfile,
} from '../types';

const KEYS = {
  PROFILE: 'midori_profile_v1',
  LOGS: 'midori_logs_v1',
  FAVORITES: 'midori_favorites_v1',
  CUSTOM_RECIPES: 'midori_custom_recipes_v1',
  PANTRY: 'midori_pantry_v1',
  MEAL_PLAN: 'midori_meal_plan_v1',
  SHOPPING_CHECKED: 'midori_shopping_checked_v1',
  THEME: 'midori_theme',
  BACKUP_SNOOZE_UNTIL: 'midori_backup_snooze_until_v1',
  TOUR_SEEN: 'midori_tour_seen_v1',
  TODAY_SECTIONS: 'midori_today_sections_v1',
};

export function loadTourSeen(): boolean {
  try {
    return localStorage.getItem(KEYS.TOUR_SEEN) === '1';
  } catch {
    return false;
  }
}

export function saveTourSeen(seen = true): void {
  try {
    localStorage.setItem(KEYS.TOUR_SEEN, seen ? '1' : '0');
  } catch {
    // ignore
  }
}

export function getDefaultTodaySections(): Record<TodaySectionId, boolean> {
  const hour = new Date().getHours();
  return {
    nutrients: false,
    moodSnacks: false,
    weightWins: false,
    evening: hour >= 19,
    weekly: false,
    planTip: false,
  };
}

export function loadTodaySections(): Record<TodaySectionId, boolean> {
  const defaults = getDefaultTodaySections();
  try {
    const raw = localStorage.getItem(KEYS.TODAY_SECTIONS);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function saveTodaySections(sections: Record<TodaySectionId, boolean>): void {
  try {
    localStorage.setItem(KEYS.TODAY_SECTIONS, JSON.stringify(sections));
  } catch {
    // ignore
  }
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getTodayKey(dt);
}

export function formatShortRuDate(dateKey: string): string {
  const today = getTodayKey();
  const tomorrow = addDaysToKey(today, 1);
  const afterTomorrow = addDaysToKey(today, 2);
  if (dateKey === today) return 'Сегодня';
  if (dateKey === tomorrow) return 'Завтра';
  if (dateKey === afterTomorrow) return 'Послезавтра';
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  });
}

export function calculateTargetsFromProfile(
  heightCm: number,
  weightKg: number,
  age: number,
  goalMode: GoalMode,
  options?: {
    macroCalcMode?: MacroCalcMode;
    proteinPerKg?: number;
    fatPerKg?: number;
    carbsPerKg?: number;
    customDailyCalories?: number | null;
  }
) {
  const calcMode = options?.macroCalcMode || 'per_kg';
  const proteinPerKg = options?.proteinPerKg ?? 1.35;
  const fatPerKg = options?.fatPerKg ?? 0.9;

  // Формула Миффлина-Сан Жеора для женщин с лёгкой домашней активностью (1.38)
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  const maintenance = Math.round(bmr * 1.38);

  const deficit =
    goalMode === 'gentle_loss' ? 200 : goalMode === 'cholesterol_focus' ? 150 : 0;

  const formulaCalories = Math.max(1200, Math.round((maintenance - deficit) / 10) * 10);

  const hasCustomKcal =
    typeof options?.customDailyCalories === 'number' &&
    Number.isFinite(options.customDailyCalories) &&
    options.customDailyCalories >= 1000 &&
    options.customDailyCalories <= 3500;

  const dailyCalories = hasCustomKcal
    ? Math.round(options.customDailyCalories! / 10) * 10
    : formulaCalories;

  const proteinTargetG = Math.round(weightKg * proteinPerKg);
  const fatTargetG = Math.round(weightKg * fatPerKg);
  const satFatLimitG = goalMode === 'cholesterol_focus' ? 14 : 16;

  const carbsPerKg =
    options?.carbsPerKg ??
    Math.max(
      1.2,
      Math.round(((dailyCalories - proteinTargetG * 4 - fatTargetG * 9) / 4 / weightKg) * 10) / 10
    );

  const carbsTargetG =
    calcMode === 'per_kg' && options?.carbsPerKg && !hasCustomKcal
      ? Math.round(weightKg * options.carbsPerKg)
      : Math.max(60, Math.round((dailyCalories - proteinTargetG * 4 - fatTargetG * 9) / 4));

  const computedCalories =
    calcMode === 'per_kg' && options?.carbsPerKg && !hasCustomKcal
      ? Math.round((proteinTargetG * 4 + fatTargetG * 9 + carbsTargetG * 4) / 10) * 10
      : dailyCalories;

  const fiberTargetG = goalMode === 'cholesterol_focus' ? 30 : 28;
  const waterTargetMl = Math.round((weightKg * 30) / 50) * 50;

  return {
    customDailyCalories: hasCustomKcal ? dailyCalories : null,
    proteinPerKg,
    fatPerKg,
    carbsPerKg,
    dailyCalories: computedCalories,
    proteinTargetG,
    fatTargetG,
    satFatLimitG,
    carbsTargetG,
    fiberTargetG,
    waterTargetMl,
  };
}

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Юлия',
  age: 42,
  city: 'Екатеринбург',
  heightCm: 162,
  currentWeightKg: 57,
  targetWeightKg: 54,
  goalMode: 'gentle_loss',
  macroCalcMode: 'per_kg',
  ...calculateTargetsFromProfile(162, 57, 42, 'gentle_loss', {
    macroCalcMode: 'per_kg',
    proteinPerKg: 1.35,
    fatPerKg: 0.9,
  }),
  waterReminderIntervalMin: 90,
  waterRemindersEnabled: true,
  soundEffectsEnabled: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '08:00',
  defaultTheme: 'dark',
  lastBackupAt: null,
  backupReminderDays: 7,
};

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) {
      return { ...DEFAULT_PROFILE, defaultTheme: loadTheme() };
    }
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    // Мягкая миграция старых шаблонных значений (170 см / 63 кг) на реальные параметры Юлии (162 см / 57 кг)
    if (parsed.heightCm === 170 && parsed.currentWeightKg === 63) {
      parsed.heightCm = 162;
      parsed.currentWeightKg = 57;
      parsed.targetWeightKg = 54;
      const recalculated = calculateTargetsFromProfile(
        162,
        57,
        parsed.age || 42,
        parsed.goalMode || 'gentle_loss',
        {
          macroCalcMode: parsed.macroCalcMode || 'per_kg',
          proteinPerKg: parsed.proteinPerKg ?? 1.35,
          fatPerKg: parsed.fatPerKg ?? 0.9,
        }
      );
      Object.assign(parsed, recalculated);
      const migrated = { ...DEFAULT_PROFILE, ...parsed };
      saveProfile(migrated);
      return migrated;
    }
    return {
      ...DEFAULT_PROFILE,
      defaultTheme: parsed.defaultTheme || loadTheme(),
      ...parsed,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadLogs(): Record<string, DailyLog> {
  try {
    const raw = localStorage.getItem(KEYS.LOGS);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function saveLogs(logs: Record<string, DailyLog>): void {
  try {
    localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
  } catch {
    // ignore
  }
}

export function getEmptyLog(date: string): DailyLog {
  return {
    date,
    entries: [],
    waterMl: 0,
    completedWorkouts: [],
    completedExercises: [],
  };
}

export function loadFavoriteIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.FAVORITES);
    return raw ? JSON.parse(raw) : ['jp-salmon-miso-bowl', 'cn-braised-tofu-bokchoy', 'ru-buckwheat-turkey-mushrooms'];
  } catch {
    return [];
  }
}

export function saveFavoriteIds(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.FAVORITES, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadCustomRecipes(): Recipe[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_RECIPES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomRecipes(recipes: Recipe[]): void {
  try {
    localStorage.setItem(KEYS.CUSTOM_RECIPES, JSON.stringify(recipes));
  } catch {
    // ignore
  }
}

export function loadPantrySelection(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.PANTRY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePantrySelection(keys: string[]): void {
  try {
    localStorage.setItem(KEYS.PANTRY, JSON.stringify(keys));
  } catch {
    // ignore
  }
}

export function loadMealPlan(): PlannedMealSlot[] {
  try {
    const raw = localStorage.getItem(KEYS.MEAL_PLAN);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMealPlan(slots: PlannedMealSlot[]): void {
  try {
    localStorage.setItem(KEYS.MEAL_PLAN, JSON.stringify(slots));
  } catch {
    // ignore
  }
}

export function loadShoppingChecked(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.SHOPPING_CHECKED);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveShoppingChecked(items: string[]): void {
  try {
    localStorage.setItem(KEYS.SHOPPING_CHECKED, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEYS.THEME);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyThemeClass(theme: ThemeMode): void {
  try {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#121412' : '#F7F4EE');
    }
  } catch {
    // ignore
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
    applyThemeClass(theme);
  } catch {
    // ignore
  }
}

const SESSION_THEME_KEY = 'midori_session_theme_v1';

export function loadSessionTheme(): ThemeMode | null {
  try {
    const raw = sessionStorage.getItem(SESSION_THEME_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveSessionTheme(theme: ThemeMode | null): void {
  try {
    if (!theme) {
      sessionStorage.removeItem(SESSION_THEME_KEY);
    } else {
      sessionStorage.setItem(SESSION_THEME_KEY, theme);
    }
  } catch {
    // ignore
  }
}

export function getBackupSnoozeUntil(): number {
  try {
    const raw = localStorage.getItem(KEYS.BACKUP_SNOOZE_UNTIL);
    return raw ? Number(raw) : 0;
  } catch {
    return 0;
  }
}

export function snoozeBackupReminder(hours = 48): void {
  try {
    const until = Date.now() + hours * 3600 * 1000;
    localStorage.setItem(KEYS.BACKUP_SNOOZE_UNTIL, String(until));
  } catch {
    // ignore
  }
}

export function shouldShowBackupReminder(
  profile: UserProfile,
  logs: Record<string, DailyLog>,
  customRecipesCount: number
): boolean {
  const snoozeUntil = getBackupSnoozeUntil();
  if (Date.now() < snoozeUntil) return false;

  const logDays = Object.values(logs);
  const totalEntries = logDays.reduce((acc, d) => acc + d.entries.length, 0);
  const totalWorkouts = logDays.reduce((acc, d) => acc + d.completedWorkouts.length, 0);
  const hasMeaningfulData = totalEntries >= 2 || totalWorkouts >= 1 || customRecipesCount >= 1;

  if (!hasMeaningfulData) return false;

  if (!profile.lastBackupAt) {
    return totalEntries >= 3 || customRecipesCount >= 1 || logDays.length >= 2;
  }

  const last = new Date(profile.lastBackupAt).getTime();
  if (Number.isNaN(last)) return true;
  const diffDays = (Date.now() - last) / (1000 * 60 * 60 * 24);
  return diffDays >= (profile.backupReminderDays || 7);
}

export function buildBackupPayload(
  profile: UserProfile,
  logs: Record<string, DailyLog>,
  favoriteRecipeIds: string[],
  customRecipes: Recipe[],
  pantrySelection: string[],
  mealPlan: PlannedMealSlot[]
): AppBackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    profile,
    logs,
    favoriteRecipeIds,
    customRecipes,
    pantrySelection,
    mealPlan,
  };
}

export function parseBackupPayload(jsonText: string): AppBackupPayload {
  const parsed = JSON.parse(jsonText) as Partial<AppBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.profile || !parsed.logs) {
    throw new Error('Файл не похож на резервную копию «Ю-Баланс».');
  }
  return {
    version: parsed.version || 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    profile: { ...DEFAULT_PROFILE, ...parsed.profile },
    logs: parsed.logs,
    favoriteRecipeIds: Array.isArray(parsed.favoriteRecipeIds) ? parsed.favoriteRecipeIds : [],
    customRecipes: Array.isArray(parsed.customRecipes) ? parsed.customRecipes : [],
    pantrySelection: Array.isArray(parsed.pantrySelection) ? parsed.pantrySelection : [],
    mealPlan: Array.isArray(parsed.mealPlan) ? parsed.mealPlan : [],
  };
}
