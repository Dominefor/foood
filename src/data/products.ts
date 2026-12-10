import type { ProductCategory, StoreProduct } from '../types';
import { EXTRA_STORE_PRODUCTS } from './productsExtra';

export const PRODUCT_CATEGORIES: { id: ProductCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Все продукты' },
  { id: 'fish', label: 'Рыба и море' },
  { id: 'asian', label: 'Азиатская полка' },
  { id: 'vegetables', label: 'Овощи и грибы' },
  { id: 'fruits_berries', label: 'Фрукты и ягоды' },
  { id: 'grains', label: 'Крупы и бобы' },
  { id: 'oils_sauces', label: 'Масла и соусы' },
  { id: 'dairy_eggs', label: 'Молочное и яйца' },
  { id: 'poultry_meat', label: 'Птица и мясо' },
  { id: 'nuts_seeds', label: 'Орехи и семена' },
  { id: 'drinks_tea', label: 'Чай и какао' },
];

const CORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'salmon',
    name: 'Лосось / сёмга или кижуч (филе)',
    category: 'fish',
    pantryKey: 'salmon',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Полезен для сосудов',
    per100g: { calories: 182, protein: 20.4, fat: 10.8, saturatedFat: 2.1, carbs: 0, fiber: 0, sodiumMg: 55, cholesterolMg: 55 },
    householdPortion: { label: '1 порция филе (130 г)', grams: 130 },
    whatItIs:
      'Морская рыба с высокой концентрацией Омега-3 (ЭПК и ДГК). Помогает повышать «хороший» холестерин ЛПВП и снижать триглицериды. Для Екатеринбурга отлично подходит и более постный дикий кижуч или нерка из заморозки.',
    risks:
      'В копчёной и слабосолёной рыбе очень много натрия (до 1500 мг на 100 г), что вызывает утренние отёки. На повседневку лучше свежемороженое филе на пару или в духовке.',
    combineWith:
      'Брокколи, эдамаме, огурец, бурый рис, лимон, имбирь, кунжут.',
    whyNotOrLimit:
      'Не жарьте в сливочном масле или кляре — лишние калории и окисленные жиры перекроют пользу Омега-3.',
    dailyDoseText: '120–150 г готового филе (размер ладони без пальцев) 2–3 раза в неделю.',
    nutrientIds: ['protein', 'omega3', 'fat', 'cholesterol'],
  },
  {
    id: 'cod',
    name: 'Треска или минтай (филе)',
    category: 'fish',
    pantryKey: 'cod',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Лёгкий чистый белок',
    per100g: { calories: 78, protein: 17.7, fat: 0.7, saturatedFat: 0.1, carbs: 0, fiber: 0, sodiumMg: 72, cholesterolMg: 43 },
    householdPortion: { label: '1 филе (150 г)', grams: 150 },
    whatItIs:
      'Нежирная белая рыба, идеальная для ужина при мягком снижении веса и контроле насыщенных жиров. Даёт отличную сытость всего за ~115 ккал на 150 г.',
    risks:
      'При долгой жарке на сухой сковороде становится сухой, поэтому часто хочется добавить жирный соус.',
    combineWith:
      'Имбирно-соевый маринад, цветная капуста, стручковая фасоль, кунжутное масло (1 ч. л. уже в тарелку).',
    whyNotOrLimit:
      'Избегайте панировки из сухарей и майонезной «шапки» при запекании — лучше томаты, лук-порей или мисо-глазурь.',
    dailyDoseText: '140–180 г на ужин, можно есть 3–4 раза в неделю.',
    nutrientIds: ['protein', 'saturatedFat', 'calories'],
  },
  {
    id: 'shrimp',
    name: 'Креветки очищенные',
    category: 'fish',
    pantryKey: 'shrimp',
    cholesterolImpact: 'neutral',
    cholesterolLabel: 'Умеренно (мало насыщ. жиров)',
    per100g: { calories: 85, protein: 18.9, fat: 0.9, saturatedFat: 0.2, carbs: 0.2, fiber: 0, sodiumMg: 140, cholesterolMg: 152 },
    householdPortion: { label: '10–12 крупных шт. (120 г)', grams: 120 },
    whatItIs:
      'Быстрый источник чистого белка, йода и астаксантина. Хотя в креветках есть пищевой холестерин, в них почти нет насыщенных жиров, поэтому они слабо влияют на ЛПНП при здоровом гарнире.',
    risks:
      'Если готовить креветки в сливочно-чесночном соусе или во фритюре — такое блюдо уже не подходит для контроля холестерина.',
    combineWith:
      'Лапша соба, огурцы, пекинская капуста, чеснок, чили, сок лайма.',
    whyNotOrLimit:
      'Не покупайте готовые пресервы в масле и рассоле. Выбирайте варёно-мороженые или сыромороженые без глазури.',
    dailyDoseText: '100–130 г (примерно 4–5 ст. л. очищенных) 1–2 раза в неделю.',
    nutrientIds: ['protein', 'cholesterol', 'saturatedFat'],
  },
  {
    id: 'tofu',
    name: 'Тофу классический (твёрдый или шёлковый)',
    category: 'asian',
    pantryKey: 'tofu',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Снижает ЛПНП',
    per100g: { calories: 76, protein: 8.1, fat: 4.8, saturatedFat: 0.7, carbs: 1.9, fiber: 0.3, sodiumMg: 7, cholesterolMg: 0 },
    householdPortion: { label: '1/2 брикета / 6 кубиков (150 г)', grams: 150 },
    whatItIs:
      'Растительный соевый белок без капли холестерина. Содержит изофлавоны, которые особенно поддерживают женский организм после 40 лет и мягко помогают снижать уровень «плохого» холестерина.',
    risks:
      'Сам по себе почти безвкусен и легко впитывает лишнее масло при жарке, если сковорода плохо разогрета.',
    combineWith:
      'Грибы шиитаке, бок-чой или пекинская капуста, тёртый имбирь, 1 ч. л. кунжутного масла, зелёный лук, мисо-суп.',
    whyNotOrLimit:
      'Проверяйте состав — там должны быть только соевые бобы, вода и коагулянт (хлорид магния / сульфат кальция), без сахара и ароматизаторов.',
    dailyDoseText: '120–180 г (4–6 ст. л. кубиками) за приём пищи.',
    nutrientIds: ['protein', 'cholesterol', 'saturatedFat'],
  },
  {
    id: 'edamame',
    name: 'Бобы эдамаме (зелёная соя)',
    category: 'asian',
    pantryKey: 'edamame',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Богат клетчаткой и белком',
    per100g: { calories: 121, protein: 11.9, fat: 5.2, saturatedFat: 0.6, carbs: 8.9, fiber: 5.2, sodiumMg: 6, cholesterolMg: 0 },
    householdPortion: { label: '3 полные ст. л. очищенных (60 г)', grams: 60 },
    whatItIs:
      'Молодые соевые бобы — продаются в заморозке в супермаркетах. Дают одновременно белок и 5 г клетчатки на 100 г, надолго убирая тягу к перекусам.',
    risks:
      'В сыром виде есть нельзя — нужно проварить или прогреть на пару 4–5 минут.',
    combineWith:
      'Боулы с рыбой и бурым рисом, салаты с огурцом, просто с щепоткой морской соли и кунжутом как перекус.',
    whyNotOrLimit:
      'При склонности к вздутию начинайте с 2–3 ст. л. в день.',
    dailyDoseText: '50–100 г очищенных бобов (3–5 ст. л.) в день.',
    nutrientIds: ['protein', 'fiber', 'cholesterol'],
  },
  {
    id: 'nori',
    name: 'Водоросли нори и вакаме (сухие)',
    category: 'asian',
    pantryKey: 'nori',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Растворимая клетчатка + йод',
    per100g: { calories: 35, protein: 5.8, fat: 0.3, saturatedFat: 0.1, carbs: 5.1, fiber: 3.6, sodiumMg: 48, cholesterolMg: 0 },
    householdPortion: { label: '2 листа нори или 1 ст. л. сухих вакаме (5 г)', grams: 5 },
    whatItIs:
      'Японские морские водоросли с растворимыми полисахаридами (альгинатами), которые помогают выводить соли жёлчных кислот, а также источником природного йода.',
    risks:
      'Готовые снеки «хрустящие нори» часто обжарены в большом количестве масла и пересолены — читайте этикетку (жиров должно быть мало).',
    combineWith:
      'Мисо-суп, тёплый рис, авокадо, огурец, запечённый лосось.',
    whyNotOrLimit:
      'При заболеваниях щитовидной железы (особенно гипертиреозе) дозу водорослей нужно согласовать с врачом и не есть пачками ежедневно.',
    dailyDoseText: '3–7 г в день (1–2 листа нори или 1 ч. л. – 1 ст. л. сухих вакаме в суп).',
    nutrientIds: ['fiber', 'sodium', 'cholesterol'],
  },
  {
    id: 'shiitake',
    name: 'Грибы шиитаке или шампиньоны',
    category: 'vegetables',
    pantryKey: 'mushrooms',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Содержат эритаденин',
    per100g: { calories: 34, protein: 2.2, fat: 0.5, saturatedFat: 0.1, carbs: 6.8, fiber: 2.5, sodiumMg: 9, cholesterolMg: 0 },
    householdPortion: { label: '1 горсть нарезанных (80 г)', grams: 80 },
    whatItIs:
      'В азиатской кухне шиитаке ценят за глубокий вкус умами, который делает блюдо насыщенным без жирных соусов. В шиитаке есть природное соединение эритаденин, помогающее печени быстрее перерабатывать холестерин.',
    risks:
      'Тяжеловаты на ночь в очень больших порциях; важно хорошо термически обрабатывать.',
    combineWith:
      'Тофу, капуста бок-чой, лапша соба, имбирь, чеснок, капля устричного или соевого соуса.',
    whyNotOrLimit:
      'Грибы как губка впитывают масло со сковороды — тушите их сначала в 2–3 ст. л. воды или бульона, и только в конце добавьте 1 ч. л. кунжутного масла для аромата.',
    dailyDoseText: '70–120 г свежих (или 15–20 г сушёных) в обед или ранний ужин.',
    nutrientIds: ['fiber', 'calories', 'cholesterol'],
  },
  {
    id: 'bok_choy',
    name: 'Пекинская капуста или бок-чой',
    category: 'vegetables',
    pantryKey: 'cabbage',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Объём без калорий',
    per100g: { calories: 14, protein: 1.4, fat: 0.2, saturatedFat: 0, carbs: 2.2, fiber: 1.1, sodiumMg: 45, cholesterolMg: 0 },
    householdPortion: { label: '2 чашки нашинкованной (140 г)', grams: 140 },
    whatItIs:
      'Хрустящая основа для вока, салатов и супов: даёт большой, красивый и сытный объём тарелки всего за ~20 ккал.',
    risks:
      'Практически отсутствуют; при чувствительном ЖКТ лучше слегка припустить в воке 2–3 минуты, чем есть много сырой на ночь.',
    combineWith:
      'Курица, тофу, морковь, кунжут, соус из рисового уксуса и имбиря.',
    whyNotOrLimit:
      'Не заправляйте майонезом — выберите лёгкую азиатскую заправку (рисовый уксус + 1 ч. л. масла + тёртый имбирь).',
    dailyDoseText: '120–250 г в день в свежем или быстро обжаренном виде.',
    nutrientIds: ['fiber', 'calories'],
  },
  {
    id: 'avocado',
    name: 'Авокадо',
    category: 'vegetables',
    pantryKey: 'avocado',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Мононенасыщенные жиры + фитостеролы',
    per100g: { calories: 160, protein: 2.0, fat: 14.7, saturatedFat: 2.1, carbs: 8.5, fiber: 6.7, sodiumMg: 7, cholesterolMg: 0 },
    householdPortion: { label: '1/3 среднего плода / 3 ст. л. (55 г)', grams: 55 },
    whatItIs:
      'Уникальный плод: объединяет олеиновую кислоту (как в оливковом масле), 6,7 г клетчатки и бета-ситостерол, который напрямую конкурирует с холестерином за всасывание в кишечнике.',
    risks:
      'Очень калориен: целый крупный авокадо тянет на 300–350 ккал, что может незаметно затормозить похудение.',
    combineWith:
      'Цельнозерновой тост с яйцом-пашот, лосось и огурец в боуле, лимонный сок и щепотка кунжута.',
    whyNotOrLimit:
      'Если в блюде уже есть авокадо, не добавляйте туда же масло — жиров от авокадо уже достаточно.',
    dailyDoseText: '50–70 г (треть или половинка небольшого плода) в день.',
    nutrientIds: ['fat', 'fiber', 'cholesterol'],
  },
  {
    id: 'cucumber',
    name: 'Свежие огурцы',
    category: 'vegetables',
    pantryKey: 'cucumber',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Лёгкость и вода',
    per100g: { calories: 15, protein: 0.7, fat: 0.1, saturatedFat: 0, carbs: 3.1, fiber: 0.7, sodiumMg: 2, cholesterolMg: 0 },
    householdPortion: { label: '1 средний огурец (120 г)', grams: 120 },
    whatItIs:
      'Хрустящая свежесть для битых огурцов по-китайски и японских салатов суномоно. Даёт воду, калий и чувство объёма.',
    risks:
      'Малосольные и маринованные огурцы из банки содержат много соли и сахара — на повседневку лучше свежие.',
    combineWith:
      'Рисовый уксус, чеснок, кинза, кунжутное масло, лосось, тунец.',
    whyNotOrLimit:
      'Нет строгих ограничений в свежем виде.',
    dailyDoseText: '100–250 г в день.',
    nutrientIds: ['calories', 'sodium'],
  },
  {
    id: 'oatmeal',
    name: 'Овсяные хлопья долгой варки (геркулес 15–20 мин)',
    category: 'grains',
    pantryKey: 'oats',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Бета-глюкан против ЛПНП',
    per100g: { calories: 352, protein: 12.3, fat: 6.2, saturatedFat: 1.1, carbs: 59.5, fiber: 8.5, sodiumMg: 4, cholesterolMg: 0 },
    householdPortion: { label: '4 ст. л. сухих хлопьев (45 г)', grams: 45 },
    whatItIs:
      'Один из самых доказанных продуктов для снижения холестерина: растворимая клетчатка бета-глюкан образует вязкий гель, захватывающий желчные кислоты и холестерин.',
    risks:
      'Каши быстрого приготовления («пятиминутки» и пакетики с сахаром) теряют структуру волокна и вызывают скачок сахара.',
    combineWith:
      'Ягоды (замороженная вишня/черника из магазина), 1 ч. л. семян льна, белок (творог или варёное яйцо рядом, чтобы завтрак держал сытость 4 часа).',
    whyNotOrLimit:
      'Не варите на жирных сливках и не кладите кусок сливочного масла — используйте воду или молоко 1,5% + несколько орехов.',
    dailyDoseText: '40–50 г сухих хлопьев (3,5–4,5 ст. л.) на завтрак.',
    nutrientIds: ['fiber', 'carbs', 'cholesterol'],
  },
  {
    id: 'soba',
    name: 'Гречневая лапша соба',
    category: 'grains',
    pantryKey: 'soba',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Медленные углеводы + рутин',
    per100g: { calories: 336, protein: 13.5, fat: 1.0, saturatedFat: 0.2, carbs: 68.0, fiber: 4.5, sodiumMg: 180, cholesterolMg: 0 },
    householdPortion: { label: '1 пучок сухой лапши (60 г)', grams: 60 },
    whatItIs:
      'Японская лапша из гречневой и пшеничной муки. Готовится всего 4–5 минут, содержит больше белка и клетчатки, чем обычная белая лапша, а гречка богата рутином для сосудов.',
    risks:
      'Смотрите состав: настоящая соба содержит не менее 30–40% гречневой муки (а не просто краситель). Часто уже подсолена производителем.',
    combineWith:
      'Курица или креветки, болгарский перец, грибы, зелёный лук, 1 ст. л. соевого соуса.',
    whyNotOrLimit:
      'Учитывайте соль из самой лапши и не перебарщивайте с соевым соусом при заправке.',
    dailyDoseText: '50–70 г сухой лапши (около 150–180 г в отварном виде) на обед.',
    nutrientIds: ['carbs', 'fiber', 'protein'],
  },
  {
    id: 'brown_rice',
    name: 'Бурый или дикий рис (или смесь с белым)',
    category: 'grains',
    pantryKey: 'rice',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Клетчатка оболочки зерна',
    per100g: { calories: 337, protein: 7.4, fat: 2.2, saturatedFat: 0.5, carbs: 72.0, fiber: 3.5, sodiumMg: 5, cholesterolMg: 0 },
    householdPortion: { label: '3 ст. л. сухого / 1 пиала готового (50 г сух.)', grams: 50 },
    whatItIs:
      'Нешлифованный рис сохраняет отрубевую оболочку, витамины группы B и клетчатку, поэтому даёт более ровную глюкозу и мягко помогает пищеварению. Для привычной текстуры можно смешивать 50/50 с белым рисом.',
    risks:
      'Варится дольше белого (30–35 минут) и без замачивания бывает жестковат.',
    combineWith:
      'Рыба, эдамаме, тушёные овощи, мисо-суп, нори.',
    whyNotOrLimit:
      'Не делайте из риса основу позднего ужина с большим количеством масла (как в жареном рисе из доставки) — на ужин лучше половину обычной порции.',
    dailyDoseText: '45–60 г сухой крупы (3–4 ст. л.) на порцию = около 130–160 г готового риса.',
    nutrientIds: ['carbs', 'fiber'],
  },
  {
    id: 'buckwheat',
    name: 'Гречка ядрица',
    category: 'grains',
    pantryKey: 'buckwheat',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Укрепляет сосуды',
    per100g: { calories: 335, protein: 12.6, fat: 3.3, saturatedFat: 0.7, carbs: 62.0, fiber: 10.0, sodiumMg: 3, cholesterolMg: 0 },
    householdPortion: { label: '3,5 ст. л. сухой (50 г)', grams: 50 },
    whatItIs:
      'Наш привычный суперфуд: целых 10 г клетчатки на 100 г сухой крупы, магний, железо и флавоноид рутин, поддерживающий эластичность капилляров.',
    risks:
      'В чистом виде без белка и овощей через 2 часа может снова захотеться есть.',
    combineWith:
      'Грибы и лук, запечённая индейка, треска, тушёная капуста или салат с зеленью.',
    whyNotOrLimit:
      'Откажитесь от привычки класть большой кусок сливочного масла в тарелку — 1 ч. л. оливкового или нерафинированного ароматного масла сработает на пользу сосудам.',
    dailyDoseText: '45–60 г сухой крупы (3–4 ст. л.) в первую половину дня или на обед.',
    nutrientIds: ['fiber', 'carbs', 'protein'],
  },
  {
    id: 'sesame_oil',
    name: 'Кунжутное масло (ароматное нерафинированное)',
    category: 'oils_sauces',
    pantryKey: 'sesame_oil',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Фитостеролы и антиоксиданты',
    per100g: { calories: 884, protein: 0, fat: 100, saturatedFat: 14.2, carbs: 0, fiber: 0, sodiumMg: 0, cholesterolMg: 0 },
    householdPortion: { label: '1 чайная ложка (5 г)', grams: 5 },
    whatItIs:
      'Душа азиатских блюд. Благодаря сезамину и фитостеролам поддерживает нормальный липидный баланс, а яркий ореховый аромат позволяет использовать всего 1 чайную ложку на целую порцию.',
    risks:
      'Очень высокая калорийность (как у любого масла — около 45 ккал в 1 ч. л.). При жарке на сильном огне дымит и горчит.',
    combineWith:
      'Готовая лапша, битые огурцы, тофу, морковь, салат с дайконом.',
    whyNotOrLimit:
      'Не наливайте «из бутылки на глаз» — всегда отмеряйте чайной ложкой и добавляйте в конце готовки.',
    dailyDoseText: '1–2 ч. л. (5–10 г) в день для заправки готовых блюд.',
    nutrientIds: ['fat', 'calories'],
  },
  {
    id: 'soy_sauce_light',
    name: 'Соевый соус (со сниженным содержанием соли)',
    category: 'oils_sauces',
    pantryKey: 'soy_sauce',
    cholesterolImpact: 'neutral',
    cholesterolLabel: 'Контроль натрия',
    per100g: { calories: 53, protein: 8.1, fat: 0.1, saturatedFat: 0, carbs: 4.9, fiber: 0.8, sodiumMg: 3400, cholesterolMg: 0 },
    householdPortion: { label: '1 чайная ложка (5 г / 5 мл)', grams: 5 },
    whatItIs:
      'Натурально сваренный соус из сои и пшеницы без сахара и консервантов. Заменяет соль и жирные майонезные/сливочные заправки.',
    risks:
      'В классическом соевом соусе до 5500–6000 мг натрия на 100 мл — перебор задерживает воду и повышает давление.',
    combineWith:
      'Рисовый уксус, свежий имбирь, чеснок, цедра апельсина или сок лимона — разбавление позволяет снизить количество соли вдвое при ярком вкусе.',
    whyNotOrLimit:
      'Не используйте дешёвые «соевые соусы» на основе гидролизата соевого белка с сахарным колером и глутаматом.',
    dailyDoseText: '1–2 ч. л. (5–10 мл) на порцию или до 1 ст. л. (15 мл) в день.',
    nutrientIds: ['sodium'],
  },
  {
    id: 'olive_oil',
    name: 'Оливковое масло Extra Virgin',
    category: 'oils_sauces',
    pantryKey: 'olive_oil',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Эталон для сердца и сосудов',
    per100g: { calories: 884, protein: 0, fat: 100, saturatedFat: 13.8, carbs: 0, fiber: 0, sodiumMg: 0, cholesterolMg: 0 },
    householdPortion: { label: '1 чайная ложка (5 г)', grams: 5 },
    whatItIs:
      'Богато олеиновой кислотой и полифенолами, которые защищают частицы ЛПНП от окисления и поддерживают здоровые сосуды.',
    risks:
      'Лишние ложки масла незаметно добавляют сотни калорий при снижении веса.',
    combineWith:
      'Листовая зелень, томаты, запечённая рыба, отварная гречка, бальзамический или рисовый уксус.',
    whyNotOrLimit:
      'Не используйте для фритюра. Для быстрого тушения достаточно смазать сковороду кисточкой или 1 ч. л. масла.',
    dailyDoseText: '1–2 ст. л. суммарно всех масел за день (15–25 г).',
    nutrientIds: ['fat', 'calories', 'cholesterol'],
  },
  {
    id: 'eggs',
    name: 'Куриное яйцо (С1)',
    category: 'dairy_eggs',
    pantryKey: 'eggs',
    cholesterolImpact: 'neutral',
    cholesterolLabel: 'Умеренно (лецитин в желтке)',
    per100g: { calories: 143, protein: 12.6, fat: 9.5, saturatedFat: 3.1, carbs: 0.7, fiber: 0, sodiumMg: 142, cholesterolMg: 372 },
    householdPortion: { label: '1 яйцо без скорлупы (50 г)', grams: 50 },
    whatItIs:
      'Эталонный по усвояемости белок, а в желтке кроме холестерина есть лецитин и холин, помогающие работе печени. При повышенном холестерине яйца не под полным запретом, но важна мера.',
    risks:
      'Жарка на сливочном масле с беконом или колбасой превращает полезный завтрак в перегрузку насыщенными жирами.',
    combineWith:
      'Шпинат, помидоры, цельнозерновой хлеб, авокадо, зелёный лук. Отличный трюк: омлет из 1 целого яйца + 2 отдельных белков!',
    whyNotOrLimit:
      'При выраженно повышенном ЛПНП старайтесь ограничивать цельные желтки до 3–5 штук в неделю, а белки можно есть свободно.',
    dailyDoseText: '1 целое яйцо (50 г) или 1 яйцо + 1–2 белка (110 г) на завтрак.',
    nutrientIds: ['protein', 'cholesterol', 'saturatedFat'],
  },
  {
    id: 'cottage_cheese',
    name: 'Творог 2–5% или греческий йогурт 2%',
    category: 'dairy_eggs',
    pantryKey: 'cottage_cheese',
    cholesterolImpact: 'neutral',
    cholesterolLabel: 'Выбирать нежирный (2–5%)',
    per100g: { calories: 112, protein: 17.2, fat: 3.5, saturatedFat: 2.2, carbs: 2.8, fiber: 0, sodiumMg: 45, cholesterolMg: 15 },
    householdPortion: { label: '5 ст. л. (150 г)', grams: 150 },
    whatItIs:
      'Долгий белок (казеин) и кальций с минимальным количеством насыщенных жиров при выборе жирности 2–5%. Отлично подходит для спокойного завтрака или перекуса.',
    risks:
      'Жирный домашний творог 18%, сметана 25% и сливочные сырки содержат слишком много насыщенных жиров для липидного профиля.',
    combineWith:
      'Ягоды, корица, 1 ч. л. семян чиа или льна, несладкое яблоко, зелень и огурец (в несладком варианте с йогуртом).',
    whyNotOrLimit:
      'Избегайте «творожных десертов» и сладких йогуртов с наполнителями — там много скрытого сахара.',
    dailyDoseText: '130–180 г (4–6 ст. л.) в день.',
    nutrientIds: ['protein', 'saturatedFat'],
  },
  {
    id: 'chicken_turkey',
    name: 'Филе грудки индейки или курицы (без кожи)',
    category: 'poultry_meat',
    pantryKey: 'chicken',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Минимум насыщенных жиров',
    per100g: { calories: 110, protein: 23.1, fat: 1.5, saturatedFat: 0.4, carbs: 0, fiber: 0, sodiumMg: 62, cholesterolMg: 58 },
    householdPortion: { label: '1 порция филе (130 г)', grams: 130 },
    whatItIs:
      'Постное белое мясо с очень низким уровнем насыщенных жиров (всего 0,4 г на 100 г). Хорошо впитывает азиатские маринады с имбирём, чесноком и соевым соусом.',
    risks:
      'В коже и жирных окорочках насыщенных жиров в 5–8 раз больше — её всегда лучше снимать до готовки.',
    combineWith:
      'Овощи в воке (брокколи, перец, стручковая фасоль), лапша соба, кунжут, зелёный салат.',
    whyNotOrLimit:
      'Не пересушивайте на сковороде — маринуйте 15 минут с 1 ч. л. соевого соуса, крахмалом (1/2 ч. л. для «бархатистости» по-китайски) и имбирём.',
    dailyDoseText: '120–150 г готового филе за один приём пищи.',
    nutrientIds: ['protein', 'saturatedFat', 'calories'],
  },
  {
    id: 'walnuts_sesame',
    name: 'Грецкие орехи или семена кунжута/льна',
    category: 'nuts_seeds',
    pantryKey: 'sesame',
    cholesterolImpact: 'helpful',
    cholesterolLabel: 'Растительные жиры + лигнаны',
    per100g: { calories: 620, protein: 16.5, fat: 58.0, saturatedFat: 6.2, carbs: 11.0, fiber: 8.5, sodiumMg: 5, cholesterolMg: 0 },
    householdPortion: { label: '1 ст. л. (12 г)', grams: 12 },
    whatItIs:
      'Небольшая порция орехов или кунжута даёт полиненасыщенные жиры, магний, кальций (в кунжуте!) и антиоксиданты, помогающие снижать ЛПНП.',
    risks:
      'Очень высокая энергетическая плотность: «поклевать» 100 г за сериалом — это +620 ккал.',
    combineWith:
      'Утренняя каша, творог, салаты, готовые азиатские боулы и тушёная стручковая фасоль.',
    whyNotOrLimit:
      'Выбирайте сырые или слегка подсушенные на сухой сковороде, а не солёные/жареные в масле из пакетиков.',
    dailyDoseText: '10–20 г (1–1,5 ст. л. семян или 3–4 половинки грецкого ореха) в день.',
    nutrientIds: ['fat', 'omega3', 'fiber', 'cholesterol'],
  },
];

const seenProductIds = new Set<string>();
export const STORE_PRODUCTS: StoreProduct[] = [
  ...CORE_PRODUCTS,
  ...EXTRA_STORE_PRODUCTS,
].filter((p) => {
  if (seenProductIds.has(p.id)) return false;
  seenProductIds.add(p.id);
  return true;
});
