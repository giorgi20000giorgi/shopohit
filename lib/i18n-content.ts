export type Lang = "en" | "uk" | "uz" | "hy" | "az"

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

const pair = (en: string, uk: string, uz: string, hy: string, az: string): Pair => ({ en, uk, uz, hy, az })

export const categoryCopy: Record<string, CategoryCopy> = {
  shoes: {
    name: pair("Shoes", "Взуття", "Oyoq kiyim", "Կոշիկ", "Ayaqqabı"),
    subs: {
      mens: pair("Men's", "Чоловіче", "Erkaklar", "Տղամարդու", "Kişi"),
      womens: pair("Women's", "Жіноче", "Ayollar", "Կանացի", "Qadın"),
      kids: pair("Kids", "Дитяче", "Bolalar", "Մանկական", "Uşaq"),
      unisex: pair("Unisex", "Унісекс", "Unisex", "Յունիսեքս", "Uniseks"),
    },
  },
  clothing: {
    name: pair("Clothing", "Одяг", "Kiyim", "Հագուստ", "Geyim"),
    subs: {
      tshirts: pair("T-shirts", "Футболки", "Futbolkalar", "Շապիկներ", "Futbolkalar"),
      pants: pair("Pants", "Штани", "Shimlar", "Տաբատներ", "Şalvarlar"),
      hoodies: pair("Hoodies", "Худі", "Xudi", "Հուդի", "Hudilər"),
      jackets: pair("Jackets", "Куртки", "Kurtkalar", "Բաճկոններ", "Gödəkçələr"),
    },
  },
  tech: {
    name: pair("Electronics", "Техніка", "Texnika", "Տեխնիկա", "Texnika"),
    subs: {
      laptops: pair("Laptops", "Ноутбуки", "Noutbuklar", "Նոթբուքեր", "Noutbuklar"),
      phones: pair("Phones", "Телефони", "Telefonlar", "Հեռախոսներ", "Telefonlar"),
      headphones: pair("Headphones", "Навушники", "Quloqchinlar", "Ականջակալներ", "Qulaqlıqlar"),
      consoles: pair("Consoles", "Консолі", "Konsollar", "Կոնսոլներ", "Konsollar"),
      cameras: pair("Cameras", "Фотоапарати", "Fotoapparatlar", "Ֆոտոխցիկներ", "Fotoaparatlar"),
    },
  },
  bags: {
    name: pair("Bags & accessories", "Сумки та аксесуари", "Sumkalar va aksessuarlar", "Պայուսակներ և աքսեսուարներ", "Çantalar və aksesuarlar"),
    subs: {
      bags: pair("Bags", "Сумки", "Sumkalar", "Պայուսակներ", "Çantalar"),
      wallets: pair("Wallets", "Гаманці", "Hamyonlar", "Դրամապանակներ", "Pulqabılar"),
      sunglasses: pair("Sunglasses", "Сонцезахисні окуляри", "Quyosh ko'zoynaklari", "Արևային ակնոցներ", "Gün eynəkləri"),
    },
  },
  watches: {
    name: pair("Watches", "Годинники", "Soatlar", "Ժամացույցներ", "Saatlar"),
    subs: {
      classic: pair("Classic", "Класичні", "Klassik", "Դասական", "Klassik"),
      smart: pair("Smartwatches", "Смарт-годинники", "Smart-soatlar", "Սմարթ ժամացույցներ", "Smart saatlar"),
    },
  },
  beauty: {
    name: pair("Fragrance & haircare", "Парфумерія та догляд за волоссям", "Atir va soch parvarishi", "Օծանելիք և մազերի խնամք", "Ətir və saç baxımı"),
    brandMenuLabel: pair("Fragrance", "Парфумерія", "Atir", "Օծանելիք", "Ətir"),
    subs: {
      perfume: pair("Perfume", "Парфуми", "Atirlar", "Օծանելիք", "Ətirlər"),
      haircare: pair("Haircare", "Догляд за волоссям", "Soch parvarishi", "Մազերի խնամք", "Saç baxımı"),
      vitamins: pair("Vitamins, minerals and proteins", "Вітаміни, мінерали та протеїни", "Vitaminlar, minerallar va proteinlar", "Վիտամիններ, միներալներ և պրոտեիններ", "Vitaminlər, minerallar və proteinlər"),
    },
  },
  kids: {
    name: pair("Kids", "Дитяче", "Bolalar", "Մանկական", "Uşaq"),
    subs: {
      clothing: pair("Clothing", "Одяг", "Kiyim", "Հագուստ", "Geyim"),
      shoes: pair("Shoes", "Взуття", "Oyoq kiyim", "Կոշիկ", "Ayaqqabı"),
      toys: pair("Toys", "Іграшки", "O'yinchoqlar", "Խաղալիքներ", "Oyuncaqlar"),
    },
  },
}

export const colorCopy: Record<string, Pair> = {
  black: pair("Black", "Чорний", "Qora", "Սև", "Qara"),
  white: pair("White", "Білий", "Oq", "Սպիտակ", "Ağ"),
  pink: pair("Pink", "Рожевий", "Pushti", "Վարդագույն", "Çəhrayı"),
  gray: pair("Gray", "Сірий", "Kulrang", "Մոխրագույն", "Boz"),
  blue: pair("Blue", "Синій", "Ko'k", "Կապույտ", "Göy"),
  silver: pair("Silver", "Сріблястий", "Kumushrang", "Արծաթագույն", "Gümüşü"),
  midnight: pair("Black", "Чорний", "Qora", "Սև", "Qara"),
  brown: pair("Brown", "Коричневий", "Jigarrang", "Շագանակագույն", "Qəhvəyi"),
  gold: pair("Gold", "Золотий", "Oltinrang", "Ոսկեգույն", "Qızılı"),
  navy: pair("Blue", "Синій", "Ko'k", "Կապույտ", "Göy"),
  classic: pair("Classic", "Класичний", "Klassik", "Դասական", "Klassik"),
  starlight: pair("Starlight", "Світлий", "Och", "Բաց", "Açıq"),
  multi: pair("Multicolor", "Різнокольоровий", "Rang-barang", "Բազմագույն", "Çoxrəngli"),
}

export const optionCopy: Record<string, Pair> = {
  "128 გბ": pair("128 GB", "128 ГБ", "128 GB", "128 ԳԲ", "128 GB"),
  "256 გბ": pair("256 GB", "256 ГБ", "256 GB", "256 ԳԲ", "256 GB"),
  "512 გბ": pair("512 GB", "512 ГБ", "512 GB", "512 ԳԲ", "512 GB"),
  "1 ტბ": pair("1 TB", "1 ТБ", "1 TB", "1 ՏԲ", "1 TB"),
  სტანდარტული: pair("Standard", "Стандарт", "Standart", "Ստանդարտ", "Standart"),
  დისკით: pair("With disc", "З диском", "Diskli", "Սկավառակով", "Diskli"),
  ციფრული: pair("Digital", "Цифрова", "Raqamli", "Թվային", "Rəqəmsal"),
  კორპუსი: pair("Body", "Корпус", "Korpus", "Իրան", "Korpus"),
  პატარა: pair("Small", "Мала", "Kichik", "Փոքր", "Kiçik"),
  საშუალო: pair("Medium", "Середня", "O'rtacha", "Միջին", "Orta"),
  "ერთი ზომა": pair("One size", "Один розмір", "Yagona o'lcham", "Մեկ չափս", "Tək ölçü"),
  "40 მმ": pair("40 mm", "40 мм", "40 mm", "40 մմ", "40 mm"),
  "35 მმ": pair("35 mm", "35 мм", "35 mm", "35 մմ", "35 mm"),
  "41 მმ": pair("41 mm", "41 мм", "41 mm", "41 մմ", "41 mm"),
  "45 მმ": pair("45 mm", "45 мм", "45 mm", "45 մմ", "45 mm"),
  "42 მმ": pair("42 mm", "42 мм", "42 mm", "42 մմ", "42 mm"),
  "60 მლ": pair("60 ml", "60 мл", "60 ml", "60 մլ", "60 ml"),
  "100 მლ": pair("100 ml", "100 мл", "100 ml", "100 մլ", "100 ml"),
  "50 მლ": pair("50 ml", "50 мл", "50 ml", "50 մլ", "50 ml"),
  "30 მლ": pair("30 ml", "30 мл", "30 ml", "30 մլ", "30 ml"),
  "4წ": pair("4Y", "4 р.", "4 yosh", "4 տ.", "4 yaş"),
  "6წ": pair("6Y", "6 р.", "6 yosh", "6 տ.", "6 yaş"),
  "8წ": pair("8Y", "8 р.", "8 yosh", "8 տ.", "8 yaş"),
  "1 ნაკრები": pair("1 set", "1 набір", "1 to'plam", "1 հավաքածու", "1 dəst"),
}

export const productCopy: Record<string, TextCopy> = {
  "nike-af1": {
    description: pair("A classic leather sneaker for every day. An original pair from US stock, with the full size run.", "Класичні шкіряні кросівки на щодень. Оригінальна пара з американського запасу, з повною сіткою розмірів.", "Har kunga mo'ljallangan klassik charm krossovka. Amerika zaxirasidan original juftlik, to'liq o'lchamlar bilan.", "Ամենօրյա դասական կաշվե կոշիկ։ Օրիգինալ զույգ ամերիկյան պաշարից, ամբողջ չափսերով։", "Hər gün üçün klassik dəri krossovka. Amerika ehtiyatından orijinal cüt, tam ölçü sırası ilə."),
  },
  "nike-pegasus": {
    description: pair("A lightweight running shoe with soft cushioning. A women's model in several colors and sizes.", "Легкі бігові кросівки з м'якою амортизацією. Жіноча модель у кількох кольорах і розмірах.", "Yumshoq amortizatsiyali yengil yugurish krossovkasi. Bir necha rang va o'lchamdagi ayollar modeli.", "Թեթև վազքի կոշիկ փափուկ ամորտիզացիայով։ Կանացի մոդել մի քանի գույնով և չափսով։", "Yumşaq amortizasiyalı yüngül qaçış ayaqqabısı. Bir neçə rəng və ölçüdə qadın modeli."),
  },
  "adidas-samba": {
    description: pair("The classic Samba silhouette in suede and leather. Selected sizes are on sale this week.", "Класичний силует Samba із замші та шкіри. Обрані розміри цього тижня зі знижкою.", "Zamsha va charmdan klassik Samba silueti. Tanlangan o'lchamlar shu hafta chegirmada.", "Դասական Samba ուրվագիծ՝ զամշից և կաշվից։ Ընտրված չափսերն այս շաբաթ զեղչով են։", "Zamşa və dəridən klassik Samba silueti. Seçilmiş ölçülər bu həftə endirimdədir."),
  },
  "nb-550": {
    description: pair("A retro basketball silhouette in clean colors. Original New Balance, men's sizes.", "Ретро-силует баскетбольного кросівка в спокійних кольорах. Оригінальний New Balance, чоловічі розміри.", "Tiniq ranglardagi retro basketbol silueti. Original New Balance, erkaklar o'lchamlari.", "Ռետրո բասկետբոլային ուրվագիծ հանգիստ գույներով։ Օրիգինալ New Balance, տղամարդու չափսեր։", "Sakit rənglərdə retro basketbol silueti. Orijinal New Balance, kişi ölçüləri."),
  },
  "nike-kids": {
    name: pair("Revolution 7 Kids", "Revolution 7 дитячі", "Revolution 7 bolalar", "Revolution 7 մանկական", "Revolution 7 uşaq"),
    description: pair("A lightweight kids' sneaker with a flexible sole. Sizes 28 to 32.", "Легкі дитячі кросівки з гнучкою підошвою. Розміри від 28 до 32.", "Egilib-bukiladigan taglikli yengil bolalar krossovkasi. 28 dan 32 gacha o'lchamlar.", "Թեթև մանկական կոշիկ ճկուն ներբանով։ Չափսեր 28-ից 32։", "Əyilən altlıqlı yüngül uşaq krossovkası. 28-dən 32-yə qədər ölçülər."),
  },
  "nike-hoodie": {
    name: pair("Tech Fleece Hoodie", "Худі Tech Fleece", "Tech Fleece xudi", "Tech Fleece հուդի", "Tech Fleece hudi"),
    description: pair("A warm, light fleece hoodie for the city. Available sizes depend on the color.", "Тепле й легке флісове худі для міста. Доступні розміри залежать від кольору.", "Shahar uchun issiq va yengil flis xudi. Mavjud o'lchamlar rangga bog'liq.", "Տաք և թեթև ֆլիսե հուդի քաղաքի համար։ Հասանելի չափսերը կախված են գույնից։", "Şəhər üçün isti və yüngül flis hudi. Mövcud ölçülər rəngdən asılıdır."),
  },
  "adidas-tee": {
    name: pair("Trefoil Tee", "Футболка Trefoil", "Trefoil futbolka", "Trefoil շապիկ", "Trefoil futbolka"),
    description: pair("A cotton tee with the Trefoil mark. An everyday style in several colors.", "Бавовняна футболка зі знаком Trefoil. Повсякденна модель у кількох кольорах.", "Trefoil belgili paxta futbolka. Bir necha rangdagi kundalik model.", "Բամբակե շապիկ Trefoil նշանով։ Ամենօրյա ոճ մի քանի գույնով։", "Trefoil nişanlı pambıq futbolka. Bir neçə rəngdə gündəlik model."),
  },
  "levis-501": {
    description: pair("A straight-leg jean that has barely changed in decades. Selected waist sizes are on sale.", "Джинси прямого крою, які майже не змінювалися десятиліттями. Обрані розміри талії зі знижкою.", "O'nlab yillar deyarli o'zgarmagan to'g'ri jinsi. Tanlangan bel o'lchamlari chegirmada.", "Ուղիղ ջինս, որը տասնամյակներ գրեթե չի փոխվել։ Ընտրված գոտկատեղի չափսերը զեղչով են։", "Onilliklər boyu demək olar ki, dəyişməyən düz cins. Seçilmiş bel ölçüləri endirimdədir."),
  },
  "nike-jacket": {
    name: pair("Windrunner Jacket", "Куртка Windrunner", "Windrunner kurtka", "Windrunner բաճկոն", "Windrunner gödəkçə"),
    description: pair("A lightweight windbreaker in one color. Sizes S to XL, with no color to choose.", "Легка вітровка в одному кольорі. Розміри від S до XL, вибір кольору не потрібен.", "Bir rangli yengil shamol kurtkasi. S dan XL gacha, rang tanlash shart emas.", "Թեթև հողմապաշտպան մեկ գույնով։ Չափսեր S-ից XL, գույն ընտրել պետք չէ։", "Bir rəngli yüngül külək gödəkçəsi. S-dən XL-ə qədər, rəng seçimi yoxdur."),
  },
  "iphone-16": {
    description: pair("The new iPhone in official US packaging. Changing the color changes the photos and the storage options.", "Новий iPhone в офіційній американській комплектації. Зміна кольору змінює і фото, і доступну пам'ять.", "Rasmiy Amerika qadoqidagi yangi iPhone. Rang o'zgarsa, suratlar va xotira variantlari ham o'zgaradi.", "Նոր iPhone-ը պաշտոնական ամերիկյան փաթեթով։ Գույնը փոխելիս փոխվում են և լուսանկարները, և հիշողության տարբերակները։", "Rəsmi Amerika qablaşdırmasında yeni iPhone. Rəng dəyişəndə şəkillər və yaddaş variantları da dəyişir."),
  },
  "macbook-air": {
    description: pair("A thin laptop for everyday work. The silver and black models come with different storage.", "Тонкий ноутбук для щоденної роботи. У сріблястої та чорної моделі різна пам'ять.", "Kundalik ish uchun yupqa noutbuk. Kumush va qora modellarning xotirasi har xil.", "Բարակ նոթբուք ամենօրյա աշխատանքի համար։ Արծաթագույն և սև մոդելների հիշողությունը տարբեր է։", "Gündəlik iş üçün nazik noutbuk. Gümüş və qara modellərin yaddaşı fərqlidir."),
  },
  "sony-xm5": {
    description: pair("Wireless headphones with noise cancelling. Black and silver, both in the full set.", "Бездротові навушники з шумозаглушенням. Чорна та срібляста версії, обидві в повній комплектації.", "Shovqinni bosuvchi simsiz quloqchin. Qora va kumush, ikkalasi ham to'liq komplektda.", "Անլար ականջակալներ աղմուկի խլացմամբ։ Սև և արծաթագույն, երկուսն էլ լրիվ կոմպլեկտով։", "Səsboğucu simsiz qulaqlıq. Qara və gümüş, hər ikisi tam komplektdədir."),
  },
  ps5: {
    description: pair("A home console in one color. Choose the disc or digital edition — color dots stay hidden on this model.", "Домашня консоль в одному кольорі. Оберіть дискову або цифрову версію — кольорові кружки на цій моделі приховані.", "Bir rangli uy konsoli. Diskli yoki raqamli versiyani tanlang — bu modelda rang nuqtalari yashirin.", "Տնային կոնսոլ մեկ գույնով։ Ընտրեք սկավառակով կամ թվային տարբերակը. այս մոդելում գունավոր կետերը թաքնված են։", "Bir rəngli ev konsolu. Diskli və ya rəqəmsal versiyanı seçin — bu modeldə rəng nöqtələri gizli qalır."),
  },
  "sony-a7c": {
    description: pair("A compact full-frame camera. Two colors, the same body kit.", "Компактна повнокадрова камера. Два кольори, одна комплектація корпусу.", "Ixcham to'liq kadrli fotoapparat. Ikki rang, bir xil korpus komplekti.", "Կոմպակտ լիակադր տեսախցիկ։ Երկու գույն, նույն կորպուսի կոմպլեկտը։", "Yığcam tam kadrlı fotoaparat. İki rəng, eyni korpus komplekti."),
  },
  "coach-tabby": {
    description: pair("A leather shoulder bag with a turn-lock. The brown and black models offer different sizes.", "Шкіряна сумка на плече із застібкою. У коричневої та чорної моделі різний вибір розміру.", "Qulf-burama charm yelka sumkasi. Jigarrang va qora modellarning o'lchamlari farq qiladi.", "Կաշվե ուսապայուսակ պտտվող կողպեքով։ Շագանակագույն և սև մոդելների չափսերը տարբեր են։", "Burulan kilidli dəri çiyin çantası. Qəhvəyi və qara modellərin ölçüləri fərqlidir."),
  },
  "coach-wallet": {
    name: pair("Essential Wallet", "Гаманець Essential", "Essential hamyon", "Essential դրամապանակ", "Essential pulqabı"),
    description: pair("A compact leather wallet in one color. Color dots stay hidden because there is no other option.", "Компактний шкіряний гаманець в одному кольорі. Кольорові кружки приховані, бо іншого варіанта немає.", "Bir rangli ixcham charm hamyon. Boshqa variant yo'qligi uchun rang nuqtalari yashirin.", "Կոմպակտ կաշվե դրամապանակ մեկ գույնով։ Գունավոր կետերը թաքնված են, որովհետև այլ տարբերակ չկա։", "Bir rəngli yığcam dəri pulqabı. Başqa variant olmadığı üçün rəng nöqtələri gizlidir."),
  },
  "mk-tote": {
    name: pair("Jet Set Tote", "Сумка Jet Set", "Jet Set sumka", "Jet Set պայուսակ", "Jet Set çanta"),
    description: pair("An everyday tote in two colors. The size stays the same; only the color and photo change.", "Повсякденна сумка-тоут у двох кольорах. Розмір один, змінюються лише колір і фото.", "Ikki rangli kundalik sumka. O'lcham bir xil, faqat rang va surat o'zgaradi.", "Ամենօրյա տոտ պայուսակ երկու գույնով։ Չափսը նույնն է, փոխվում են միայն գույնն ու լուսանկարը։", "İki rəngli gündəlik çanta. Ölçü eyni qalır, yalnız rəng və şəkil dəyişir."),
  },
  rayban: {
    description: pair("The classic aviator with mineral glass. Gold and black frames, at the sale price.", "Класичні авіатори з мінеральним склом. Золота та чорна оправа за акційною ціною.", "Mineral oynali klassik aviator. Oltin va qora rama, aksiya narxida.", "Դասական ավիատոր հանքային ապակիով։ Ոսկեգույն և սև շրջանակ, ակցիոն գնով։", "Mineral şüşəli klassik aviator. Qızılı və qara çərçivə, endirim qiymətinə."),
  },
  "tissot-prx": {
    description: pair("A classic watch with an integrated bracelet. Silver is 40 mm only; black comes in 35 and 40 mm.", "Класичний годинник з інтегрованим браслетом. Сріблястий лише 40 мм, чорний — 35 і 40 мм.", "Biriktirilgan brasletli klassik soat. Kumush faqat 40 mm, qora 35 va 40 mm.", "Դասական ժամացույց ինտեգրված թևնոցով։ Արծաթագույնը միայն 40 մմ է, սևը՝ 35 և 40 մմ։", "İnteqrasiya olunmuş bilərzikli klassik saat. Gümüş yalnız 40 mm-dir, qara 35 və 40 mm-dir."),
  },
  "apple-watch": {
    description: pair("A smartwatch with an aluminum case. Black is available in 41 and 45 mm; the light color is 45 mm only.", "Смарт-годинник з алюмінієвим корпусом. Чорний є в 41 і 45 мм, світлий — лише 45 мм.", "Alyuminiy korpusli smart-soat. Qora 41 va 45 mm, och rang faqat 45 mm.", "Սմարթ ժամացույց ալյումինե իրանով։ Սևը կա 41 և 45 մմ, բաց գույնը՝ միայն 45 մմ։", "Alüminium korpuslu smart saat. Qara 41 və 45 mm-dir, açıq rəng yalnız 45 mm-dir."),
  },
  "seiko-5": {
    description: pair("An automatic watch in one color and one size. It goes straight into the cart.", "Автоматичний годинник в одному кольорі та одному розмірі. Вибір одразу додається в кошик.", "Bir rang va bir o'lchamdagi avtomatik soat. To'g'ridan-to'g'ri savatga qo'shiladi.", "Ավտոմատ ժամացույց մեկ գույնով և մեկ չափսով։ Անմիջապես ավելանում է զամբյուղ։", "Bir rəng və bir ölçüdə avtomatik saat. Birbaşa səbətə əlavə olunur."),
  },
  "dior-sauvage": {
    description: pair("Dior Sauvage in one presentation. There is no color choice — only the size changes, 60 or 100 ml.", "Dior Sauvage в одній комплектації. Колір не обирається — змінюється лише об'єм, 60 або 100 мл.", "Dior Sauvage bitta ko'rinishda. Rang tanlanmaydi — faqat hajm o'zgaradi, 60 yoki 100 ml.", "Dior Sauvage-ը մեկ տեսքով։ Գույն չի ընտրվում. փոխվում է միայն ծավալը՝ 60 կամ 100 մլ։", "Dior Sauvage bir görünüşdə. Rəng seçilmir — yalnız həcm dəyişir, 60 və ya 100 ml."),
  },
  "chanel-5": {
    description: pair("Chanel N°5 in the classic bottle. One look, two sizes.", "Chanel N°5 у класичному флаконі. Один вигляд, два об'єми.", "Klassik flakondagi Chanel N°5. Bitta ko'rinish, ikki hajm.", "Chanel N°5-ը դասական շշով։ Մեկ տեսք, երկու ծավալ։", "Klassik flakonda Chanel N°5. Bir görünüş, iki həcm."),
  },
  "tf-oud": {
    description: pair("A wood and spice scent. One color, two sizes.", "Аромат дерева та спецій. Один колір, два об'єми.", "Yog'och va ziravorlar hidi. Bir rang, ikki hajm.", "Փայտի և համեմունքի բույր։ Մեկ գույն, երկու ծավալ։", "Ağac və ədviyyat ətri. Bir rəng, iki həcm."),
  },
  "dior-scalp": {
    name: pair("Scalp Oil", "Олія для шкіри голови", "Bosh terisi moyi", "Գլխամաշկի յուղ", "Baş dərisinin yağı"),
    description: pair("A hair oil for a dry scalp. 30 or 50 ml.", "Олія для догляду за сухим скальпом. Об'єм 30 або 50 мл.", "Quruq bosh terisi uchun moy. 30 yoki 50 ml.", "Յուղ չոր գլխամաշկի համար։ 30 կամ 50 մլ։", "Quru baş dərisi üçün yağ. 30 və ya 50 ml."),
  },
  "kids-tee": {
    name: pair("Cotton Tee", "Бавовняна футболка", "Paxta futbolka", "Բամբակե շապիկ", "Pambıq futbolka"),
    description: pair("A soft cotton kids' tee. Two colors and kids' sizes.", "М'яка бавовняна дитяча футболка. Два кольори та дитячі розміри.", "Yumshoq paxtali bolalar futbolkasi. Ikki rang va bolalar o'lchamlari.", "Փափուկ բամբակե մանկական շապիկ։ Երկու գույն և մանկական չափսեր։", "Yumşaq pambıq uşaq futbolkası. İki rəng və uşaq ölçüləri."),
  },
  "kids-shoes": {
    name: pair("Court Sneakers", "Повсякденні кросівки", "Kundalik krossovka", "Ամենօրյա կոշիկներ", "Gündəlik krossovka"),
    description: pair("Everyday kids' shoes with a flexible sole.", "Дитяче повсякденне взуття з гнучкою підошвою.", "Egilib-bukiladigan taglikli kundalik bolalar oyoq kiyimi.", "Ամենօրյա մանկական կոշիկ ճկուն ներբանով։", "Əyilən altlıqlı gündəlik uşaq ayaqqabısı."),
  },
  "kids-toy": {
    name: pair("Building Set", "Набір конструктора", "Konstruktor to'plami", "Կոնստրուկտորի հավաքածու", "Konstruktor dəsti"),
    description: pair("A kids' building set in one kit. There is no color choice.", "Дитячий конструктор в одному комплекті. Вибору кольору немає.", "Bitta komplektdagi bolalar konstrukturi. Rang tanlash yo'q.", "Մանկական կոնստրուկտոր մեկ հավաքածուով։ Գույնի ընտրություն չկա։", "Bir dəstdə uşaq konstruktoru. Rəng seçimi yoxdur."),
  },
}

export const postCopy: Record<string, PostCopy> = {
  "rogor-sheukvetot-amerikidan": {
    title: pair("How to order from the US", "Як замовити товар з Америки", "Amerikadan qanday buyurtma qilish", "Ինչպես պատվիրել Ամերիկայից", "Amerikadan necə sifariş etmək"),
    excerpt: pair("Pick a forwarder in the US, confirm the address, and we will deliver the parcel there.", "Оберіть перевізника в США, підтвердьте адресу, і ми доставимо посилку туди.", "AQShda yuk tashuvchini tanlang, manzilni tasdiqlang va posilkani o'sha yerga yetkazamiz.", "Ընտրեք փոխադրող ԱՄՆ-ում, հաստատեք հասցեն, և մենք ծանրոցը կհասցնենք այնտեղ։", "ABŞ-da daşıyıcı seçin, ünvanı təsdiqləyin və bağlamanı ora çatdıracağıq."),
    date: pair("November 18, 2026", "18 листопада 2026", "18 noyabr 2026", "18 նոյեմբերի 2026", "18 noyabr 2026"),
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
      uz: [
        "SHOPOHIT.COM da buyurtma katalogdan boshlanadi. Rang, o'lcham yoki xotirani tanlab, savatga qo'shasiz.",
        "To'lovdan so'ng posilka AQShda ko'rsatgan yuk tashuvchingizgacha bepul boradi. Bu siz allaqachon foydalanadigan istalgan xizmat bo'lishi mumkin.",
        "Topshirilgach tasdiq olasiz. Undan keyin mahsulot yuk tashuvchingiz qoidalariga ko'ra Gruziyaga keladi.",
      ],
      hy: [
        "SHOPOHIT.COM-ում պատվերը սկսվում է կատալոգից։ Ընտրում եք գույն, չափս կամ հիշողություն և ավելացնում զամբյուղ։",
        "Վճարումից հետո ծանրոցն անվճար գնում է ԱՄՆ-ում ձեր նշած փոխադրողին։ Դա կարող է լինել ցանկացած ծառայություն, որն արդեն օգտագործում եք։",
        "Հանձնելուց հետո ստանում եք հաստատում։ Այնուհետև ապրանքը գալիս է Վրաստան ձեր փոխադրողի կանոններով։",
      ],
      az: [
        "SHOPOHIT.COM-da sifariş kataloqdan başlayır. Rəng, ölçü və ya yaddaş seçib səbətə əlavə edirsiniz.",
        "Ödənişdən sonra bağlama ABŞ-da göstərdiyiniz daşıyıcıya pulsuz gedir. Bu, artıq istifadə etdiyiniz istənilən xidmət ola bilər.",
        "Təhvil veriləndən sonra təsdiq alırsınız. Oradan məhsul daşıyıcınızın qaydaları ilə Gürcüstana gəlir.",
      ],
    },
  },
  "sezonis-gidi-2026": {
    title: pair("A short guide to the 2026 season", "Короткий гід сезону 2026", "2026 mavsumining qisqa qo'llanmasi", "2026 սեզոնի կարճ ուղեցույց", "2026 mövsümünün qısa bələdçisi"),
    excerpt: pair("The shoes, clothing and accessories people ask about most this season.", "Взуття, одяг і аксесуари, про які цього сезону питають найчастіше.", "Bu mavsumda eng ko'p so'raladigan oyoq kiyim, kiyim va aksessuarlar.", "Կոշիկ, հագուստ և աքսեսուարներ, որոնց մասին այս սեզոն ամենաշատն են հարցնում։", "Bu mövsüm ən çox soruşulan ayaqqabı, geyim və aksesuarlar."),
    date: pair("November 2, 2026", "2 листопада 2026", "2 noyabr 2026", "2 նոյեմբերի 2026", "2 noyabr 2026"),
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
      uz: [
        "Mavsum hamon toza siluetlarga tayanadi: oq va qora krossovkalar, to'g'ri jinsi va yengil kurtka.",
        "Aksessuarlar orasida charm sumka va klassik soat ajralib turadi. Bitta narsa qo'shsangiz, neytral rang qolgan garderobga mos keladi.",
        "Texnikada talab telefon va quloqchinlarda barqaror. Chegirmali modellar aksiya sahifasida jamlangan.",
      ],
      hy: [
        "Սեզոնի հիմքը դեռ մաքուր ուրվագծերն են՝ սպիտակ և սև կոշիկներ, ուղիղ ջինս և թեթև բաճկոն։",
        "Աքսեսուարներից առանձնանում են կաշվե պայուսակն ու դասական ժամացույցը։ Եթե մեկ իր եք ավելացնում, չեզոք գույնն ավելի լավ է համադրվում մնացածի հետ։",
        "Տեխնիկայում պահանջարկը կայուն է հեռախոսների և ականջակալների վրա։ Զեղչված մոդելները հավաքված են ակցիաների էջում։",
      ],
      az: [
        "Mövsüm yenə də təmiz siluetlərə söykənir: ağ və qara krossovkalar, düz cins və yüngül gödəkçə.",
        "Aksesuarlar arasında dəri çanta və klassik saat seçilir. Bir əşya əlavə edirsinizsə, neytral rəng qalan qarderoba uyğun gəlir.",
        "Texnikada tələb telefon və qulaqlıqlarda sabitdir. Endirimli modellər aksiya səhifəsində toplanır.",
      ],
    },
  },
  "originalis-shemowmeba": {
    title: pair("How we check that it's original", "Як ми перевіряємо оригінал", "Original ekanini qanday tekshiramiz", "Ինչպես ենք ստուգում օրիգինալը", "Orijinal olduğunu necə yoxlayırıq"),
    excerpt: pair("Every batch comes from official US retailers and ships sealed.", "Кожна партія надходить з офіційних магазинів Америки і відправляється запечатаною.", "Har bir partiya Amerika rasmiy do'konlaridan keladi va yopiq holda jo'natiladi.", "Յուրաքանչյուր խմբաքանակ գալիս է ԱՄՆ պաշտոնական խանութներից և ուղարկվում է փակ վիճակում։", "Hər partiya ABŞ-ın rəsmi mağazalarından gəlir və bağlı göndərilir."),
    date: pair("October 20, 2026", "20 жовтня 2026", "20 oktabr 2026", "20 հոկտեմբերի 2026", "20 oktyabr 2026"),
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
      uz: [
        "Tovarni brendning rasmiy yoki vakolatli Amerika do'konidan olamiz. Qayta sotuv bozoridan olmaymiz.",
        "Oyoq kiyim va kiyimni zavod belgilari bo'yicha, texnikani yopiq komplekt bo'yicha, atirni esa flakon va quti kodlari bo'yicha tekshiramiz.",
        "Agar buyum tavsifga mos kelmasa, buyurtma topshirishdan oldin to'xtaydi. Shuning uchun topshirish kafolatlangan.",
      ],
      hy: [
        "Ապրանքը վերցնում ենք բրենդի պաշտոնական կամ լիազորված ամերիկյան խանութից։ Երկրորդային շուկայից չենք գնում։",
        "Կոշիկն ու հագուստը ստուգում ենք գործարանային նշումներով, տեխնիկան՝ փակ կոմպլեկտով, օծանելիքը՝ շշի և տուփի կոդերով։",
        "Եթե իրն չի համապատասխանում նկարագրությանը, պատվերը կանգնում է մինչև հանձնումը։ Դրա համար էլ հանձնումը երաշխավորված է։",
      ],
      az: [
        "Məhsulu brendin rəsmi və ya səlahiyyətli Amerika mağazasından alırıq. Təkrar satış bazarından almırıq.",
        "Ayaqqabı və geyimi zavod nişanları ilə, texnikanı bağlı komplektlə, ətri isə flakon və qutu kodları ilə yoxlayırıq.",
        "Əşya təsvirə uyğun gəlmirsə, sifariş təhvildən əvvəl dayanır. Ona görə də təhvil zəmanətlidir.",
      ],
    },
  },
}

export const heroCopy: Record<string, HeroCopy> = {
  originals: {
    kicker: pair("From the US, original", "З Америки, оригінал", "Amerikadan, original", "Ամերիկայից, օրիգինալ", "Amerikadan, orijinal"),
    title: pair("Brands you trust, in one store", "Бренди, яким довіряєте, в одному магазині", "Ishonadigan brendlaringiz, bitta do'konda", "Բրենդներ, որոնց վստահում եք, մեկ խանութում", "Güvəndiyiniz brendlər, bir mağazada"),
    subtitle: pair("Nike, Apple, Coach, Tissot and Dior — a clear price in dollars.", "Nike, Apple, Coach, Tissot і Dior — прозора ціна в доларах.", "Nike, Apple, Coach, Tissot va Dior — aniq narx dollarda.", "Nike, Apple, Coach, Tissot և Dior — պարզ գին դոլարով։", "Nike, Apple, Coach, Tissot və Dior — aydın qiymət dollarda."),
  },
  tech: {
    kicker: pair("Electronics", "Техніка", "Texnika", "Տեխնիկա", "Texnika"),
    title: pair("Phones, laptops and consoles", "Телефони, ноутбуки та консолі", "Telefonlar, noutbuklar va konsollar", "Հեռախոսներ, նոթբուքեր և կոնսոլներ", "Telefonlar, noutbuklar və konsollar"),
    subtitle: pair("Apple, Sony and PlayStation in official US packaging.", "Apple, Sony та PlayStation в офіційній американській комплектації.", "Apple, Sony va PlayStation rasmiy Amerika qadoqida.", "Apple, Sony և PlayStation պաշտոնական ամերիկյան փաթեթով։", "Apple, Sony və PlayStation rəsmi Amerika qablaşdırmasında."),
  },
  sale: {
    kicker: pair("This week's edit", "Вибір цього тижня", "Shu haftaning tanlovi", "Այս շաբաթվա ընտրանին", "Bu həftənin seçimi"),
    title: pair("Selected styles at a seasonal price", "Обрані моделі за сезонною ціною", "Mavsumiy narxdagi tanlangan modellar", "Ընտրված մոդելներ սեզոնային գնով", "Mövsümi qiymətə seçilmiş modellər"),
    subtitle: pair("Markdowns on shoes, clothing and accessories.", "Знижки на взуття, одяг і аксесуари.", "Oyoq kiyim, kiyim va aksessuarlarga chegirmalar.", "Զեղչեր կոշիկի, հագուստի և աքսեսուարների վրա։", "Ayaqqabı, geyim və aksesuarlara endirimlər."),
  },
}
