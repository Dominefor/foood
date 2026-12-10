import React from 'react';
import type { Recipe, RecipeCuisine } from '../types';

type DishMotif =
  | 'soup'
  | 'porridge'
  | 'fish'
  | 'tofu_noodles'
  | 'eggs'
  | 'dessert_cottage'
  | 'salad'
  | 'poultry_meat'
  | 'toast_sandwich'
  | 'drink_smoothie';

const CUISINE_ACCENT_LABEL: Record<RecipeCuisine, string> = {
  japanese: 'Японская кухня',
  chinese: 'Китайская кухня',
  russian: 'Русская кухня',
  european: 'Европейская кухня',
};

const MOTIF_STYLES: Record<
  DishMotif,
  {
    bgClass: string;
    strokeClass: string;
    accentFill: string;
    dishLabel: string;
  }
> = {
  soup: {
    bgClass:
      'from-[#EFE8DC] via-[#E8DFCE] to-[#DFD3BF] dark:from-[#1D201B] dark:via-[#22251F] dark:to-[#181B17]',
    strokeClass: 'text-[#6A5A45] dark:text-[#D4B98C]',
    accentFill: 'fill-[#C97B63]/25 dark:fill-[#C97B63]/20',
    dishLabel: 'Тёплый суп',
  },
  porridge: {
    bgClass:
      'from-[#F2ECE1] via-[#EAE1D0] to-[#E2D6C1] dark:from-[#1E211D] dark:via-[#252822] dark:to-[#191B18]',
    strokeClass: 'text-[#736149] dark:text-[#D4B98C]',
    accentFill: 'fill-[#D4B98C]/35 dark:fill-[#D4B98C]/20',
    dishLabel: 'Уютная каша',
  },
  fish: {
    bgClass:
      'from-[#E6ECEB] via-[#DCE5E4] to-[#D2DDDD] dark:from-[#172022] dark:via-[#1C2628] dark:to-[#151C1D]',
    strokeClass: 'text-[#3F636B] dark:text-[#86B0B8]',
    accentFill: 'fill-[#5B8A8B]/22 dark:fill-[#7DB2B3]/20',
    dishLabel: 'Рыба и морепродукты',
  },
  tofu_noodles: {
    bgClass:
      'from-[#E8EDE5] via-[#DEE6DA] to-[#D4DFCF] dark:from-[#19211A] dark:via-[#1F2920] dark:to-[#161D17]',
    strokeClass: 'text-[#4B754A] dark:text-[#85AD84]',
    accentFill: 'fill-[#4B754A]/20 dark:fill-[#85AD84]/20',
    dishLabel: 'Вок, лапша или тофу',
  },
  eggs: {
    bgClass:
      'from-[#F3EDE0] via-[#ECE3CF] to-[#E5D9BE] dark:from-[#211F19] dark:via-[#28251E] dark:to-[#1B1915]',
    strokeClass: 'text-[#8C6D3F] dark:text-[#E0C38E]',
    accentFill: 'fill-[#D9A74A]/25 dark:fill-[#D9A74A]/22',
    dishLabel: 'Яйца и омлеты',
  },
  dessert_cottage: {
    bgClass:
      'from-[#F2E9E4] via-[#EBDED8] to-[#E3D2CA] dark:from-[#231D1C] dark:via-[#2A2220] dark:to-[#1C1716]',
    strokeClass: 'text-[#9B5748] dark:text-[#D99B8C]',
    accentFill: 'fill-[#C97B63]/22 dark:fill-[#D98B74]/22',
    dishLabel: 'К чаю и творожное',
  },
  salad: {
    bgClass:
      'from-[#E8EFE4] via-[#DDE8D8] to-[#D1E1CB] dark:from-[#182219] dark:via-[#1E2A20] dark:to-[#151C15]',
    strokeClass: 'text-[#436D42] dark:text-[#88B587]',
    accentFill: 'fill-[#4B754A]/22 dark:fill-[#85AD84]/20',
    dishLabel: 'Свежий салат и боул',
  },
  poultry_meat: {
    bgClass:
      'from-[#EEE7DF] via-[#E5DBD0] to-[#DCCFC2] dark:from-[#211E1B] dark:via-[#27231F] dark:to-[#1A1715]',
    strokeClass: 'text-[#735645] dark:text-[#D4B09A]',
    accentFill: 'fill-[#A6785E]/22 dark:fill-[#D4B09A]/18',
    dishLabel: 'Сытное горячее',
  },
  toast_sandwich: {
    bgClass:
      'from-[#EFEAE0] via-[#E7DFD1] to-[#DED4C2] dark:from-[#201E19] dark:via-[#27241E] dark:to-[#191714]',
    strokeClass: 'text-[#7A6345] dark:text-[#D4B98C]',
    accentFill: 'fill-[#D4B98C]/30 dark:fill-[#D4B98C]/20',
    dishLabel: 'Тосты и быстрый перекус',
  },
  drink_smoothie: {
    bgClass:
      'from-[#E7EEE8] via-[#DCE7DE] to-[#D0DFD3] dark:from-[#17211B] dark:via-[#1D2921] dark:to-[#141C17]',
    strokeClass: 'text-[#446D53] dark:text-[#86B396]',
    accentFill: 'fill-[#4B754A]/20 dark:fill-[#85AD84]/20',
    dishLabel: 'Напиток и смузи',
  },
};

function detectDishMotif(recipe: Recipe): DishMotif {
  const title = recipe.title.toLowerCase();
  const ingText = recipe.ingredients.map((i) => i.name.toLowerCase()).join(' ');
  const full = `${title} ${ingText}`;

  // 1. Напитки и стаканы (но не овсянка на кефире и не холодные супы типа окрошки)
  if (
    /(смузи|латте|матча-латте|коктейль|напиток|вечерний стакан|ряженк)/.test(title) ||
    (/(кефир|чай)/.test(title) &&
      !/(окрошк|свекольник|пирог|гречк|овсянк|яйц)/.test(title))
  ) {
    return 'drink_smoothie';
  }

  // 2. Супы и бульоны (целые слова/корни без ложных совпадений вроде «успокаивающий» -> «щи»)
  if (
    recipe.category === 'soup' ||
    /(^|[\s«(])(суп|суп-пюре|крем-суп|борщ|щи|уха|мисо-суп|том-ям|рамен|окрошка|рассольник|солянка|бульон|фо бо|холодник|минестроне|свекольник)([\s»,):\-]|$)/.test(
      title
    )
  ) {
    return 'soup';
  }

  // 3. Каши, овсянка, пудинги, сладкая гречка с ягодами
  if (
    /(овсянк|каша|перлотто|пшённ|рисовая каша|гречка с молоком|киноа с|пудинг|чиа-пудинг|гранол)/.test(
      title
    ) ||
    (/(гречк)/.test(title) && /(ягод|молоко|кефир)/.test(title))
  ) {
    return 'porridge';
  }

  // 4. Тосты, брускетты, хлебцы (кроме роллов без хлеба и тарелки/икры)
  if (
    /(тост|брускет|сэндвич|бутерброд|лаваш|ролл в|шаурма)/.test(title) &&
    !/(роллы из огурц)/.test(title)
  ) {
    return 'toast_sandwich';
  }

  // 5. Яйца, омлеты, овсяноблины, панкейки, оладьи, фриттаты
  if (
    /(омлет|яичниц|шакшук|фриттат|скрэмбл|пашот|овсяноблин|оладьи|панкейки|яйца в чёрном чае|томаты с мягким яйцом|сковорода с фасолью.*яйц|фасоль с яйцами)/.test(
      title
    ) &&
    !/(гречка с яйцом|салат|тарелка директора)/.test(title)
  ) {
    return 'eggs';
  }

  // 6. Сладкие/десертные блюда из творога, яблок, груш и муссов (исключая солёные боулы с огурцом/зеленью)
  if (
    /(сырник|запеканк|творожн|яблоко|яблоки|груша|груши|мусс|панакота|суфле|десерт|чизкейк|крамбл|вареники|парфе)/.test(
      title
    ) &&
    !/(солён|огурц|редис|укроп|рыб|куриц|индейк|говяд|гречк|салат|рулетики|тофу-запеканк)/.test(
      title
    )
  ) {
    return 'dessert_cottage';
  }

  // 7. Рыба и морепродукты
  if (
    /(лосос|сёмг|форел|треск|минта|тунец|тунц|скумбри|горбуш|судак|сибас|дорадо|креветк|кальмар|мидии|рыб|сельдь|селёдк|кижуч)/.test(
      title
    )
  ) {
    return 'fish';
  }

  // 8. Азиатская лапша, тофу, вок, стир-фрай
  if (
    /(тофу|соба|удон|фунчоз|вок|стир-фрай|лапш|эдамаме|бибимбап|тяхан|гёдза|димсам|ширатаки|спринг-роллы)/.test(
      title
    )
  ) {
    return 'tofu_noodles';
  }

  // 9. Салаты, свежие боулы, закуски (включая солёный творожный боул с огурцом)
  if (
    recipe.category === 'snack' ||
    /(салат|винегрет|боул|поке|хумус|мезе|тарелка директора|закуск|битые огурцы|капустн|лодочки|икра|рулетики)/.test(
      title
    )
  ) {
    return 'salad';
  }

  // 10. Горячие основные блюда (птица, мясо, рагу, запечённые овощи, сытные крупы)
  if (
    /(куриц|курин|индейк|говяд|телят|голубц|митбол|тефтел|котлет|зразы|перцы|гречк|перловк|плов|рагу|рататуй|пирог|нут со шпинатом)/.test(
      full
    )
  ) {
    return 'poultry_meat';
  }

  if (recipe.category === 'breakfast') return 'porridge';
  return 'salad';
}

const MotifArtwork: React.FC<{ motif: DishMotif; strokeClass: string; accentFill: string }> = ({
  motif,
  strokeClass,
  accentFill,
}) => {
  switch (motif) {
    case 'soup':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="48" r="36" className={accentFill} />
          <path
            d="M64 26c0-5 5-6 4-11M80 23c0-5 5-6 4-11M96 26c0-5 5-6 4-11"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M36 48h88c0 22-17 34-44 34S36 70 36 48Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M58 82h44" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M46 48c9-4 20-3 34 0s25 4 34 0"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M104 35l24-12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="70" cy="57" r="4" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
          <circle cx="91" cy="59" r="3" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
        </svg>
      );

    case 'porridge':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="50" r="36" className={accentFill} />
          <path
            d="M38 50h84c0 20-16 31-42 31S38 70 38 50Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M62 81h36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M46 50c7-11 20-16 34-16s27 5 34 16"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="70" cy="43" r="4.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="84" cy="40" r="3.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="95" cy="44" r="4" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M105 38l22-14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M72 22c0-4 4-5 3-9M88 20c0-4 4-5 3-9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.6"
          />
        </svg>
      );

    case 'fish':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <ellipse cx="80" cy="52" rx="52" ry="28" className={accentFill} />
          <ellipse
            cx="80"
            cy="52"
            rx="52"
            ry="28"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M48 54c12-12 36-13 54-3 5 3 8 7 8 10-8 5-28 9-49 5-8-2-13-6-13-12Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M62 49l10 12M75 47l10 13M88 48l9 11"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <circle cx="110" cy="42" r="8" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M110 34v16M102 42h16"
            stroke="currentColor"
            strokeWidth="1.2"
            opacity="0.65"
          />
          <path
            d="M44 40c5-7 13-9 19-6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'tofu_noodles':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="50" r="35" className={accentFill} />
          <path
            d="M38 49h84c0 20-16 32-42 32S38 69 38 49Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="55" y="37" width="15" height="12" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <rect x="74" y="34" width="15" height="15" rx="2" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M46 49c6-5 12-5 18 0s12 5 18 0 12-5 18 0 10 4 14 0"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M96 34l32-16M100 39l32-12"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'eggs':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="51" r="35" className={accentFill} />
          <circle cx="80" cy="51" r="35" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M58 51c0-10 9-19 20-18 11 1 25 6 25 18 0 10-10 17-23 17-12 0-22-7-22-17Z"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <circle cx="77" cy="50" r="8.5" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M92 38c6-5 12-4 15 1-5 5-10 5-15-1Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="62" cy="61" r="3.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );

    case 'dessert_cottage':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <ellipse cx="80" cy="54" rx="46" ry="26" className={accentFill} />
          <ellipse cx="80" cy="54" rx="46" ry="26" stroke="currentColor" strokeWidth="1.8" />
          <ellipse cx="70" cy="54" rx="16" ry="9" stroke="currentColor" strokeWidth="1.8" />
          <ellipse cx="94" cy="49" rx="14" ry="8" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="80" cy="39" r="4" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="91" cy="37" r="3.5" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M84 33c3-6 10-8 14-5-2 6-8 8-14 5Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'salad':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="50" r="35" className={accentFill} />
          <path
            d="M38 51h84c-2 19-18 30-42 30S40 70 38 51Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M52 50c-3-11 6-20 16-15 4-9 18-10 24-1 10-4 19 5 16 16"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="68" cy="44" r="4.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="92" cy="43" r="4.5" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M78 39c3-5 9-6 12-2"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'toast_sandwich':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <ellipse cx="80" cy="55" rx="48" ry="25" className={accentFill} />
          <path
            d="M46 43c0-8 6-13 18-13h22c12 0 18 5 18 13v22c0 4-3 7-7 7H53c-4 0-7-3-7-7V43Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M66 47c0-7 5-12 16-12h20c11 0 16 5 16 12v20c0 4-3 7-7 7H73c-4 0-7-3-7-7V47Z"
            stroke="currentColor"
            strokeWidth="1.8"
            className="fill-[#F7F4EE]/80 dark:fill-[#1B1F1C]/80"
          />
          <ellipse cx="92" cy="55" rx="11" ry="7" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="80" cy="46" r="3" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );

    case 'drink_smoothie':
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="52" r="34" className={accentFill} />
          <path
            d="M62 35h36l-4 43c-.5 4-4 7-9 7H75c-5 0-8.5-3-9-7l-4-43Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M65 47c5 2 10 2 15 0s10-2 15 0"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M93 20l-9 32"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="74" cy="59" r="3.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="85" cy="64" r="2.8" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M72 34c-2-5 2-9 7-8-1 4-3 7-7 8Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'poultry_meat':
    default:
      return (
        <svg viewBox="0 0 160 100" className={`w-36 h-24 ${strokeClass}`} fill="none">
          <circle cx="80" cy="50" r="35" className={accentFill} />
          <path
            d="M38 50h84c-2 20-18 31-42 31S40 70 38 50Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="70" cy="46" rx="17" ry="10" stroke="currentColor" strokeWidth="1.7" />
          <ellipse cx="94" cy="48" rx="13" ry="8" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M62 46h16M65 50h12"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M84 34c4-6 10-7 14-3"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="57" cy="39" r="2" fill="currentColor" opacity="0.5" />
          <circle cx="64" cy="35" r="1.5" fill="currentColor" opacity="0.5" />
          <circle cx="106" cy="40" r="2" fill="currentColor" opacity="0.5" />
        </svg>
      );
  }
};

export const RecipeCoverVisual: React.FC<{ recipe: Recipe }> = ({ recipe }) => {
  const motif = detectDishMotif(recipe);
  const style = MOTIF_STYLES[motif];

  return (
    <div
      className={`relative h-40 w-full bg-gradient-to-br ${style.bgClass} overflow-hidden border-b border-stone-200/70 dark:border-stone-800/80 flex flex-col justify-between p-4`}
    >
      {/* Тонкие японские дуги фона (без водяных знаков и текста) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 120"
        className={`absolute inset-0 w-full h-full opacity-[0.14] dark:opacity-[0.12] pointer-events-none ${style.strokeClass}`}
        fill="none"
      >
        <circle cx="205" cy="18" r="46" stroke="currentColor" strokeWidth="1" />
        <circle cx="205" cy="18" r="64" stroke="currentColor" strokeWidth="0.8" />
        <path
          d="M-10 104c40-24 85-24 125 0s85 24 135 0"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium text-stone-600/90 dark:text-stone-300/80">
        <span>{style.dishLabel}</span>
        <span>{CUISINE_ACCENT_LABEL[recipe.cuisine]}</span>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center">
        <MotifArtwork
          motif={motif}
          strokeClass={style.strokeClass}
          accentFill={style.accentFill}
        />
      </div>
    </div>
  );
};
