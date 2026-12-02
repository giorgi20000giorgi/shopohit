export type Lang = "en" | "uk"

type Pair = Record<Lang, string>

type CategoryCopy = {
  name: Pair
  brandMenuLabel?: Pair
  subs: Record<string, Pair>
}

type TextCopy = {
  name?: Pair
  description: Pair
}

type PostCopy = {
  title: Pair
  excerpt: Pair
  date: Pair
  paragraphs: Record<Lang, string[]>
}

type HeroCopy = {
  kicker: Pair
  title: Pair
  subtitle: Pair
}

const pair = (en: string, uk: string): Pair => ({ en, uk })

export const categoryCopy: Record<string, CategoryCopy> = {
  shoes: {
    name: pair("Shoes", "Взуття"),
    subs: {
      mens: pair("Men's", "Чоловіче"),
      womens: pair("Women's", "Жіноче"),
      kids: pair("Kids", "Дитяче"),
      unisex: pair("Unisex", "Унісекс"),
    },
  },
  clothing: {
    name: pair("Clothing", "Одяг"),
    subs: {
      tshirts: pair("T-shirts", "Футболки"),
      pants: pair("Pants", "Штани"),
      hoodies: pair("Hoodies", "Худі"),
      jackets: pair("Jackets", "Куртки"),
    },
  },
  tech: {
    name: pair("Electronics", "Техніка"),
    subs: {
      laptops: pair("Laptops", "Ноутбуки"),
      phones: pair("Phones", "Телефони"),
      headphones: pair("Headphones", "Навушники"),
      consoles: pair("Consoles", "Консолі"),
      cameras: pair("Cameras", "Фотоапарати"),
    },
  },
  bags: {
    name: pair("Bags & accessories", "Сумки та аксесуари"),
    subs: {
      bags: pair("Bags", "Сумки"),
      wallets: pair("Wallets", "Гаманці"),
      sunglasses: pair("Sunglasses", "Сонцезахисні окуляри"),
    },
  },
  watches: {
    name: pair("Watches", "Годинники"),
    subs: {
      classic: pair("Classic", "Класичні"),
      smart: pair("Smartwatches", "Смарт-годинники"),
    },
  },
  beauty: {
    name: pair("Fragrance & haircare", "Парфумерія та догляд за волоссям"),
    brandMenuLabel: pair("Fragrance", "Парфумерія"),
    subs: {
      perfume: pair("Perfume", "Парфуми"),
      haircare: pair("Haircare", "Догляд за волоссям"),
    },
  },
  kids: {
    name: pair("Kids", "Дитяче"),
    subs: {
      clothing: pair("Clothing", "Одяг"),
      shoes: pair("Shoes", "Взуття"),
      toys: pair("Toys", "Іграшки"),
    },
  },
}

export const colorCopy: Record<string, Pair> = {
  black: pair("Black", "Чорний"),
  white: pair("White", "Білий"),
  pink: pair("Pink", "Рожевий"),
  gray: pair("Gray", "Сірий"),
  blue: pair("Blue", "Синій"),
  silver: pair("Silver", "Сріблястий"),
  midnight: pair("Black", "Чорний"),
  brown: pair("Brown", "Коричневий"),
  gold: pair("Gold", "Золотий"),
  navy: pair("Blue", "Синій"),
  classic: pair("Classic", "Класичний"),
  starlight: pair("Starlight", "Світлий"),
  multi: pair("Multicolor", "Різнокольоровий"),
}

export const optionCopy: Record<string, Pair> = {
  "128 გბ": pair("128 GB", "128 ГБ"),
  "256 გბ": pair("256 GB", "256 ГБ"),
  "512 გბ": pair("512 GB", "512 ГБ"),
  "1 ტბ": pair("1 TB", "1 ТБ"),
  სტანდარტული: pair("Standard", "Стандарт"),
  დისკით: pair("With disc", "З диском"),
  ციფრული: pair("Digital", "Цифрова"),
  კორპუსი: pair("Body", "Корпус"),
  პატარა: pair("Small", "Мала"),
  საშუალო: pair("Medium", "Середня"),
  "ერთი ზომა": pair("One size", "Один розмір"),
  "40 მმ": pair("40 mm", "40 мм"),
  "35 მმ": pair("35 mm", "35 мм"),
  "41 მმ": pair("41 mm", "41 мм"),
  "45 მმ": pair("45 mm", "45 мм"),
  "42 მმ": pair("42 mm", "42 мм"),
  "60 მლ": pair("60 ml", "60 мл"),
  "100 მლ": pair("100 ml", "100 мл"),
  "50 მლ": pair("50 ml", "50 мл"),
  "30 მლ": pair("30 ml", "30 мл"),
  "4წ": pair("4Y", "4 р."),
  "6წ": pair("6Y", "6 р."),
  "8წ": pair("8Y", "8 р."),
  "1 ნაკრები": pair("1 set", "1 набір"),
}

export const productCopy: Record<string, TextCopy> = {
  "nike-af1": {
    description: pair(
      "A classic leather sneaker for every day. An original pair from US stock, with the full size run.",
      "Класичні шкіряні кросівки на щодень. Оригінальна пара з американського запасу, з повною сіткою розмірів.",
    ),
  },
  "nike-pegasus": {
    description: pair(
      "A lightweight running shoe with soft cushioning. A women's model in several colors and sizes.",
      "Легкі бігові кросівки з м'якою амортизацією. Жіноча модель у кількох кольорах і розмірах.",
    ),
  },
  "adidas-samba": {
    description: pair(
      "The classic Samba silhouette in suede and leather. Selected sizes are on sale this week.",
      "Класичний силует Samba із замші та шкіри. Обрані розміри цього тижня зі знижкою.",
    ),
  },
  "nb-550": {
    description: pair(
      "A retro basketball silhouette in clean colors. Original New Balance, men's sizes.",
      "Ретро-силует баскетбольного кросівка в спокійних кольорах. Оригінальний New Balance, чоловічі розміри.",
    ),
  },
  "nike-kids": {
    name: pair("Revolution 7 Kids", "Revolution 7 дитячі"),
    description: pair(
      "A lightweight kids' sneaker with a flexible sole. Sizes 28 to 32.",
      "Легкі дитячі кросівки з гнучкою підошвою. Розміри від 28 до 32.",
    ),
  },
  "nike-hoodie": {
    name: pair("Tech Fleece Hoodie", "Худі Tech Fleece"),
    description: pair(
      "A warm, light fleece hoodie for the city. Available sizes depend on the color.",
      "Тепле й легке флісове худі для міста. Доступні розміри залежать від кольору.",
    ),
  },
  "adidas-tee": {
    name: pair("Trefoil Tee", "Футболка Trefoil"),
    description: pair(
      "A cotton tee with the Trefoil mark. An everyday style in several colors.",
      "Бавовняна футболка зі знаком Trefoil. Повсякденна модель у кількох кольорах.",
    ),
  },
  "levis-501": {
    description: pair(
      "A straight-leg jean that has barely changed in decades. Selected waist sizes are on sale.",
      "Джинси прямого крою, які майже не змінювалися десятиліттями. Обрані розміри талії зі знижкою.",
    ),
  },
  "nike-jacket": {
    name: pair("Windrunner Jacket", "Куртка Windrunner"),
    description: pair(
      "A lightweight windbreaker in one color. Sizes S to XL, with no color to choose.",
      "Легка вітровка в одному кольорі. Розміри від S до XL, вибір кольору не потрібен.",
    ),
  },
  "iphone-16": {
    description: pair(
      "The new iPhone in official US packaging. Changing the color changes the photos and the storage options.",
      "Новий iPhone в офіційній американській комплектації. Зміна кольору змінює і фото, і доступну пам'ять.",
    ),
  },
  "macbook-air": {
    description: pair(
      "A thin laptop for everyday work. The silver and black models come with different storage.",
      "Тонкий ноутбук для щоденної роботи. У сріблястої та чорної моделі різна пам'ять.",
    ),
  },
  "sony-xm5": {
    description: pair(
      "Wireless headphones with noise cancelling. Black and silver, both in the full set.",
      "Бездротові навушники з шумозаглушенням. Чорна та срібляста версії, обидві в повній комплектації.",
    ),
  },
  ps5: {
    description: pair(
      "A home console in one color. Choose the disc or digital edition — color dots stay hidden on this model.",
      "Домашня консоль в одному кольорі. Оберіть дискову або цифрову версію — кольорові кружки на цій моделі приховані.",
    ),
  },
  "sony-a7c": {
    description: pair(
      "A compact full-frame camera. Two colors, the same body kit.",
      "Компактна повнокадрова камера. Два кольори, одна комплектація корпусу.",
    ),
  },
  "coach-tabby": {
    description: pair(
      "A leather shoulder bag with a turn-lock. The brown and black models offer different sizes.",
      "Шкіряна сумка на плече із застібкою. У коричневої та чорної моделі різний вибір розміру.",
    ),
  },
  "coach-wallet": {
    name: pair("Essential Wallet", "Гаманець Essential"),
    description: pair(
      "A compact leather wallet in one color. Color dots stay hidden because there is no other option.",
      "Компактний шкіряний гаманець в одному кольорі. Кольорові кружки приховані, бо іншого варіанта немає.",
    ),
  },
  "mk-tote": {
    name: pair("Jet Set Tote", "Сумка Jet Set"),
    description: pair(
      "An everyday tote in two colors. The size stays the same; only the color and photo change.",
      "Повсякденна сумка-тоут у двох кольорах. Розмір один, змінюються лише колір і фото.",
    ),
  },
  rayban: {
    description: pair(
      "The classic aviator with mineral glass. Gold and black frames, at the sale price.",
      "Класичні авіатори з мінеральним склом. Золота та чорна оправа за акційною ціною.",
    ),
  },
  "tissot-prx": {
    description: pair(
      "A classic watch with an integrated bracelet. Silver is 40 mm only; black comes in 35 and 40 mm.",
      "Класичний годинник з інтегрованим браслетом. Сріблястий лише 40 мм, чорний — 35 і 40 мм.",
    ),
  },
  "apple-watch": {
    description: pair(
      "A smartwatch with an aluminum case. Black is available in 41 and 45 mm; the light color is 45 mm only.",
      "Смарт-годинник з алюмінієвим корпусом. Чорний є в 41 і 45 мм, світлий — лише 45 мм.",
    ),
  },
  "seiko-5": {
    description: pair(
      "An automatic watch in one color and one size. It goes straight into the cart.",
      "Автоматичний годинник в одному кольорі та одному розмірі. Вибір одразу додається в кошик.",
    ),
  },
  "dior-sauvage": {
    description: pair(
      "Dior Sauvage in one presentation. There is no color choice — only the size changes, 60 or 100 ml.",
      "Dior Sauvage в одній комплектації. Колір не обирається — змінюється лише об'єм, 60 або 100 мл.",
    ),
  },
  "chanel-5": {
    description: pair(
      "Chanel N°5 in the classic bottle. One look, two sizes.",
      "Chanel N°5 у класичному флаконі. Один вигляд, два об'єми.",
    ),
  },
  "tf-oud": {
    description: pair(
      "A wood and spice scent. One color, two sizes.",
      "Аромат дерева та спецій. Один колір, два об'єми.",
    ),
  },
  "dior-scalp": {
    name: pair("Scalp Oil", "Олія для шкіри голови"),
    description: pair(
      "A hair oil for a dry scalp. 30 or 50 ml.",
      "Олія для догляду за сухим скальпом. Об'єм 30 або 50 мл.",
    ),
  },
  "kids-tee": {
    name: pair("Cotton Tee", "Бавовняна футболка"),
    description: pair(
      "A soft cotton kids' tee. Two colors and kids' sizes.",
      "М'яка бавовняна дитяча футболка. Два кольори та дитячі розміри.",
    ),
  },
  "kids-shoes": {
    name: pair("Court Sneakers", "Повсякденні кросівки"),
    description: pair(
      "Everyday kids' shoes with a flexible sole.",
      "Дитяче повсякденне взуття з гнучкою підошвою.",
    ),
  },
  "kids-toy": {
    name: pair("Building Set", "Набір конструктора"),
    description: pair(
      "A kids' building set in one kit. There is no color choice.",
      "Дитячий конструктор в одному комплекті. Вибору кольору немає.",
    ),
  },
}

export const postCopy: Record<string, PostCopy> = {
  "rogor-sheukvetot-amerikidan": {
    title: pair("How to order from the US", "Як замовити товар з Америки"),
    excerpt: pair(
      "Pick a forwarder in the US, confirm the address, and we will deliver the parcel there.",
      "Оберіть перевізника в США, підтвердьте адресу, і ми доставимо посилку туди.",
    ),
    date: pair("November 18, 2026", "18 листопада 2026"),
    paragraphs: {
      en: [
        "An order on SHOPOHIT.COM starts in the catalog. You choose a color, size or storage option and add it to the cart.",
        "After payment, the parcel goes for free to the US forwarder you named. It can be any service you already use.",
        "Once it is handed over, you get a confirmation. From there, the product comes to Georgia under your forwarder's rules.",
      ],
      uk: [
        "Замовлення на SHOPOHIT.COM починається з каталогу. Ви обираєте колір, розмір або пам'ять і додаєте товар у кошик.",
        "Після оплати посилка безкоштовно їде до перевізника, якого ви вказали в США. Це може бути будь-який сервіс, яким ви вже користуєтесь.",
        "Після передачі ви отримуєте підтвердження. Далі товар їде в Грузію за правилами вашого перевізника.",
      ],
    },
  },
  "sezonis-gidi-2026": {
    title: pair("A short guide to the 2026 season", "Короткий гід сезону 2026"),
    excerpt: pair(
      "The shoes, clothing and accessories people ask about most this season.",
      "Взуття, одяг і аксесуари, про які цього сезону питають найчастіше.",
    ),
    date: pair("November 2, 2026", "2 листопада 2026"),
    paragraphs: {
      en: [
        "The season still centers on clean silhouettes: white and black sneakers, a straight jean and a light jacket.",
        "Among accessories, a leather bag and a classic watch stand out. If you add one piece, a neutral color works with the rest of the wardrobe.",
        "In electronics, demand stays steady for phones and headphones. Discounted models are collected on the sale page.",
      ],
      uk: [
        "Основа сезону й далі — чисті силуети: білі та чорні кросівки, прямі джинси й легка куртка.",
        "Серед аксесуарів виділяються шкіряна сумка та класичний годинник. Якщо додаєте одну річ, краще нейтральний колір, який пасує до решти гардероба.",
        "У техніці попит стабільний на телефони та навушники. Моделі зі знижкою збираємо на сторінці акцій.",
      ],
    },
  },
  "originalis-shemowmeba": {
    title: pair("How we check that it's original", "Як ми перевіряємо оригінал"),
    excerpt: pair(
      "Every batch comes from official US retailers and ships sealed.",
      "Кожна партія надходить з офіційних магазинів Америки і відправляється запечатаною.",
    ),
    date: pair("October 20, 2026", "20 жовтня 2026"),
    paragraphs: {
      en: [
        "We buy from the brand's official or authorized US retailer. We do not buy from the resale market.",
        "Shoes and clothing are checked for factory marks, electronics for a sealed kit, and fragrance for the codes on the bottle and box.",
        "If an item does not match the description, the order stops before handoff. That is why handoff is guaranteed.",
      ],
      uk: [
        "Товар беремо в офіційному або авторизованому американському магазині бренду. На вторинному ринку не купуємо.",
        "Взуття й одяг перевіряємо за заводським маркуванням, техніку — за запечатаною комплектацією, парфуми — за кодами флакона та коробки.",
        "Якщо річ не збігається з описом, замовлення зупиняється до передачі. Тому ми й пишемо, що передача гарантована.",
      ],
    },
  },
}

export const heroCopy: Record<string, HeroCopy> = {
  originals: {
    kicker: pair("From the US, original", "З Америки, оригінал"),
    title: pair("Brands you trust, in one store", "Бренди, яким довіряєте, в одному магазині"),
    subtitle: pair(
      "Nike, Apple, Coach, Tissot and Dior — a clear price in dollars.",
      "Nike, Apple, Coach, Tissot і Dior — прозора ціна в доларах.",
    ),
  },
  tech: {
    kicker: pair("Electronics", "Техніка"),
    title: pair("Phones, laptops and consoles", "Телефони, ноутбуки та консолі"),
    subtitle: pair(
      "Apple, Sony and PlayStation in official US packaging.",
      "Apple, Sony та PlayStation в офіційній американській комплектації.",
    ),
  },
  sale: {
    kicker: pair("This week's edit", "Вибір цього тижня"),
    title: pair("Selected styles at a seasonal price", "Обрані моделі за сезонною ціною"),
    subtitle: pair(
      "Markdowns on shoes, clothing and accessories.",
      "Знижки на взуття, одяг і аксесуари.",
    ),
  },
}
