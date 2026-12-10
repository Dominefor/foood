export type ThemeMode = 'dark' | 'light';

export type ActiveTab = 'today' | 'recipes' | 'products' | 'workouts' | 'tips';

export type GoalMode = 'gentle_loss' | 'maintenance' | 'cholesterol_focus';

export type MacroCalcMode = 'per_kg' | 'manual';

export type NutrientId =
  | 'calories'
  | 'protein'
  | 'fat'
  | 'saturatedFat'
  | 'omega3'
  | 'carbs'
  | 'fiber'
  | 'sodium'
  | 'cholesterol';

export interface UserProfile {
  name: string;
  age: number;
  city: string;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  goalMode: GoalMode;
  macroCalcMode: MacroCalcMode;
  customDailyCalories?: number | null;
  proteinPerKg: number;
  fatPerKg: number;
  carbsPerKg: number;
  dailyCalories: number;
  proteinTargetG: number;
  fatTargetG: number;
  satFatLimitG: number;
  carbsTargetG: number;
  fiberTargetG: number;
  waterTargetMl: number;
  waterReminderIntervalMin: number;
  waterRemindersEnabled: boolean;
  soundEffectsEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  defaultTheme: ThemeMode;
  lastBackupAt: string | null;
  backupReminderDays: number;
}

export interface NutrientGuide {
  id: NutrientId;
  name: string;
  shortName: string;
  unit: string;
  dailyTargetText: string;
  whatItDoes: string;
  risks: string;
  combineWith: string;
  whyLimitOrAvoid: string;
  doseGramsAndSpoons: string;
}

export type CholesterolImpact = 'helpful' | 'neutral' | 'limit';

export type ProductCategory =
  | 'fish'
  | 'asian'
  | 'vegetables'
  | 'fruits_berries'
  | 'grains'
  | 'oils_sauces'
  | 'dairy_eggs'
  | 'poultry_meat'
  | 'nuts_seeds'
  | 'drinks_tea';

export interface MacroProfile {
  calories: number;
  protein: number;
  fat: number;
  saturatedFat: number;
  carbs: number;
  fiber: number;
  sodiumMg?: number;
  cholesterolMg?: number;
}

export interface StoreProduct {
  id: string;
  name: string;
  category: ProductCategory;
  pantryKey: string;
  cholesterolImpact: CholesterolImpact;
  cholesterolLabel: string;
  per100g: MacroProfile;
  householdPortion: {
    label: string;
    grams: number;
  };
  whatItIs: string;
  risks: string;
  combineWith: string;
  whyNotOrLimit: string;
  dailyDoseText: string;
  nutrientIds: NutrientId[];
}

export type RecipeCuisine = 'japanese' | 'chinese' | 'russian' | 'european';
export type RecipeCategory = 'breakfast' | 'lunch' | 'dinner' | 'soup' | 'snack';
export type RecipeDifficulty = 'simple' | 'medium' | 'complex';

export interface RecipeIngredient {
  name: string;
  grams: number;
  householdMeasure: string;
  pantryKey?: string;
  note?: string;
}

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  cuisine: RecipeCuisine;
  category: RecipeCategory;
  prepTimeMin: number;
  difficulty: RecipeDifficulty;
  servings: number;
  image?: string;
  lunchboxFriendly?: boolean;
  cornerStoreSimple?: boolean;
  cholesterolFriendly: boolean;
  cholesterolNote: string;
  perServing: MacroProfile;
  ingredients: RecipeIngredient[];
  steps: string[];
  chefTip: string;
  isCustom?: boolean;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface FoodEntry {
  id: string;
  date: string;
  mealType: MealType;
  name: string;
  recipeId?: string;
  grams: number;
  householdMeasure: string;
  calories: number;
  protein: number;
  fat: number;
  saturatedFat: number;
  carbs: number;
  fiber: number;
  sodiumMg: number;
  cholesterolMg: number;
  sourceType: 'recipe' | 'product' | 'manual' | 'cafe' | 'snack';
  createdAt: string;
}

export type MoodTag = 'light' | 'energetic' | 'cozy' | 'tired' | 'hungry';

export type TodaySectionId =
  | 'nutrients'
  | 'moodSnacks'
  | 'weightWins'
  | 'evening'
  | 'weekly'
  | 'planTip';

export interface DailyLog {
  date: string;
  entries: FoodEntry[];
  waterMl: number;
  completedWorkouts: string[];
  completedExercises: string[];
  moodTag?: MoodTag;
  moodNote?: string;
  gentleDayMode?: boolean;
  weightKg?: number;
  feelGoodWins?: string[];
  eveningGratitude?: string;
  eveningKitchenClosed?: boolean;
  eveningPromptKey?: string;
  eveningTeaDone?: boolean;
  eveningDigitalRestDone?: boolean;
}

export interface PlannedMealSlot {
  id: string;
  date: string;
  mealType: MealType;
  recipeId: string;
  servings: number;
  isLunchbox?: boolean;
  cooked?: boolean;
}

export type WorkoutCategory = 'warmup' | 'strength' | 'lymph' | 'evening' | 'antistress';

export interface ExerciseItem {
  id: string;
  name: string;
  durationSec: number;
  restSec: number;
  repsOrCue: string;
  technique: string;
  gentleModification: string;
}

export interface WorkoutPlan {
  id: string;
  title: string;
  subtitle: string;
  category: WorkoutCategory;
  durationMin: number;
  levelLabel: string;
  focus: string;
  image?: string;
  careNote: string;
  exercises: ExerciseItem[];
}

export type TipCategory =
  | 'cholesterol'
  | 'snacks'
  | 'burnout'
  | 'lunchbox'
  | 'nutrition'
  | 'cooking'
  | 'warmup'
  | 'weight';

export interface WellnessTip {
  id: string;
  category: TipCategory;
  title: string;
  summary: string;
  paragraphs: string[];
  practicalRule: string;
  seasonalNote?: string;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  profile: UserProfile;
  logs: Record<string, DailyLog>;
  favoriteRecipeIds: string[];
  customRecipes: Recipe[];
  pantrySelection: string[];
  mealPlan?: PlannedMealSlot[];
}
