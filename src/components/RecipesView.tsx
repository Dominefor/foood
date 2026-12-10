import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  Check,
  ChevronDown,
  Heart,
  Pause,
  Play,
  Plus,
  Refrigerator,
  RotateCcw,
  Search,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Timer,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { PANTRY_OPTIONS } from '../data/recipes';
import { RECIPE_LOGGED_TOASTS, pickRandomFrom } from '../data/warmMessages';
import type {
  FoodEntry,
  MealType,
  PlannedMealSlot,
  Recipe,
  RecipeCategory,
  RecipeCuisine,
  RecipeDifficulty,
  RecipeIngredient,
  UserProfile,
} from '../types';
import { formatRecipeForAppleNotes } from '../utils/notesExport';
import { getPortionsLabelRu, scaleHouseholdMeasure } from '../utils/recipeMeasures';
import { playBambooTapSound, playZenBellSound } from '../utils/sounds';
import { addDaysToKey } from '../utils/storage';
import { MealPlannerPanel } from './MealPlannerPanel';
import { RecipeCoverVisual } from './RecipeCoverVisual';

interface RecipesViewProps {
  recipes: Recipe[];
  profile: UserProfile;
  favoriteIds: string[];
  pantrySelection: string[];
  selectedDate: string;
  loggedTodayRecipeIds: string[];
  mealPlan: PlannedMealSlot[];
  shoppingChecked: string[];
  recipesMode: 'catalog' | 'planner';
  onChangeRecipesMode: (mode: 'catalog' | 'planner') => void;
  onToggleFavorite: (recipeId: string) => void;
  onTogglePantryKey: (key: string) => void;
  onClearPantry: () => void;
  onAddCustomRecipe: (recipe: Recipe) => void;
  onDeleteCustomRecipe: (recipeId: string) => void;
  onLogRecipe: (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => void;
  onUpdateMealPlan: (next: PlannedMealSlot[]) => void;
  onAddRecipeToPlan: (recipe: Recipe, dateKey: string, mealType: MealType, servings: number, isLunchbox: boolean) => void;
  onToggleShoppingItem: (key: string) => void;
  onClearShoppingChecked: () => void;
  onLogPlannedSlot: (slot: PlannedMealSlot, recipe: Recipe) => void;
  onExportToNotes: (title: string, content: string, filename: string) => void;
}

const CUISINE_LABELS: Record<RecipeCuisine | 'all', string> = {
  all: 'Все кухни',
  japanese: 'Японская',
  chinese: 'Китайская',
  russian: 'Русская',
  european: 'Европейская',
};

const DIFFICULTY_LABELS: Record<RecipeDifficulty, string> = {
  simple: 'Простой',
  medium: 'Средний',
  complex: 'Особый',
};

type MoodEnergyFilter =
  | 'all'
  | 'low_energy'
  | 'warm_cozy'
  | 'light_dinner'
  | 'lunchbox'
  | 'weekend_chef';

const MOOD_ENERGY_OPTIONS: { id: MoodEnergyFilter; label: string }[] = [
  { id: 'all', label: 'Все блюда' },
  { id: 'low_energy', label: 'Сил нет · 5–10 мин' },
  { id: 'warm_cozy', label: 'Хочу согреться' },
  { id: 'light_dinner', label: 'Лёгкий ужин' },
  { id: 'lunchbox', label: 'В контейнер на завтра' },
  { id: 'weekend_chef', label: 'На весь вкус' },
];

function formatTimerClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RecipesView: React.FC<RecipesViewProps> = ({
  recipes,
  profile,
  favoriteIds,
  pantrySelection,
  selectedDate,
  loggedTodayRecipeIds,
  mealPlan,
  shoppingChecked,
  recipesMode,
  onChangeRecipesMode,
  onToggleFavorite,
  onTogglePantryKey,
  onClearPantry,
  onAddCustomRecipe,
  onDeleteCustomRecipe,
  onLogRecipe,
  onUpdateMealPlan,
  onAddRecipeToPlan,
  onToggleShoppingItem,
  onClearShoppingChecked,
  onLogPlannedSlot,
  onExportToNotes,
}) => {
  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodEnergyFilter>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [cuisineFilter, setCuisineFilter] = useState<RecipeCuisine | 'all'>('all');
  const [timeFilter, setTimeFilter] = useState<'all' | 'fast' | 'medium' | 'slow' | 'fav'>('all');
  const [lunchboxOnly, setLunchboxOnly] = useState(false);
  const [cornerStoreOnly, setCornerStoreOnly] = useState(false);
  const [showPantryPanel, setShowPantryPanel] = useState(false);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [portionScale, setPortionScale] = useState(1);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  // Кухонный таймер внутри рецепта
  const [kitchenTimerSec, setKitchenTimerSec] = useState(0);
  const [kitchenTimerRunning, setKitchenTimerRunning] = useState(false);
  const [kitchenTimerDone, setKitchenTimerDone] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [logMealType, setLogMealType] = useState<MealType>('lunch');
  const [loggedToast, setLoggedToast] = useState<string | null>(null);

  // Поля формы своего рецепта
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCuisine, setNewCuisine] = useState<RecipeCuisine>('japanese');
  const [newCategory, setNewCategory] = useState<RecipeCategory>('lunch');
  const [newTime, setNewTime] = useState(20);
  const [newDifficulty, setNewDifficulty] = useState<RecipeDifficulty>('simple');
  const [newLunchboxFriendly, setNewLunchboxFriendly] = useState(true);
  const [newCholesterolNote, setNewCholesterolNote] = useState(
    'Без лишнего масла и с заботой о сосудах'
  );
  const [newCalories, setNewCalories] = useState(350);
  const [newProtein, setNewProtein] = useState(24);
  const [newFat, setNewFat] = useState(10);
  const [newSatFat, setNewSatFat] = useState(1.8);
  const [newCarbs, setNewCarbs] = useState(36);
  const [newFiber, setNewFiber] = useState(5);
  const [newIngredients, setNewIngredients] = useState<RecipeIngredient[]>([
    { name: '', grams: 120, householdMeasure: '4 ст. л.' },
  ]);
  const [newStepsText, setNewStepsText] = useState('');

  // Тиканье кухонного таймера
  useEffect(() => {
    if (!kitchenTimerRunning || kitchenTimerSec <= 0) return;
    const id = window.setInterval(() => {
      setKitchenTimerSec((prev) => {
        if (prev <= 1) {
          setKitchenTimerRunning(false);
          setKitchenTimerDone(true);
          playZenBellSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [kitchenTimerRunning, kitchenTimerSec]);

  const openRecipeModal = (recipe: Recipe) => {
    playBambooTapSound();
    setActiveRecipe(recipe);
    setPortionScale(1);
    setCheckedIngredients({});
    setCheckedSteps({});
    setLoggedToast(null);
    setKitchenTimerDone(false);
    setKitchenTimerRunning(false);
    setKitchenTimerSec(0);
    if (recipe.category === 'breakfast') setLogMealType('breakfast');
    else if (recipe.category === 'dinner') setLogMealType('dinner');
    else if (recipe.category === 'snack') setLogMealType('snack');
    else setLogMealType('lunch');
  };

  const recipeMatches = useMemo(() => {
    return recipes
      .map((r) => {
        const keyIngredients = r.ingredients.filter((i) => i.pantryKey);
        const matched = keyIngredients.filter((i) =>
          pantrySelection.includes(i.pantryKey!)
        );
        const missing = keyIngredients.filter(
          (i) => !pantrySelection.includes(i.pantryKey!)
        );
        const ratio =
          pantrySelection.length > 0 && keyIngredients.length > 0
            ? matched.length / keyIngredients.length
            : 0;
        return {
          recipe: r,
          matchedCount: matched.length,
          totalKey: keyIngredients.length,
          missing,
          ratio,
        };
      })
      .filter(({ recipe }) => {
        if (moodFilter === 'low_energy' && recipe.prepTimeMin > 12 && !recipe.cornerStoreSimple)
          return false;
        if (
          moodFilter === 'warm_cozy' &&
          recipe.category !== 'soup' &&
          !/суп|мисо|рамен|уха|бульон|каша|овсянк|тёпл|тепл|тушён|рагу|карри|греч/i.test(
            `${recipe.title} ${recipe.subtitle}`
          )
        )
          return false;
        if (
          moodFilter === 'light_dinner' &&
          ((recipe.category !== 'dinner' && recipe.perServing.calories > 360) ||
            recipe.perServing.saturatedFat > 2.5)
        )
          return false;
        if (moodFilter === 'lunchbox' && !recipe.lunchboxFriendly) return false;
        if (
          moodFilter === 'weekend_chef' &&
          recipe.difficulty === 'simple' &&
          recipe.prepTimeMin <= 25
        )
          return false;

        if (cuisineFilter !== 'all' && recipe.cuisine !== cuisineFilter) return false;
        if (lunchboxOnly && !recipe.lunchboxFriendly) return false;
        if (cornerStoreOnly && !recipe.cornerStoreSimple) return false;
        if (timeFilter === 'fast' && recipe.prepTimeMin > 15) return false;
        if (timeFilter === 'medium' && (recipe.prepTimeMin <= 15 || recipe.prepTimeMin > 35))
          return false;
        if (timeFilter === 'slow' && recipe.prepTimeMin <= 35 && recipe.difficulty !== 'complex')
          return false;
        if (timeFilter === 'fav' && !favoriteIds.includes(recipe.id)) return false;

        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const inTitle = recipe.title.toLowerCase().includes(q);
          const inSub = recipe.subtitle.toLowerCase().includes(q);
          const inIng = recipe.ingredients.some((i) => i.name.toLowerCase().includes(q));
          if (!inTitle && !inSub && !inIng) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (pantrySelection.length > 0) {
          if (b.ratio !== a.ratio) return b.ratio - a.ratio;
          if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
        }
        return 0;
      });
  }, [
    recipes,
    moodFilter,
    cuisineFilter,
    lunchboxOnly,
    cornerStoreOnly,
    timeFilter,
    favoriteIds,
    search,
    pantrySelection,
  ]);

  const activeAdvancedCount =
    (cuisineFilter !== 'all' ? 1 : 0) +
    (timeFilter !== 'all' ? 1 : 0) +
    (lunchboxOnly ? 1 : 0) +
    (cornerStoreOnly ? 1 : 0) +
    (pantrySelection.length > 0 ? 1 : 0);

  const handleResetAllFilters = () => {
    playBambooTapSound();
    setSearch('');
    setMoodFilter('all');
    setCuisineFilter('all');
    setTimeFilter('all');
    setLunchboxOnly(false);
    setCornerStoreOnly(false);
  };

  const handleCreateRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const validIngredients = newIngredients.filter((i) => i.name.trim());
    const steps = newStepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const created: Recipe = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || 'Любимый домашний рецепт Юлии',
      cuisine: newCuisine,
      category: newCategory,
      prepTimeMin: newTime,
      difficulty: newDifficulty,
      servings: 1,
      lunchboxFriendly: newLunchboxFriendly,
      cholesterolFriendly: true,
      cholesterolNote: newCholesterolNote.trim(),
      perServing: {
        calories: newCalories,
        protein: newProtein,
        fat: newFat,
        saturatedFat: newSatFat,
        carbs: newCarbs,
        fiber: newFiber,
        sodiumMg: 420,
        cholesterolMg: 40,
      },
      ingredients:
        validIngredients.length > 0
          ? validIngredients
          : [{ name: 'Основные продукты по вкусу', grams: 200, householdMeasure: '1 порция' }],
      steps: steps.length > 0 ? steps : ['Приготовь привычным бережным способом.'],
      chefTip: 'Сохранено в твою личную кулинарную книгу.',
      isCustom: true,
    };

    onAddCustomRecipe(created);
    setShowCreateModal(false);
    setNewTitle('');
    setNewSubtitle('');
    setNewIngredients([{ name: '', grams: 120, householdMeasure: '4 ст. л.' }]);
    setNewStepsText('');
  };

  const handleLogActiveRecipe = (recipe: Recipe) => {
    playBambooTapSound();
    const totalGrams = recipe.ingredients.reduce((acc, i) => acc + i.grams, 0) || 280;
    onLogRecipe({
      date: selectedDate,
      mealType: logMealType,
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
    setLoggedToast(pickRandomFrom(RECIPE_LOGGED_TOASTS));
    window.setTimeout(() => setLoggedToast(null), 3500);
  };

  const handlePlanActiveRecipe = (
    recipe: Recipe,
    dayOffset: 0 | 1 | 2,
    isLunchbox: boolean
  ) => {
    const dateKey = addDaysToKey(selectedDate, dayOffset);
    const mealType: MealType =
      isLunchbox
        ? 'lunch'
        : recipe.category === 'soup'
          ? 'lunch'
          : (recipe.category as MealType);
    onAddRecipeToPlan(recipe, dateKey, mealType, 1, isLunchbox);
    const label =
      dayOffset === 0
        ? 'на сегодня'
        : dayOffset === 1
          ? isLunchbox
            ? 'на завтра в контейнер'
            : 'на завтра'
          : 'на послезавтра';
    setLoggedToast(`Добавлено в план (${label})! Все продукты учтены в списке покупок.`);
    window.setTimeout(() => setLoggedToast(null), 3500);
  };

  const activeIsLoggedToday = activeRecipe
    ? loggedTodayRecipeIds.includes(activeRecipe.id)
    : false;
  const activeFactor = activeRecipe ? portionScale / (activeRecipe.servings || 1) : 1;

  return (
    <div className="space-y-6">
      {/* Заголовок и переключатель: Каталог / План 1–3 дня */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
            {recipes.length} рецептов · граммы и простые ложки · забота о холестерине
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
            Кулинарная книга
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => onChangeRecipesMode('catalog')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors ${
                recipesMode === 'catalog'
                  ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Каталог ({recipes.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeRecipesMode('planner')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                recipesMode === 'planner'
                  ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>План на 1–3 дня{mealPlan.length > 0 ? ` (${mealPlan.length})` : ''}</span>
            </button>
          </div>
        </div>
      </div>

      {recipesMode === 'planner' ? (
        <MealPlannerPanel
          recipes={recipes}
          profile={profile}
          selectedDate={selectedDate}
          loggedTodayRecipeIds={loggedTodayRecipeIds}
          pantrySelection={pantrySelection}
          mealPlan={mealPlan}
          shoppingChecked={shoppingChecked}
          onUpdateMealPlan={onUpdateMealPlan}
          onToggleShoppingItem={onToggleShoppingItem}
          onClearShoppingChecked={onClearShoppingChecked}
          onLogPlannedSlot={onLogPlannedSlot}
          onOpenRecipe={openRecipeModal}
          onExportToNotes={onExportToNotes}
        />
      ) : (
        <>
          {/* Поиск и быстрый фильтр по силам и настроению */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Поиск по блюду или продукту (например: гречка, лосось, борщ, тофу)..."
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-sm text-[#1E211E] dark:text-[#EFECE6] placeholder:text-stone-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Свой рецепт</span>
              </button>
            </div>

            {/* Простая строка: «Как ты сейчас?» */}
            <div className="space-y-1.5">
              <span className="text-xs text-stone-500 dark:text-[#D4B98C]">
                Как ты сейчас? Подбери в 1 касание:
              </span>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {MOOD_ENERGY_OPTIONS.map((opt) => {
                  const active = moodFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playBambooTapSound();
                        setMoodFilter(opt.id);
                      }}
                      className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                          : 'bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-[#4B754A]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Переключатель детальных фильтров + счётчик */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-expanded={showAdvancedFilters}
                  onClick={() => {
                    playBambooTapSound();
                    setShowAdvancedFilters((v) => !v);
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    showAdvancedFilters || activeAdvancedCount > 0
                      ? 'bg-[#D4B98C]/25 border border-[#D4B98C]/60 text-[#1E211E] dark:text-[#D4B98C]'
                      : 'bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>
                    Точные фильтры и холодильник
                    {activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showAdvancedFilters ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {(activeAdvancedCount > 0 || moodFilter !== 'all' || search.trim()) && (
                  <button
                    type="button"
                    onClick={handleResetAllFilters}
                    className="min-h-[42px] px-3 rounded-xl text-xs text-stone-500 hover:text-[#1E211E] dark:hover:text-[#EFECE6]"
                  >
                    Сбросить фильтры
                  </button>
                )}
              </div>

              <p className="text-xs text-stone-500 dark:text-stone-400">
                Найдено рецептов:{' '}
                <span className="font-mono-num font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {recipeMatches.length}
                </span>
              </p>
            </div>
          </div>

          {/* Скрытые детальные фильтры (кухня, время, холодильник, контейнер) */}
          {showAdvancedFilters && (
            <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setShowPantryPanel((v) => !v);
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    showPantryPanel || pantrySelection.length > 0
                      ? 'bg-[#D4B98C] text-[#121412]'
                      : 'border border-stone-300 dark:border-stone-700 text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <Refrigerator className="w-4 h-4" />
                  <span>
                    Что есть дома
                    {pantrySelection.length > 0 ? ` (${pantrySelection.length})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setCornerStoreOnly((v) => !v);
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    cornerStoreOnly
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'border border-stone-300 dark:border-stone-700 text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>У дома (5–10 мин)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playBambooTapSound();
                    setLunchboxOnly((v) => !v);
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    lunchboxOnly
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'border border-stone-300 dark:border-stone-700 text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  <span>В контейнер на работу</span>
                </button>
              </div>

              {showPantryPanel && (
                <div className="rounded-xl bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <h2 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                        Отметь, что сейчас есть дома
                      </h2>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Рецепты поднимутся вверх по совпадению, а список покупок учтёт твои запасы
                      </p>
                    </div>
                    {pantrySelection.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearPantry}
                        className="min-h-[40px] px-3 text-xs text-stone-500 hover:text-[#1E211E] dark:hover:text-[#EFECE6]"
                      >
                        Сбросить
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PANTRY_OPTIONS.map((item) => {
                      const selected = pantrySelection.includes(item.key);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onTogglePantryKey(item.key)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                            selected
                              ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                              : 'bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-stone-200/70 dark:border-stone-800/70">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {(Object.keys(CUISINE_LABELS) as (RecipeCuisine | 'all')[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        playBambooTapSound();
                        setCuisineFilter(c);
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                        cuisineFilter === c
                          ? 'bg-stone-900 text-white dark:bg-[#EFECE6] dark:text-[#121412]'
                          : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {CUISINE_LABELS[c]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'all', label: 'Любое время' },
                    { id: 'fast', label: 'До 15 мин' },
                    { id: 'medium', label: '20–35 мин' },
                    { id: 'slow', label: 'Неспешно / сложные' },
                    { id: 'fav', label: 'Избранное' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        playBambooTapSound();
                        setTimeFilter(t.id as typeof timeFilter);
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                        timeFilter === t.id
                          ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                          : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Сетка рецептов */}
          {recipeMatches.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-10 text-center">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                По выбранным фильтрам ничего не нашлось. Попробуй сбросить поиск или фильтр.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {recipeMatches.map(({ recipe, matchedCount, totalKey, missing }) => {
                const isFav = favoriteIds.includes(recipe.id);
                const eatenToday = loggedTodayRecipeIds.includes(recipe.id);
                return (
                  <article
                    key={recipe.id}
                    className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#4B754A]/50 dark:hover:border-[#85AD84]/50"
                  >
                    <button
                      type="button"
                      onClick={() => openRecipeModal(recipe)}
                      className="text-left flex-1 flex flex-col"
                    >
                      <RecipeCoverVisual recipe={recipe} />

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-xs text-stone-500 dark:text-[#D4B98C]">
                            {CUISINE_LABELS[recipe.cuisine]} · {recipe.prepTimeMin} мин ·{' '}
                            {DIFFICULTY_LABELS[recipe.difficulty]}
                            {recipe.cornerStoreSimple ? ' · у дома' : ''}
                            {recipe.lunchboxFriendly ? ' · в контейнер' : ''}
                          </div>
                          <h3 className="mt-1.5 font-display text-xl font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-snug">
                            {recipe.title}
                          </h3>
                          <p className="mt-1.5 text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                            {recipe.subtitle}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-stone-200/70 dark:border-stone-800/80 space-y-1.5">
                          <div className="font-mono-num text-xs text-[#1E211E] dark:text-[#EFECE6]">
                            {recipe.perServing.calories} ккал · Б {recipe.perServing.protein} г · Насыщ.{' '}
                            {recipe.perServing.saturatedFat} г · Клетч. {recipe.perServing.fiber} г
                          </div>
                          {eatenToday && (
                            <div className="text-xs text-[#9A7B4F] dark:text-[#D4B98C]">
                              Уже было в дневнике сегодня — можно запланировать на завтра
                            </div>
                          )}
                          {pantrySelection.length > 0 && totalKey > 0 && (
                            <div className="text-xs text-[#4B754A] dark:text-[#85AD84]">
                              Есть дома: {matchedCount} из {totalKey}
                              {missing.length > 0
                                ? ` · докупить: ${missing.map((m) => m.name.split(' ')[0]).join(', ')}`
                                : ' · всё есть дома!'}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="px-5 pb-4 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openRecipeModal(recipe)}
                        className="min-h-[44px] text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] hover:underline"
                      >
                        Порции, ложки и готовка →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playBambooTapSound();
                          onToggleFavorite(recipe.id);
                        }}
                        aria-label={isFav ? 'Убрать из избранного' : 'В избранное'}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isFav ? 'fill-[#C97B63] text-[#C97B63]' : 'text-stone-400'
                          }`}
                        />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Модал деталей рецепта с пересчётом порций, режимом готовки и таймером */}
      {activeRecipe && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setActiveRecipe(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
                  {CUISINE_LABELS[activeRecipe.cuisine]} · {activeRecipe.prepTimeMin} мин ·{' '}
                  {DIFFICULTY_LABELS[activeRecipe.difficulty]}
                  {activeRecipe.lunchboxFriendly ? ' · удобно в контейнер' : ''}
                </p>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {activeRecipe.title}
                </h3>
                <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                  {activeRecipe.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRecipe(null)}
                aria-label="Закрыть рецепт"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Пересчёт порций + КБЖУ */}
            <div className="mt-4 p-4 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Пересчитать ингредиенты на:
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPortionScale(p)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                        portionScale === p
                          ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                          : 'bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {getPortionsLabelRu(p)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                1 порция: {activeRecipe.perServing.calories} ккал · Б {activeRecipe.perServing.protein} г · Ж{' '}
                {activeRecipe.perServing.fat} г (насыщ. {activeRecipe.perServing.saturatedFat} г) · У{' '}
                {activeRecipe.perServing.carbs} г · Клетч. {activeRecipe.perServing.fiber} г
              </div>
              {portionScale > 1 && (
                <div className="font-mono-num text-xs text-stone-500 dark:text-[#D4B98C]">
                  Весь объём ({getPortionsLabelRu(portionScale)}):{' '}
                  {Math.round(activeRecipe.perServing.calories * portionScale)} ккал · Б{' '}
                  {Math.round(activeRecipe.perServing.protein * portionScale)} г
                </div>
              )}
              <p className="text-xs text-[#4B754A] dark:text-[#85AD84] leading-relaxed">
                Забота о холестерине: {activeRecipe.cholesterolNote}
              </p>
            </div>

            {/* Подсказка, если уже ела сегодня */}
            {activeIsLoggedToday && (
              <div className="mt-4 rounded-xl border border-[#D4B98C]/50 bg-[#D4B98C]/12 p-3.5 text-xs text-[#1E211E] dark:text-[#EFECE6]">
                Сегодня это блюдо уже было в дневнике — чтобы ужин порадовал новым вкусом, удобнее запланировать порцию на завтра (или в контейнер на работу).
              </div>
            )}

            {/* Кухонный таймер для удобства готовки */}
            <div className="mt-4 p-3.5 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
                <span className="text-xs font-medium text-[#1E211E] dark:text-[#EFECE6]">
                  Таймер на кухне:
                </span>
                <span className="font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {formatTimerClock(kitchenTimerSec)}
                </span>
                {kitchenTimerDone && (
                  <span className="text-xs font-semibold text-[#4B754A] dark:text-[#85AD84]">
                    Время вышло!
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[3, 5, 10, 15].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => {
                      setKitchenTimerSec(min * 60);
                      setKitchenTimerRunning(true);
                      setKitchenTimerDone(false);
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-[11px] font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    {min} м
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setKitchenTimerSec((s) => s + 60);
                    setKitchenTimerDone(false);
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-[11px] font-medium text-stone-700 dark:text-stone-300"
                >
                  +1 м
                </button>
                {kitchenTimerSec > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setKitchenTimerRunning((r) => !r)}
                      aria-label={kitchenTimerRunning ? 'Пауза таймера' : 'Старт таймера'}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]"
                    >
                      {kitchenTimerRunning ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setKitchenTimerRunning(false);
                        setKitchenTimerSec(0);
                        setKitchenTimerDone(false);
                      }}
                      aria-label="Сбросить таймер"
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Ингредиенты с отметкой во время готовки */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Ингредиенты на {getPortionsLabelRu(portionScale)} (можно отмечать по ходу)
                </h4>
              </div>
              <ul className="divide-y divide-stone-200/80 dark:divide-stone-800 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 px-3">
                {activeRecipe.ingredients.map((ing, idx) => {
                  const missing =
                    pantrySelection.length > 0 &&
                    ing.pantryKey &&
                    !pantrySelection.includes(ing.pantryKey);
                  const checked = Boolean(checkedIngredients[idx]);
                  const scaledGrams = Math.round(ing.grams * activeFactor);
                  const scaledMeasure = scaleHouseholdMeasure(ing.householdMeasure, activeFactor);

                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full py-3 px-1 flex items-center justify-between gap-3 text-left text-sm"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[#4B754A] border-[#4B754A] text-white dark:bg-[#85AD84] dark:border-[#85AD84] dark:text-[#121412]'
                                : 'border-stone-300 dark:border-stone-600'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span
                            className={
                              checked
                                ? 'line-through text-stone-400 dark:text-stone-500'
                                : missing
                                  ? 'text-[#A64B35] dark:text-[#D98B74]'
                                  : 'text-[#1E211E] dark:text-[#EFECE6]'
                            }
                          >
                            {ing.name}
                            {missing && !checked ? ' (докупить)' : ''}
                          </span>
                        </span>
                        <span className="font-mono-num text-xs text-stone-600 dark:text-stone-300 shrink-0">
                          {scaledGrams} г · {scaledMeasure}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Шаги (нажимаемые, чтобы удобно отмечать) */}
            <div className="mt-5">
              <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6] mb-2.5">
                Приготовление (нажми на шаг, когда сделаешь)
              </h4>
              <ol className="space-y-2">
                {activeRecipe.steps.map((step, i) => {
                  const done = Boolean(checkedSteps[i]);
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedSteps((prev) => ({ ...prev, [i]: !prev[i] }))
                        }
                        className={`w-full text-left flex items-start gap-3 p-2.5 rounded-xl transition-colors text-sm leading-relaxed ${
                          done
                            ? 'bg-stone-200/50 dark:bg-[#121412]/60 text-stone-400 dark:text-stone-500 line-through'
                            : 'hover:bg-white/70 dark:hover:bg-[#121412]/60 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <span className="font-mono-num text-xs font-semibold text-[#4B754A] dark:text-[#85AD84] mt-0.5 shrink-0">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {activeRecipe.chefTip && (
                <p className="mt-4 text-xs text-stone-600 dark:text-[#D4B98C] leading-relaxed">
                  Тёплый совет: {activeRecipe.chefTip}
                </p>
              )}
            </div>

            {/* Действия */}
            <div className="mt-6 pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={logMealType}
                  onChange={(e) => setLogMealType(e.target.value as MealType)}
                  className="min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                >
                  <option value="breakfast">На завтрак</option>
                  <option value="lunch">На обед</option>
                  <option value="dinner">На ужин</option>
                  <option value="snack">На перекус</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleLogActiveRecipe(activeRecipe)}
                  className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                    activeIsLoggedToday
                      ? 'border border-stone-300 dark:border-stone-700 text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/50 dark:hover:bg-stone-800'
                      : 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] hover:opacity-90'
                  }`}
                >
                  <Utensils className="w-4 h-4" />
                  <span>
                    {activeIsLoggedToday ? 'Добавить ещё порцию сегодня' : 'Съела! Записать в дневник'}
                  </span>
                </button>
              </div>

              {/* Запланировать на завтра / послезавтра / в контейнер */}
              <div className="flex flex-wrap items-center gap-2">
                {!activeIsLoggedToday && (
                  <button
                    type="button"
                    onClick={() => handlePlanActiveRecipe(activeRecipe, 0, false)}
                    className="min-h-[40px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800"
                  >
                    В план на сегодня
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handlePlanActiveRecipe(activeRecipe, 1, true)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#D4B98C]/20 border border-[#D4B98C]/50 text-xs font-medium text-[#1E211E] dark:text-[#D4B98C] inline-flex items-center gap-1.5 hover:opacity-90"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>На завтра в контейнер</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePlanActiveRecipe(activeRecipe, 2, true)}
                  className="min-h-[40px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800"
                >
                  На послезавтра
                </button>
              </div>

              {loggedToast && (
                <p className="text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">
                  {loggedToast}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const missingNames =
                      pantrySelection.length > 0
                        ? activeRecipe.ingredients
                            .filter((i) => i.pantryKey && !pantrySelection.includes(i.pantryKey))
                            .map((i) => {
                              const g = Math.round(i.grams * activeFactor);
                              const m = scaleHouseholdMeasure(i.householdMeasure, activeFactor);
                              return `${i.name} (${g} г / ${m})`;
                            })
                        : undefined;
                    onExportToNotes(
                      activeRecipe.title,
                      formatRecipeForAppleNotes(activeRecipe, missingNames, portionScale),
                      `${activeRecipe.id}.txt`
                    );
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center justify-center gap-2 hover:bg-stone-200/60 dark:hover:bg-stone-800"
                >
                  <Share2 className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
                  <span>В Заметки iPhone ({getPortionsLabelRu(portionScale)})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeRecipe.id)}
                  className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      favoriteIds.includes(activeRecipe.id)
                        ? 'fill-[#C97B63] text-[#C97B63]'
                        : ''
                    }`}
                  />
                  <span>{favoriteIds.includes(activeRecipe.id) ? 'В избранном' : 'Сохранить'}</span>
                </button>
                {activeRecipe.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCustomRecipe(activeRecipe.id);
                      setActiveRecipe(null);
                    }}
                    aria-label="Удалить свой рецепт"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-300 dark:border-stone-700 text-[#A64B35] dark:text-[#D98B74]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модал создания своего рецепта */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
              <h3 className="font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Добавить свой рецепт
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRecipe} className="mt-4 space-y-4">
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Название блюда</span>
                <input
                  type="text"
                  required
                  placeholder="Например: Баклажаны по-сычуаньски на пару"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>

              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Короткое описание</span>
                <input
                  type="text"
                  placeholder="Нежный ужин без лишнего масла"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Кухня</span>
                  <select
                    value={newCuisine}
                    onChange={(e) => setNewCuisine(e.target.value as RecipeCuisine)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                  >
                    <option value="japanese">Японская</option>
                    <option value="chinese">Китайская</option>
                    <option value="russian">Русская</option>
                    <option value="european">Европейская</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Приём</span>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as RecipeCategory)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                  >
                    <option value="breakfast">Завтрак</option>
                    <option value="lunch">Обед</option>
                    <option value="dinner">Ужин</option>
                    <option value="soup">Суп</option>
                    <option value="snack">Салат / перекус</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Время (мин)</span>
                  <input
                    type="number"
                    min={5}
                    value={newTime}
                    onChange={(e) => setNewTime(Number(e.target.value) || 15)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Сложность</span>
                  <select
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(e.target.value as RecipeDifficulty)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                  >
                    <option value="simple">Простой</option>
                    <option value="medium">Средний</option>
                    <option value="complex">Особый</option>
                  </select>
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#1E211E] dark:text-[#EFECE6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newLunchboxFriendly}
                  onChange={(e) => setNewLunchboxFriendly(e.target.checked)}
                  className="rounded border-stone-300 text-[#4B754A]"
                />
                <span>Удобно брать с собой в контейнере на работу</span>
              </label>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-300">
                    Ингредиенты (граммы и ложки)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewIngredients([
                        ...newIngredients,
                        { name: '', grams: 50, householdMeasure: '2 ст. л.' },
                      ])
                    }
                    className="text-xs font-semibold text-[#4B754A] dark:text-[#85AD84]"
                  >
                    + Строка
                  </button>
                </div>
                <div className="space-y-2">
                  {newIngredients.map((ing, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        placeholder="Продукт"
                        value={ing.name}
                        onChange={(e) => {
                          const next = [...newIngredients];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setNewIngredients(next);
                        }}
                        className="col-span-6 min-h-[42px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                      />
                      <input
                        type="number"
                        placeholder="г"
                        value={ing.grams}
                        onChange={(e) => {
                          const next = [...newIngredients];
                          next[idx] = { ...next[idx], grams: Number(e.target.value) || 0 };
                          setNewIngredients(next);
                        }}
                        className="col-span-2 min-h-[42px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2 text-xs font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                      />
                      <input
                        type="text"
                        placeholder="ложки"
                        value={ing.householdMeasure}
                        onChange={(e) => {
                          const next = [...newIngredients];
                          next[idx] = { ...next[idx], householdMeasure: e.target.value };
                          setNewIngredients(next);
                        }}
                        className="col-span-4 min-h-[42px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Шаги приготовления (каждый шаг с новой строки)
                </span>
                <textarea
                  rows={3}
                  placeholder="Нарежь овощи...&#10;Туши под крышкой 10 минут..."
                  value={newStepsText}
                  onChange={(e) => setNewStepsText(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 p-3 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  { label: 'Ккал', val: newCalories, set: setNewCalories },
                  { label: 'Белок', val: newProtein, set: setNewProtein },
                  { label: 'Жиры', val: newFat, set: setNewFat },
                  { label: 'Насыщ.', val: newSatFat, set: setNewSatFat },
                  { label: 'Углев.', val: newCarbs, set: setNewCarbs },
                  { label: 'Клетч.', val: newFiber, set: setNewFiber },
                ].map((f) => (
                  <label key={f.label} className="block">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">
                      {f.label}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={f.val}
                      onChange={(e) => f.set(Number(e.target.value) || 0)}
                      className="mt-1 w-full min-h-[40px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2 text-xs font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                  </label>
                ))}
              </div>

              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Заметка по холестерину
                </span>
                <input
                  type="text"
                  value={newCholesterolNote}
                  onChange={(e) => setNewCholesterolNote(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold hover:opacity-90"
              >
                Сохранить рецепт
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
