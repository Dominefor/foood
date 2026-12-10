import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Coffee,
  HeartHandshake,
  HardDriveDownload,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { assetUrl } from '../utils/assets';
import { playBambooTapSound } from '../utils/sounds';

interface AppTourModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TourStep {
  title: string;
  subtitle: string;
  description: string;
  bullets: string[];
  icon: React.ComponentType<{ className?: string }>;
  image?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Добро пожаловать в «Ю-Баланс»',
    subtitle: '裕 · 湯 · 夢 — душевный покой, согревающее тепло и гармония без диет',
    description:
      '«Ю-Баланс» создан для тебя: здесь объединяются твоё имя, центр Юмэ (夢 — мечта), иероглифы 裕 (Yu — душевный покой и изобилие) и 湯 (Yu — согревающее тепло чая). Всё собрано под твой вкус и ритм в Екатеринбурге: азиатская и домашняя кухня, забота о сосудах, разминки и поддержка.',
    bullets: [
      'Все записи хранятся прямо в телефоне — приложение работает даже без интернета.',
      'В настройках профиля можно подобрать комфортный ориентир калорий и белка (в г или г/кг веса).',
    ],
    icon: Sparkles,
    image: '/src/assets/images/hero_zen_tea_1796900681204.jpg',
  },
  {
    title: 'Если день тяжёлый — «Режим бережного дня»',
    subtitle: 'Поддержка, когда нет сил на готовку и сложные решения',
    description:
      'Включай «Режим бережного дня» одним касанием на главной странице. Приложение уберёт давление цифр, предложит простые блюда без плиты за 5 минут и 2-минутную дыхательную паузу.',
    bullets: [
      'Тёплая дыхательная практика 4–4–6 за пару минут снимает зажим шеи и снижает кортизол.',
      'В разделе «Движение» есть 5-минутный комплекс «Антистресс в кабинете директора» прямо за столом.',
    ],
    icon: HeartHandshake,
    image: '/src/assets/images/zen_antistress_tea_1796903063056.jpg',
  },
  {
    title: 'Ела в кафе или хочется «просто пожеваться»?',
    subtitle: 'Реальная жизнь без срывов и калькулятора за столом',
    description:
      'Не обязательно взвешивать ресторанную тарелку или бороться с тягой похрустеть за компьютером. На главной странице есть два быстрых помощника.',
    bullets: [
      'Кнопка «Ела в кафе» — готовые блюда кафе (поке, том-ям, роллы, сырники, бизнес-ланч) с выбором порции или быстрой записью за 5 секунд.',
      'Кнопка «Хочется пожеваться?» — проверенные хрустящие, белковые и тёплые к чаю варианты на 55–160 ккал.',
    ],
    icon: Coffee,
    image: '/src/assets/images/cafe_smart_bowl_1796903063505.jpg',
  },
  {
    title: '130+ рецептов, магазин у дома и план на 3 дня',
    subtitle: 'Пересчёт порций, таймер и список покупок в Заметки iPhone',
    description:
      'В «Рецептах» можно фильтровать блюда по кухне, времени или включить фильтр «У дома (5–10 мин)» из самых обычных продуктов. Если съела блюдо сегодня — завтра удобно забрать оставшуюся порцию в контейнер.',
    bullets: [
      'Нажимай на 1, 2, 3 или 4 порции — все граммы и ложки пересчитаются автоматически.',
      'Во вкладке «План на 1–3 дня» собирается готовое меню и единый список покупок с выгрузкой в Заметки iPhone.',
    ],
    icon: UtensilsCrossed,
    image: '/src/assets/images/cuisine_european_salmon_1796903061257.jpg',
  },
  {
    title: 'Энциклопедия продуктов и кликабельные нутриенты',
    subtitle: 'Нажимай на любой элемент — узнаешь риски, дозы и сочетания',
    description:
      'В разделе «Продукты» собрано 88 продуктов из обычного и азиатского магазина. Каждую карточку можно разобрать по полочкам и сразу записать в дневник.',
    bullets: [
      'Любой нутриент (белок, насыщенные жиры, клетчатка, омега-3, соль) нажимается — открывается понятная памятка для сосудов.',
      'Недельные графики на главной показывают мягкий баланс за 7 дней по калориям, воде, клетчатке и жирам.',
    ],
    icon: BookOpen,
    image: '/src/assets/images/store_market_basket_1796903063733.jpg',
  },
  {
    title: 'Звуки заботы, Заметки и резервная копия',
    subtitle: 'Чтобы ничего не потерялось в телефоне',
    description:
      'Капли воды при отметке питья и мягкий бамбук отзываются тактильно — если захочется тишины, звук легко отключить в «Профиле».',
    bullets: [
      'Кнопка «В Заметки» сохраняет рецепт, список покупок или итог дня в стандартные Заметки iPhone.',
      'Раз в неделю сохраняй JSON-копию в «Файлы» — так дневник и свои рецепты останутся с тобой навсегда.',
    ],
    icon: HardDriveDownload,
  },
];

export const AppTourModal: React.FC<AppTourModalProps> = ({ isOpen, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [brokenImg, setBrokenImg] = useState<Record<number, boolean>>({});

  if (!isOpen) return null;

  const step = TOUR_STEPS[stepIdx];
  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const handleClose = () => {
    playBambooTapSound();
    setStepIdx(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {step.image && !brokenImg[stepIdx] ? (
          <div className="relative h-44 sm:h-48 w-full bg-stone-900 overflow-hidden">
            <img
              src={assetUrl(step.image)}
              alt={step.title}
              referrerPolicy="no-referrer"
              onError={() => setBrokenImg((prev) => ({ ...prev, [stepIdx]: true }))}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <button
              type="button"
              onClick={handleClose}
              aria-label="Закрыть гид"
              className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-black/45 text-white hover:bg-black/65"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-3 left-5 right-5 flex items-center gap-2 text-xs text-[#EFECE6]">
              <Icon className="w-4 h-4 text-[#D4B98C]" />
              <span>
                Шаг {stepIdx + 1} из {TOUR_STEPS.length} · Гид по «Ю-Балансу»
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#D4B98C]">
              <Icon className="w-4 h-4" />
              <span>
                Шаг {stepIdx + 1} из {TOUR_STEPS.length} · Гид по «Ю-Балансу»
              </span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Закрыть гид"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="p-6 space-y-4">
          {/* Индикаторы шагов */}
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Перейти к шагу ${idx + 1}`}
                onClick={() => {
                  playBambooTapSound();
                  setStepIdx(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx
                    ? 'flex-1 bg-[#4B754A] dark:bg-[#85AD84]'
                    : idx < stepIdx
                      ? 'w-6 bg-[#4B754A]/45 dark:bg-[#85AD84]/45'
                      : 'w-6 bg-stone-300 dark:bg-stone-700'
                }`}
              />
            ))}
          </div>

          <div>
            <p className="text-xs text-[#4B754A] dark:text-[#85AD84] font-medium">
              {step.subtitle}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1E211E] dark:text-[#EFECE6] leading-tight">
              {step.title}
            </h2>
            <p className="mt-2.5 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              {step.description}
            </p>
          </div>

          <ul className="space-y-2 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
            {step.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                <CalendarDays className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84] shrink-0 mt-0.5 hidden" />
                <span className="font-mono-num text-xs text-[#4B754A] dark:text-[#85AD84] mt-0.5 shrink-0">
                  •
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex items-center justify-between gap-3">
            {isFirst ? (
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-3 text-xs font-medium text-stone-500 hover:text-[#1E211E] dark:hover:text-[#EFECE6]"
              >
                Пропустить
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setStepIdx((i) => Math.max(0, i - 1));
                }}
                className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] inline-flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Назад</span>
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <span>Дальше</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-5 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <Activity className="w-4 h-4" />
                <span>Начать пользоваться</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
