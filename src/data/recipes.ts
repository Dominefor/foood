import type { Recipe } from '../types';
import { CHINESE_RECIPES } from './recipesChinese';
import { CORNER_STORE_RECIPES } from './recipesCornerStore';
import { EUROPEAN_RECIPES } from './recipesEuropean';
import { JAPANESE_RECIPES } from './recipesJapanese';
import { RUSSIAN_RECIPES } from './recipesRussian';

export const PANTRY_OPTIONS: { key: string; label: string }[] = [
  { key: 'salmon', label: 'Лосось / рыба' },
  { key: 'cod', label: 'Треска / минтай / тунец' },
  { key: 'shrimp', label: 'Креветки' },
  { key: 'chicken', label: 'Курица / индейка' },
  { key: 'tofu', label: 'Тофу' },
  { key: 'eggs', label: 'Яйца' },
  { key: 'cottage_cheese', label: 'Творог / кефир / сыр' },
  { key: 'rice', label: 'Рис / киноа' },
  { key: 'soba', label: 'Лапша соба / паста' },
  { key: 'oats', label: 'Овсянка / хлебцы' },
  { key: 'buckwheat', label: 'Гречка / перловка' },
  { key: 'cucumber', label: 'Огурец / томат / перец' },
  { key: 'cabbage', label: 'Капуста / шпинат / свёкла' },
  { key: 'apple', label: 'Яблоки / ягоды / бананы' },
  { key: 'mushrooms', label: 'Грибы / шиитаке' },
  { key: 'avocado', label: 'Авокадо' },
  { key: 'edamame', label: 'Эдамаме / фасоль / чечевица' },
  { key: 'nori', label: 'Нори / вакаме' },
  { key: 'soy_sauce', label: 'Соевый соус / мисо' },
  { key: 'sesame_oil', label: 'Кунжутное масло' },
  { key: 'olive_oil', label: 'Оливковое масло' },
  { key: 'sesame', label: 'Кунжут / орехи / лён' },
];

const EXTRA_ZEN_RECIPES: Recipe[] = [
  {
    id: 'jp-matcha-oats-flax',
    title: 'Тёплая утренняя овсянка с матчей, ягодами и семенами льна',
    subtitle: 'Мягкий анти-холестериновый завтрак за 12 минут',
    cuisine: 'japanese',
    category: 'breakfast',
    prepTimeMin: 12,
    difficulty: 'simple',
    servings: 1,
    image: '/src/assets/images/hero_zen_tea_1796900681204.jpg',
    lunchboxFriendly: true,
    cornerStoreSimple: true,
    cholesterolFriendly: true,
    cholesterolNote:
      'Бета-глюкан овсянки и молотое семя льна мягко связывают желчные кислоты с утра.',
    perServing: { calories: 355, protein: 18, fat: 10.5, saturatedFat: 1.9, carbs: 45, fiber: 8.6, sodiumMg: 65, cholesterolMg: 8 },
    ingredients: [
      { name: 'Геркулес долгой варки (15–20 мин)', grams: 45, householdMeasure: '4 ст. л.', pantryKey: 'oats' },
      { name: 'Молоко 1,5% и вода 50/50', grams: 220, householdMeasure: '1 стакан' },
      { name: 'Творог 2–5% или греческий йогурт', grams: 100, householdMeasure: '3,5 ст. л.', pantryKey: 'cottage_cheese' },
      { name: 'Ягоды замороженные или свежие', grams: 70, householdMeasure: '3 ст. л.', pantryKey: 'apple' },
      { name: 'Молотое семя льна + чай матча (по желанию)', grams: 12, householdMeasure: '1 ст. л. льна + 1/2 ч. л. матчи', pantryKey: 'sesame' },
    ],
    steps: [
      'Сварите геркулес на смеси воды и молока 10–12 минут.',
      'Снимите с плиты, вмешайте молотый лён и взбитую с 2 ст. л. тёплой воды матчу.',
      'Подайте с ягодами и творогом или йогуртом рядом для долгой сытости.',
    ],
    chefTip: 'Хорошо переносится и в термоконтейнере, если берете завтрак с собой.',
  },
];

// Deduplicate by id safely
const rawCombined = [
  ...CORNER_STORE_RECIPES,
  ...JAPANESE_RECIPES,
  ...CHINESE_RECIPES,
  ...RUSSIAN_RECIPES,
  ...EUROPEAN_RECIPES,
  ...EXTRA_ZEN_RECIPES,
];

const seen = new Set<string>();
export const BUILTIN_RECIPES: Recipe[] = rawCombined.filter((r) => {
  if (seen.has(r.id)) return false;
  seen.add(r.id);
  return true;
});
