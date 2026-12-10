import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarPlus,
  Check,
  RefreshCw,
  Share2,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import type {
  MealType,
  PlannedMealSlot,
  Recipe,
  UserProfile,
} from '../types';
import { formatMealPlanAndShoppingForNotes } from '../utils/notesExport';
import { getPortionsLabelRu, scaleHouseholdMeasure } from '../utils/recipeMeasures';
import { addDaysToKey, formatShortRuDate } from '../utils/storage';

interface MealPlannerPanelProps {
  recipes: Recipe[];
  profile: UserProfile;
  selectedDate: string;
  loggedTodayRecipeIds: string[];
  pantrySelection: string[];
  mealPlan: PlannedMealSlot[];
  shoppingChecked: string[];
  onUpdateMealPlan: (next: PlannedMealSlot[]) => void;
  onToggleShoppingItem: (key: string) => void;
  onClearShoppingChecked: () => void;
  onLogPlannedSlot: (slot: PlannedMealSlot, recipe: Recipe) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onExportToNotes: (title: string, content: string, filename: string) => void;
}

const MEAL_TYPE_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Завтрак',
  lunch: 'Обед',
  dinner: 'Ужин',
  snack: 'Перекус',
};

function pickRandomRecipe(
  pool: Recipe[],
  excludeIds: Set<string>
): Recipe | undefined {
  const candidates = pool.filter((r) => !excludeIds.has(r.id));
  if (candidates.length === 0) return undefined;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const MealPlannerPanel: React.FC<MealPlannerPanelProps> = ({
  recipes,
  profile,
  selectedDate,
  loggedTodayRecipeIds,
  pantrySelection,
  mealPlan,
  shoppingChecked,
  onUpdateMealPlan,
  onToggleShoppingItem,
  onClearShoppingChecked,
  onLogPlannedSlot,
  onOpenRecipe,
  onExportToNotes,
}) => {
  const [plannerToast, setPlannerToast] = useState<string | null>(null);
  const [showInPantryItems, setShowInPantryItems] = useState(false);

  const recipesById = useMemo(() => {
    const map: Record<string, Recipe> = {};
    recipes.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [recipes]);

  const showToast = (msg: string) => {
    setPlannerToast(msg);
    window.setTimeout(() => setPlannerToast(null), 3200);
  };

  // Генерация меню на 1 или 3 дня (без повторов одного и того же блюда в один день)
  const generatePlan = (daysCount: 1 | 3, batchCook = false) => {
    const breakfasts = recipes.filter((r) => r.category === 'breakfast');
    const lunchboxes = recipes.filter(
      (r) =>
        (r.lunchboxFriendly || r.category === 'lunch' || r.category === 'soup') &&
        r.category !== 'breakfast'
    );
    const dinners = recipes.filter(
      (r) => r.category === 'dinner' || r.category === 'lunch' || r.category === 'soup'
    );
    const snacks = recipes.filter((r) => r.category === 'snack');

    const newSlots: PlannedMealSlot[] = [];
    const recentlyUsedGlobal = new Set<string>(loggedTodayRecipeIds);

    // Если режим "Приготовить впрок на 2-3 дня", выбираем 1 вкусное блюдо, которое удобно греть / брать в контейнер
    let batchDish: Recipe | undefined;
    if (batchCook && daysCount === 3) {
      const batchCandidates = recipes.filter(
        (r) =>
          r.lunchboxFriendly &&
          (r.category === 'lunch' || r.category === 'dinner') &&
          !recentlyUsedGlobal.has(r.id)
      );
      batchDish =
        batchCandidates[Math.floor(Math.random() * batchCandidates.length)] ||
        lunchboxes[0];
    }

    for (let dayOffset = 0; dayOffset < daysCount; dayOffset++) {
      const dateKey = addDaysToKey(selectedDate, dayOffset);
      // Жёсткое правило: ни один рецепт не повторяется в один и тот же день
      const usedThisDay = new Set<string>(dayOffset === 0 ? loggedTodayRecipeIds : []);

      // 1. Завтрак
      const bf =
        pickRandomRecipe(breakfasts, new Set([...usedThisDay, ...recentlyUsedGlobal])) ||
        pickRandomRecipe(breakfasts, usedThisDay) ||
        recipes[0];
      if (bf) {
        usedThisDay.add(bf.id);
        recentlyUsedGlobal.add(bf.id);
        newSlots.push({
          id: `plan-${dateKey}-breakfast`,
          date: dateKey,
          mealType: 'breakfast',
          recipeId: bf.id,
          servings: 1,
          isLunchbox: false,
        });
      }

      // 2. Обед (чаще всего в контейнер на работу)
      let ln: Recipe | undefined;
      if (batchDish && dayOffset >= 1) {
        // Вчера приготовила — завтра и послезавтра беру в контейнер! (На разные дни — да!)
        ln = usedThisDay.has(batchDish.id) ? undefined : batchDish;
      }
      if (!ln) {
        ln =
          pickRandomRecipe(
            lunchboxes.filter((r) => r.lunchboxFriendly),
            new Set([...usedThisDay, ...recentlyUsedGlobal])
          ) ||
          pickRandomRecipe(lunchboxes, usedThisDay) ||
          pickRandomRecipe(dinners, usedThisDay);
      }
      if (ln) {
        usedThisDay.add(ln.id);
        recentlyUsedGlobal.add(ln.id);
        newSlots.push({
          id: `plan-${dateKey}-lunch`,
          date: dateKey,
          mealType: 'lunch',
          recipeId: ln.id,
          servings: 1,
          isLunchbox: Boolean(ln.lunchboxFriendly ?? true),
        });
      }

      // 3. Ужин
      let dn: Recipe | undefined;
      if (batchDish && dayOffset === 0 && !usedThisDay.has(batchDish.id)) {
        // День 1: готовим блюдо впрок на ужин (и оставляем на завтрашний контейнер!)
        dn = batchDish;
      } else {
        dn =
          pickRandomRecipe(dinners, new Set([...usedThisDay, ...recentlyUsedGlobal])) ||
          pickRandomRecipe(dinners, usedThisDay);
      }
      if (dn) {
        usedThisDay.add(dn.id);
        recentlyUsedGlobal.add(dn.id);
        newSlots.push({
          id: `plan-${dateKey}-dinner`,
          date: dateKey,
          mealType: 'dinner',
          recipeId: dn.id,
          servings: 1,
          isLunchbox: false,
        });
      }

      // 4. Перекус / салат (если калорийность ещё оставляет запас)
      const currentDayKcal =
        (bf?.perServing.calories || 0) +
        (ln?.perServing.calories || 0) +
        (dn?.perServing.calories || 0);
      if (currentDayKcal < profile.dailyCalories - 180) {
        const sn =
          pickRandomRecipe(snacks, new Set([...usedThisDay, ...recentlyUsedGlobal])) ||
          pickRandomRecipe(snacks, usedThisDay);
        if (sn) {
          usedThisDay.add(sn.id);
          recentlyUsedGlobal.add(sn.id);
          newSlots.push({
            id: `plan-${dateKey}-snack`,
            date: dateKey,
            mealType: 'snack',
            recipeId: sn.id,
            servings: 1,
            isLunchbox: Boolean(sn.lunchboxFriendly),
          });
        }
      }
    }

    onUpdateMealPlan(newSlots);
    onClearShoppingChecked();
    if (batchCook && batchDish) {
      showToast(
        `Собрано меню на 3 дня! «${batchDish.title}» удобно приготовить впрок на ужин и в контейнер на завтра.`
      );
    } else if (daysCount === 1) {
      showToast('Подобрано свежее меню на сегодня — без повторов блюд.');
    } else {
      showToast('Собрано меню на 3 дня с контейнерами на работу и списком покупок!');
    }
  };

  const handleSwapSlot = (slot: PlannedMealSlot) => {
    const sameDayIds = new Set(
      mealPlan
        .filter((s) => s.date === slot.date)
        .map((s) => s.recipeId)
    );
    if (slot.date === selectedDate) {
      loggedTodayRecipeIds.forEach((id) => sameDayIds.add(id));
    }

    let pool = recipes.filter((r) => r.category === slot.mealType);
    if (slot.mealType === 'lunch') {
      const boxPool = recipes.filter(
        (r) =>
          (r.lunchboxFriendly || r.category === 'lunch' || r.category === 'soup') &&
          r.category !== 'breakfast'
      );
      if (boxPool.length > 0) pool = boxPool;
    } else if (slot.mealType === 'dinner') {
      pool = recipes.filter(
        (r) => r.category === 'dinner' || r.category === 'lunch' || r.category === 'soup'
      );
    }

    const replacement =
      pickRandomRecipe(pool, sameDayIds) || pickRandomRecipe(recipes, sameDayIds);
    if (!replacement) {
      showToast('Подходящей замены без повторов не нашлось.');
      return;
    }

    onUpdateMealPlan(
      mealPlan.map((s) =>
        s.id === slot.id
          ? {
              ...s,
              recipeId: replacement.id,
              isLunchbox:
                slot.mealType === 'lunch'
                  ? Boolean(replacement.lunchboxFriendly ?? true)
                  : s.isLunchbox,
              cooked: false,
            }
          : s
      )
    );
  };

  const handleToggleLunchbox = (slotId: string) => {
    onUpdateMealPlan(
      mealPlan.map((s) =>
        s.id === slotId ? { ...s, isLunchbox: !s.isLunchbox } : s
      )
    );
  };

  const handleRemoveSlot = (slotId: string) => {
    onUpdateMealPlan(mealPlan.filter((s) => s.id !== slotId));
  };

  const handleChangeServings = (slotId: string, delta: number) => {
    onUpdateMealPlan(
      mealPlan.map((s) =>
        s.id === slotId
          ? { ...s, servings: Math.max(1, Math.min(4, s.servings + delta)) }
          : s
      )
    );
  };

  const daysGrouped = useMemo(() => {
    const map: Record<string, PlannedMealSlot[]> = {};
    mealPlan.forEach((slot) => {
      if (!map[slot.date]) map[slot.date] = [];
      map[slot.date].push(slot);
    });
    Object.keys(map).forEach((d) => {
      map[d].sort(
        (a, b) => MEAL_TYPE_ORDER.indexOf(a.mealType) - MEAL_TYPE_ORDER.indexOf(b.mealType)
      );
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [mealPlan]);

  // Сводный список покупок по несъеденным запланированным блюдам
  const shoppingList = useMemo(() => {
    const agg: Record<
      string,
      {
        key: string;
        name: string;
        totalGrams: number;
        measures: string[];
        pantryKey?: string;
        inPantry: boolean;
      }
    > = {};

    mealPlan.forEach((slot) => {
      if (slot.cooked) return;
      const r = recipesById[slot.recipeId];
      if (!r) return;
      const factor = slot.servings / (r.servings || 1);

      r.ingredients.forEach((ing) => {
        const cleanName = ing.name.split('(')[0].trim();
        const key = cleanName.toLowerCase();
        const scaledGrams = Math.round(ing.grams * factor);
        const scaledMeasure = scaleHouseholdMeasure(ing.householdMeasure, factor);
        const inPantry = Boolean(ing.pantryKey && pantrySelection.includes(ing.pantryKey));

        if (!agg[key]) {
          agg[key] = {
            key,
            name: cleanName,
            totalGrams: scaledGrams,
            measures: [scaledMeasure],
            pantryKey: ing.pantryKey,
            inPantry,
          };
        } else {
          agg[key].totalGrams += scaledGrams;
          if (!agg[key].measures.includes(scaledMeasure) && agg[key].measures.length < 3) {
            agg[key].measures.push(scaledMeasure);
          }
          agg[key].inPantry = agg[key].inPantry || inPantry;
        }
      });
    });

    const all = Object.values(agg).sort((a, b) => {
      if (a.inPantry !== b.inPantry) return a.inPantry ? 1 : -1;
      return a.name.localeCompare(b.name, 'ru');
    });

    return {
      toBuy: all.filter((i) => !i.inPantry),
      inPantry: all.filter((i) => i.inPantry),
      all,
    };
  }, [mealPlan, recipesById, pantrySelection]);

  // Группировка повторяющихся блюд в плане (подсказка, сколько всего порций готовить)
  const batchSummary = useMemo(() => {
    const counts: Record<string, { recipe: Recipe; totalServings: number; dates: string[] }> = {};
    mealPlan.forEach((slot) => {
      if (slot.cooked) return;
      const r = recipesById[slot.recipeId];
      if (!r) return;
      if (!counts[r.id]) {
        counts[r.id] = { recipe: r, totalServings: 0, dates: [] };
      }
      counts[r.id].totalServings += slot.servings;
      counts[r.id].dates.push(formatShortRuDate(slot.date));
    });
    return Object.values(counts).filter((c) => c.totalServings > 1);
  }, [mealPlan, recipesById]);

  return (
    <div className="space-y-6">
      {/* Панель быстрой генерации меню */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
              С учётом холестерина, контейнеров на работу и правила «не повторяться в один день»
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Планировщик меню и список покупок
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => generatePlan(1, false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
              <span>Меню на сегодня</span>
            </button>
            <button
              type="button"
              onClick={() => generatePlan(3, false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold hover:opacity-90 inline-flex items-center gap-1.5"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>На 3 дня (разное)</span>
            </button>
            <button
              type="button"
              onClick={() => generatePlan(3, true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4B98C] text-[#121412] text-xs font-semibold hover:opacity-90 inline-flex items-center gap-1.5"
            >
              <Briefcase className="w-4 h-4" />
              <span>Приготовить впрок (на 3 дня)</span>
            </button>
          </div>
        </div>

        {plannerToast && (
          <p className="mt-3 text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">
            {plannerToast}
          </p>
        )}

        {batchSummary.length > 0 && (
          <div className="mt-4 pt-4 border-t border-stone-200/80 dark:border-stone-800 space-y-1.5">
            <p className="text-xs font-semibold text-[#9A7B4F] dark:text-[#D4B98C]">
              Удобная заготовка впрок:
            </p>
            {batchSummary.map((b) => (
              <p key={b.recipe.id} className="text-xs text-stone-600 dark:text-stone-300">
                «{b.recipe.title}» — удобно сварить/запечь сразу{' '}
                <strong className="text-[#1E211E] dark:text-[#EFECE6]">
                  {getPortionsLabelRu(b.totalServings)}
                </strong>{' '}
                ({b.dates.join(' + ')})
              </p>
            ))}
          </div>
        )}
      </section>

      {daysGrouped.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-8 text-center space-y-3">
          <p className="text-sm text-stone-600 dark:text-stone-300 max-w-lg mx-auto leading-relaxed">
            Нажми одну из кнопок выше, чтобы собрать вкусный план на сегодня или сразу на три дня вперёд. Любое блюдо в плане можно поменять или отметить для контейнера на работу, а список продуктов соберётся сам.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Колонка с расписанием по дням */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                План по дням
              </h3>
              <button
                type="button"
                onClick={() => onUpdateMealPlan([])}
                className="text-xs text-stone-500 hover:text-[#A64B35] dark:hover:text-[#D98B74]"
              >
                Очистить план
              </button>
            </div>

            {daysGrouped.map(([dateKey, slots]) => {
              const dayTotals = slots.reduce(
                (acc, s) => {
                  const r = recipesById[s.recipeId];
                  if (!r) return acc;
                  return {
                    kcal: acc.kcal + r.perServing.calories * s.servings,
                    protein: acc.protein + r.perServing.protein * s.servings,
                    fiber: acc.fiber + r.perServing.fiber * s.servings,
                    satFat: acc.satFat + r.perServing.saturatedFat * s.servings,
                  };
                },
                { kcal: 0, protein: 0, fiber: 0, satFat: 0 }
              );

              return (
                <section
                  key={dateKey}
                  className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-stone-200/80 dark:border-stone-800">
                    <div>
                      <h4 className="font-display text-xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                        {formatShortRuDate(dateKey)}
                      </h4>
                      <span className="text-[11px] font-mono-num text-stone-500 dark:text-stone-400">
                        {dateKey}
                      </span>
                    </div>
                    <div className="font-mono-num text-xs text-stone-600 dark:text-[#D4B98C]">
                      ~{Math.round(dayTotals.kcal)} ккал · Б {Math.round(dayTotals.protein)} г · Клетч.{' '}
                      {dayTotals.fiber.toFixed(1)} г
                    </div>
                  </div>

                  <div className="divide-y divide-stone-200/70 dark:divide-stone-800/70">
                    {slots.map((slot) => {
                      const recipe = recipesById[slot.recipeId];
                      if (!recipe) return null;
                      return (
                        <div key={slot.id} className="py-3 first:pt-1 last:pb-1 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="text-xs text-stone-500 dark:text-[#D4B98C]">
                                {MEAL_LABELS[slot.mealType]}
                                {slot.isLunchbox ? ' · в контейнер на работу' : ''}
                                {slot.cooked ? ' · уже в дневнике' : ''}
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenRecipe(recipe)}
                                className={`mt-0.5 text-left text-sm font-semibold hover:underline leading-snug ${
                                  slot.cooked
                                    ? 'line-through text-stone-400 dark:text-stone-500'
                                    : 'text-[#1E211E] dark:text-[#EFECE6]'
                                }`}
                              >
                                {recipe.title}
                              </button>
                              <div className="mt-1 font-mono-num text-xs text-stone-500 dark:text-stone-400">
                                {Math.round(recipe.perServing.calories * slot.servings)} ккал · Б{' '}
                                {Math.round(recipe.perServing.protein * slot.servings)} г · {recipe.prepTimeMin} мин
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleChangeServings(slot.id, -1)}
                                className="min-h-[36px] min-w-[32px] rounded-lg border border-stone-200 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300"
                                title="Уменьшить порции"
                              >
                                −
                              </button>
                              <span className="font-mono-num text-xs px-1.5 text-[#1E211E] dark:text-[#EFECE6]">
                                {slot.servings}п
                              </span>
                              <button
                                type="button"
                                onClick={() => handleChangeServings(slot.id, 1)}
                                className="min-h-[36px] min-w-[32px] rounded-lg border border-stone-200 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300"
                                title="Добавить порцию"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!slot.cooked && (
                              <button
                                type="button"
                                onClick={() => onLogPlannedSlot(slot, recipe)}
                                className="min-h-[36px] px-3 rounded-lg bg-[#4B754A]/12 dark:bg-[#85AD84]/15 text-[#4B754A] dark:text-[#85AD84] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-85"
                              >
                                <Utensils className="w-3.5 h-3.5" />
                                <span>Съела (в дневник)</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleSwapSlot(slot)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300 inline-flex items-center gap-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Заменить</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleLunchbox(slot.id)}
                              className={`min-h-[36px] px-2.5 rounded-lg border text-xs inline-flex items-center gap-1 ${
                                slot.isLunchbox
                                  ? 'border-[#D4B98C] text-[#9A7B4F] dark:text-[#D4B98C]'
                                  : 'border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400'
                              }`}
                            >
                              <Briefcase className="w-3 h-3" />
                              <span>Контейнер</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSlot(slot.id)}
                              aria-label="Убрать блюдо из плана"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-400 hover:text-[#A64B35] dark:hover:text-[#D98B74]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Колонка: Сводный список покупок */}
          <aside className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#D4B98C]">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>По всем дням плана</span>
                </div>
                <h3 className="mt-0.5 font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Список покупок
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  const exportItems = shoppingList.toBuy.map((i) => ({
                    name: i.name,
                    totalGrams: i.totalGrams,
                    measures: i.measures,
                    checked: shoppingChecked.includes(i.key),
                  }));
                  onExportToNotes(
                    'Меню Ю-Баланс и покупки',
                    formatMealPlanAndShoppingForNotes(mealPlan, recipesById, exportItems),
                    `yu-balance-plan-${selectedDate}.txt`
                  );
                }}
                className="min-h-[42px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 text-[#4B754A] dark:text-[#85AD84]" />
                <span>В Заметки</span>
              </button>
            </div>

            {shoppingList.toBuy.length === 0 ? (
              <p className="text-xs text-stone-600 dark:text-stone-400">
                По текущим отметкам «Что есть дома» все продукты уже в холодильнике!
              </p>
            ) : (
              <ul className="divide-y divide-stone-200/70 dark:divide-stone-800/70">
                {shoppingList.toBuy.map((item) => {
                  const done = shoppingChecked.includes(item.key);
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => onToggleShoppingItem(item.key)}
                        className="w-full py-2.5 flex items-center justify-between gap-3 text-left min-h-[42px]"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              done
                                ? 'bg-[#4B754A] border-[#4B754A] text-white dark:bg-[#85AD84] dark:border-[#85AD84] dark:text-[#121412]'
                                : 'border-stone-300 dark:border-stone-600'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <span
                            className={`text-sm truncate ${
                              done
                                ? 'line-through text-stone-400 dark:text-stone-500'
                                : 'text-[#1E211E] dark:text-[#EFECE6]'
                            }`}
                          >
                            {item.name}
                          </span>
                        </span>
                        <span className="font-mono-num text-xs text-stone-500 dark:text-stone-400 shrink-0">
                          {item.totalGrams} г
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {shoppingList.inPantry.length > 0 && (
              <div className="pt-3 border-t border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setShowInPantryItems((v) => !v)}
                  className="text-xs text-[#4B754A] dark:text-[#85AD84] font-medium"
                >
                  {showInPantryItems
                    ? 'Скрыть то, что уже отмечено дома'
                    : `Уже отмечено дома (${shoppingList.inPantry.length} поз.) — показать`}
                </button>
                {showInPantryItems && (
                  <ul className="mt-2 space-y-1 text-xs text-stone-500 dark:text-stone-400">
                    {shoppingList.inPantry.map((item) => (
                      <li key={item.key} className="flex justify-between gap-2">
                        <span>{item.name}</span>
                        <span className="font-mono-num">{item.totalGrams} г</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
