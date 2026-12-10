import type {
  DailyLog,
  PlannedMealSlot,
  Recipe,
  StoreProduct,
  UserProfile,
  WorkoutPlan,
} from '../types';
import { getPortionsLabelRu, scaleHouseholdMeasure } from './recipeMeasures';
import { formatShortRuDate } from './storage';

export function formatRecipeForAppleNotes(
  recipe: Recipe,
  missingIngredientNames?: string[],
  servingsScale = 1
): string {
  const factor = servingsScale / (recipe.servings || 1);
  const lines: string[] = [
    `${recipe.title} (${getPortionsLabelRu(servingsScale)})`,
    `${recipe.prepTimeMin} мин · 1 порция: ${recipe.perServing.calories} ккал · Б ${recipe.perServing.protein} г / Ж ${recipe.perServing.fat} г (насыщ. ${recipe.perServing.saturatedFat} г) / У ${recipe.perServing.carbs} г / Клетчатка ${recipe.perServing.fiber} г`,
    '',
    'Ингредиенты (граммы и ложки):',
    ...recipe.ingredients.map((ing) => {
      const g = Math.round(ing.grams * factor);
      const m = scaleHouseholdMeasure(ing.householdMeasure, factor);
      return `☐ ${ing.name} — ${g} г (${m})`;
    }),
  ];

  if (missingIngredientNames && missingIngredientNames.length > 0) {
    lines.push('', 'Докупить в магазине:');
    missingIngredientNames.forEach((name) => lines.push(`☐ ${name}`));
  }

  lines.push('', 'Приготовление:');
  recipe.steps.forEach((step, idx) => {
    lines.push(`${idx + 1}. ${step}`);
  });

  lines.push('', `Забота о холестерине: ${recipe.cholesterolNote}`);
  if (recipe.chefTip) {
    lines.push(`Тёплый совет: ${recipe.chefTip}`);
  }

  return lines.join('\n');
}

export function formatMealPlanAndShoppingForNotes(
  slots: PlannedMealSlot[],
  recipesById: Record<string, Recipe>,
  shoppingItems: { name: string; totalGrams: number; measures: string[]; checked: boolean }[]
): string {
  const mealNames: Record<string, string> = {
    breakfast: 'Завтрак',
    lunch: 'Обед (в том числе контейнер)',
    dinner: 'Ужин',
    snack: 'Перекус',
  };

  const dates = Array.from(new Set(slots.map((s) => s.date))).sort();
  const lines: string[] = ['План питания Ю-Баланс и покупки', ''];

  dates.forEach((date) => {
    lines.push(`— ${formatShortRuDate(date)} (${date}) —`);
    const daySlots = slots.filter((s) => s.date === date);
    daySlots.forEach((slot) => {
      const r = recipesById[slot.recipeId];
      if (!r) return;
      const boxNote = slot.isLunchbox ? ' [в контейнер на работу]' : '';
      lines.push(
        `• ${mealNames[slot.mealType] || slot.mealType}: ${r.title}${boxNote} (${r.perServing.calories} ккал)`
      );
    });
    lines.push('');
  });

  if (shoppingItems.length > 0) {
    lines.push('Список покупок:');
    shoppingItems.forEach((item) => {
      const mark = item.checked ? '☑' : '☐';
      lines.push(
        `${mark} ${item.name} — ${Math.round(item.totalGrams)} г (${item.measures[0] || ''})`
      );
    });
  }

  return lines.join('\n');
}

export function formatDailySummaryForAppleNotes(
  log: DailyLog,
  profile: UserProfile
): string {
  const totals = log.entries.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      fat: acc.fat + item.fat,
      saturatedFat: acc.saturatedFat + item.saturatedFat,
      carbs: acc.carbs + item.carbs,
      fiber: acc.fiber + item.fiber,
    }),
    { calories: 0, protein: 0, fat: 0, saturatedFat: 0, carbs: 0, fiber: 0 }
  );

  const mealLabels: Record<string, string> = {
    breakfast: 'Завтрак',
    lunch: 'Обед',
    dinner: 'Ужин',
    snack: 'Перекус',
  };

  const lines: string[] = [
    `Дневник Ю-Баланс — ${log.date}`,
    `Итого за день: ${Math.round(totals.calories)} / ${profile.dailyCalories} ккал`,
    `Белки: ${Math.round(totals.protein)} г · Жиры: ${Math.round(totals.fat)} г (насыщ. ${totals.saturatedFat.toFixed(1)}/${profile.satFatLimitG} г)`,
    `Углеводы: ${Math.round(totals.carbs)} г · Клетчатка: ${totals.fiber.toFixed(1)}/${profile.fiberTargetG} г`,
    `Вода: ${log.waterMl} / ${profile.waterTargetMl} мл`,
    '',
    'Приёмы пищи:',
  ];

  if (log.entries.length === 0) {
    lines.push('☐ Пока нет записей за этот день');
  } else {
    log.entries.forEach((e) => {
      lines.push(
        `• ${mealLabels[e.mealType] || e.mealType}: ${e.name} — ${e.grams} г (${e.householdMeasure}), ${Math.round(e.calories)} ккал`
      );
    });
  }

  if (log.completedWorkouts.length > 0) {
    lines.push('', `Выполнено тренировок/разминок: ${log.completedWorkouts.length}`);
  }

  if (typeof log.weightKg === 'number') {
    lines.push(`Вес (плавный тренд): ${log.weightKg.toFixed(1)} кг`);
  }

  if (log.feelGoodWins && log.feelGoodWins.length > 0) {
    lines.push(`Побед заботы о себе сегодня: ${log.feelGoodWins.length}`);
  }

  if (log.eveningGratitude) {
    lines.push(`Вечерняя благодарность себе: ${log.eveningGratitude}`);
  }
  if (log.eveningKitchenClosed) {
    lines.push('Кухня закрыта на ночь с теплом: да');
  }
  if (log.eveningTeaDone) {
    lines.push('Тёплый вечерний напиток: выпит');
  }

  return lines.join('\n');
}

export function formatProductForAppleNotes(product: StoreProduct): string {
  return [
    `${product.name}`,
    `Оценка для холестерина: ${product.cholesterolLabel}`,
    `Порция: ${product.householdPortion.label}`,
    `На 100 г: ${product.per100g.calories} ккал · Б ${product.per100g.protein} г · Ж ${product.per100g.fat} г (насыщ. ${product.per100g.saturatedFat} г) · У ${product.per100g.carbs} г · Клетчатка ${product.per100g.fiber} г`,
    '',
    `Польза: ${product.whatItIs}`,
    `С чем сочетать: ${product.combineWith}`,
    `Почему ограничивать / риски: ${product.whyNotOrLimit} ${product.risks}`,
    `Оптимальная доза: ${product.dailyDoseText}`,
  ].join('\n');
}

export function formatWorkoutForAppleNotes(plan: WorkoutPlan): string {
  return [
    `${plan.title} (${plan.durationMin} мин)`,
    `${plan.subtitle}`,
    '',
    'План упражнений:',
    ...plan.exercises.map(
      (ex, i) =>
        `☐ ${i + 1}. ${ex.name} (${ex.durationSec} сек · ${ex.repsOrCue}) — ${ex.technique}`
    ),
    '',
    `Забота о себе: ${plan.careNote}`,
  ].join('\n');
}

export async function shareToAppleNotes(
  title: string,
  text: string
): Promise<'shared' | 'copied' | 'cancelled'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  await copyTextToClipboard(text);
  return 'copied';
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
