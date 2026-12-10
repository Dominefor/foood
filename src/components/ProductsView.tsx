import React, { useMemo, useState } from 'react';
import {
  Apple,
  BookOpen,
  Carrot,
  Coffee,
  Droplet,
  Drumstick,
  Fish,
  Info,
  LayoutGrid,
  Milk,
  Nut,
  Plus,
  Search,
  Share2,
  Sparkles,
  Wheat,
  X,
} from 'lucide-react';
import { NUTRIENT_GUIDES } from '../data/nutrients';
import { PRODUCT_CATEGORIES, STORE_PRODUCTS } from '../data/products';
import type {
  CholesterolImpact,
  FoodEntry,
  MealType,
  NutrientId,
  ProductCategory,
  StoreProduct,
} from '../types';
import { formatProductForAppleNotes } from '../utils/notesExport';
import { assetUrl } from '../utils/assets';
import { playBambooTapSound } from '../utils/sounds';

interface ProductsViewProps {
  selectedDate: string;
  onLogProduct: (entry: Omit<FoodEntry, 'id' | 'createdAt'>) => void;
  onInspectNutrient: (id: NutrientId) => void;
  onExportToNotes: (title: string, content: string, filename: string) => void;
}

const IMPACT_META: Record<CholesterolImpact, { textClass: string; prefix: string }> = {
  helpful: { textClass: 'text-[#4B754A] dark:text-[#85AD84]', prefix: 'Сосудам +' },
  neutral: { textClass: 'text-[#9A7B4F] dark:text-[#D4B98C]', prefix: 'Умеренно' },
  limit: { textClass: 'text-[#A64B35] dark:text-[#D98B74]', prefix: 'Ограничить' },
};

const CATEGORY_ICONS: Record<
  ProductCategory | 'all',
  React.ComponentType<{ className?: string }>
> = {
  all: LayoutGrid,
  fish: Fish,
  asian: Sparkles,
  vegetables: Carrot,
  fruits_berries: Apple,
  grains: Wheat,
  oils_sauces: Droplet,
  dairy_eggs: Milk,
  poultry_meat: Drumstick,
  nuts_seeds: Nut,
  drinks_tea: Coffee,
};

export const ProductsView: React.FC<ProductsViewProps> = ({
  selectedDate,
  onLogProduct,
  onInspectNutrient,
  onExportToNotes,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | 'all'>('all');
  const [impactFilter, setImpactFilter] = useState<'all' | 'helpful'>('all');
  const [activeProduct, setActiveProduct] = useState<StoreProduct | null>(null);
  const [portionGrams, setPortionGrams] = useState(100);
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [toast, setToast] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);

  const filteredProducts = useMemo(() => {
    return STORE_PRODUCTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (impactFilter === 'helpful' && p.cholesterolImpact !== 'helpful') return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.whatItIs.toLowerCase().includes(q) &&
          !p.combineWith.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [category, impactFilter, search]);

  const openProduct = (product: StoreProduct) => {
    playBambooTapSound();
    setActiveProduct(product);
    setPortionGrams(product.householdPortion.grams);
    setToast(null);
  };

  const handleLogActiveProduct = () => {
    if (!activeProduct) return;
    playBambooTapSound();
    const factor = portionGrams / 100;
    const isDefaultPortion = portionGrams === activeProduct.householdPortion.grams;
    onLogProduct({
      date: selectedDate,
      mealType,
      name: activeProduct.name,
      grams: portionGrams,
      householdMeasure: isDefaultPortion
        ? activeProduct.householdPortion.label
        : `${portionGrams} г`,
      calories: Math.round(activeProduct.per100g.calories * factor),
      protein: Math.round(activeProduct.per100g.protein * factor * 10) / 10,
      fat: Math.round(activeProduct.per100g.fat * factor * 10) / 10,
      saturatedFat: Math.round(activeProduct.per100g.saturatedFat * factor * 10) / 10,
      carbs: Math.round(activeProduct.per100g.carbs * factor * 10) / 10,
      fiber: Math.round(activeProduct.per100g.fiber * factor * 10) / 10,
      sodiumMg: Math.round((activeProduct.per100g.sodiumMg || 0) * factor),
      cholesterolMg: Math.round((activeProduct.per100g.cholesterolMg || 0) * factor),
      sourceType: 'product',
    });
    setToast(`Добавлено (${portionGrams} г) в дневник!`);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Баннер раздела */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-stone-500 dark:text-[#D4B98C]">
                {STORE_PRODUCTS.length} продуктов из обычного и азиатского магазина · КБЖУ, клетчатка и дозы в ложках
              </p>
              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Энциклопедия продуктов
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
                Нажми на любой продукт — внутри есть подробный разбор: влияние на холестерин, безопасная порция в ложках, риски и лучшие сочетания.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setImpactFilter('all');
                }}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium transition-colors ${
                  impactFilter === 'all'
                    ? 'bg-stone-900 text-white dark:bg-[#EFECE6] dark:text-[#121412]'
                    : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                }`}
              >
                Все ({STORE_PRODUCTS.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setImpactFilter('helpful');
                }}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium transition-colors ${
                  impactFilter === 'helpful'
                    ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                    : 'bg-[#F7F4EE] dark:bg-[#121412] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                }`}
              >
                Снижают холестерин
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[160px] bg-stone-900">
            {!bannerImgError ? (
              <img
                src={assetUrl('/src/assets/images/store_market_basket_1796903063733.jpg')}
                alt="Свежие овощи, зелень, яблоки, авокадо и баночка с тофу из магазина у дома"
                referrerPolicy="no-referrer"
                onError={() => setBannerImgError(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B1F1C] to-[#263025] p-6">
                <span className="font-display text-2xl text-[#D4B98C]">Полка осознанного выбора</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Поиск и категории */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Найти продукт (лосось, тофу, овсянка, свёкла, яблоки, кефир, нори)..."
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-sm text-[#1E211E] dark:text-[#EFECE6] placeholder:text-stone-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {PRODUCT_CATEGORIES.map((c) => {
            const CatIcon = CATEGORY_ICONS[c.id];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setCategory(c.id);
                }}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  category === c.id
                    ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                    : 'bg-white dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                }`}
              >
                <CatIcon className="w-3.5 h-3.5" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Сетка продуктов */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((product) => {
          const meta = IMPACT_META[product.cholesterolImpact];
          const CatIcon = CATEGORY_ICONS[product.category];
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => openProduct(product)}
              className="text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1F1C] p-5 hover:border-[#4B754A]/60 dark:hover:border-[#85AD84]/60 transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${meta.textClass}`}>
                    {meta.prefix} · {product.cholesterolLabel}
                  </span>
                  <CatIcon className="w-4 h-4 text-stone-400 dark:text-stone-500 shrink-0" />
                </div>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-snug">
                  {product.name}
                </h2>
                <p className="mt-1.5 text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                  {product.whatItIs}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-200/70 dark:border-stone-800/80 space-y-1">
                <div className="font-mono-num text-xs text-[#1E211E] dark:text-[#EFECE6]">
                  100 г: {product.per100g.calories} ккал · Б {product.per100g.protein} г · Ж{' '}
                  {product.per100g.fat} г · Клетч. {product.per100g.fiber} г
                </div>
                <div className="text-xs text-stone-500 dark:text-[#D4B98C]">
                  Мера: {product.householdPortion.label}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Подробная карточка продукта с интерактивным разбором элементов */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <p className={`text-xs font-medium ${IMPACT_META[activeProduct.cholesterolImpact].textClass}`}>
                  {activeProduct.cholesterolLabel} · мера: {activeProduct.householdPortion.label}
                </p>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  {activeProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Закрыть карточку продукта"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Интерактивные элементы (нажмите на любой, чтобы открыть памятку) */}
            <div className="mt-4">
              <p className="text-xs text-stone-500 dark:text-stone-400 mb-2">
                Нажмите на любой нутриент на 100 г, чтобы прочитать риски и сочетания:
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  { id: 'calories' as NutrientId, label: 'Ккал', val: `${activeProduct.per100g.calories}` },
                  { id: 'protein' as NutrientId, label: 'Белки', val: `${activeProduct.per100g.protein} г` },
                  { id: 'fat' as NutrientId, label: 'Жиры', val: `${activeProduct.per100g.fat} г` },
                  { id: 'saturatedFat' as NutrientId, label: 'Насыщ.', val: `${activeProduct.per100g.saturatedFat} г` },
                  { id: 'carbs' as NutrientId, label: 'Углев.', val: `${activeProduct.per100g.carbs} г` },
                  { id: 'fiber' as NutrientId, label: 'Клетч.', val: `${activeProduct.per100g.fiber} г` },
                ].map((cell) => (
                  <button
                    key={cell.id}
                    type="button"
                    onClick={() => onInspectNutrient(cell.id)}
                    className="min-h-[58px] p-2.5 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 hover:border-[#4B754A] dark:hover:border-[#85AD84] text-left transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                      <span>{cell.label}</span>
                      <Info className="w-3 h-3" />
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                      {cell.val}
                    </div>
                  </button>
                ))}
              </div>

              {/* Ссылка на профильные нутриенты этого продукта */}
              <div className="mt-2.5 flex flex-wrap gap-2">
                {activeProduct.nutrientIds.map((nid) => (
                  <button
                    key={nid}
                    type="button"
                    onClick={() => onInspectNutrient(nid)}
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-[#4B754A]/10 dark:bg-[#85AD84]/15 text-xs font-medium text-[#4B754A] dark:text-[#85AD84] inline-flex items-center gap-1.5 hover:opacity-80"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Разбор: {NUTRIENT_GUIDES[nid].shortName}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Разбор продукта */}
            <div className="mt-5 space-y-4 text-sm leading-relaxed">
              <section className="pt-3 border-t border-stone-200 dark:border-stone-800">
                <h4 className="text-xs font-semibold text-stone-500 dark:text-[#D4B98C] mb-1">
                  Что это и чем полезно
                </h4>
                <p className="text-stone-700 dark:text-stone-300">{activeProduct.whatItIs}</p>
              </section>

              <section className="pt-3 border-t border-stone-200 dark:border-stone-800">
                <h4 className="text-xs font-semibold text-stone-500 dark:text-[#D4B98C] mb-1">
                  Доза и граммовки в день
                </h4>
                <p className="text-stone-700 dark:text-stone-300">{activeProduct.dailyDoseText}</p>
              </section>

              <section className="pt-3 border-t border-stone-200 dark:border-stone-800">
                <h4 className="text-xs font-semibold text-stone-500 dark:text-[#D4B98C] mb-1">
                  С чем идеально сочетать
                </h4>
                <p className="text-stone-700 dark:text-stone-300">{activeProduct.combineWith}</p>
              </section>

              <section className="pt-3 border-t border-stone-200 dark:border-stone-800">
                <h4 className="text-xs font-semibold text-[#A64B35] dark:text-[#D98B74] mb-1">
                  Риски и почему не стоит перебирать
                </h4>
                <p className="text-stone-700 dark:text-stone-300">
                  {activeProduct.risks} {activeProduct.whyNotOrLimit}
                </p>
              </section>
            </div>

            {/* Запись в дневник */}
            <div className="mt-6 pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPortionGrams(activeProduct.householdPortion.grams)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-medium ${
                    portionGrams === activeProduct.householdPortion.grams
                      ? 'bg-stone-900 text-white dark:bg-[#EFECE6] dark:text-[#121412]'
                      : 'bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {activeProduct.householdPortion.label}
                </button>
                <button
                  type="button"
                  onClick={() => setPortionGrams(100)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-medium ${
                    portionGrams === 100
                      ? 'bg-stone-900 text-white dark:bg-[#EFECE6] dark:text-[#121412]'
                      : 'bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  100 г
                </button>
                <input
                  type="number"
                  min={1}
                  value={portionGrams}
                  onChange={(e) => setPortionGrams(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 min-h-[40px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
                <span className="text-xs text-stone-500">г</span>
                <span className="ml-auto font-mono-num text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  = {Math.round((activeProduct.per100g.calories * portionGrams) / 100)} ккал
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-xs text-[#1E211E] dark:text-[#EFECE6]"
                >
                  <option value="breakfast">Завтрак</option>
                  <option value="lunch">Обед</option>
                  <option value="dinner">Ужин</option>
                  <option value="snack">Перекус</option>
                </select>
                <button
                  type="button"
                  onClick={handleLogActiveProduct}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
                >
                  <Plus className="w-4 h-4" />
                  <span>Записать в дневник</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onExportToNotes(
                      activeProduct.name,
                      formatProductForAppleNotes(activeProduct),
                      `${activeProduct.id}.txt`
                    )
                  }
                  className="min-h-[44px] px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
                  <span>В Заметки</span>
                </button>
              </div>

              {toast && (
                <p className="text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">{toast}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
