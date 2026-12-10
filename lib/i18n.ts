import { categories, heroSlides, posts } from "@/lib/data"
import type { BlogPost, Category, Product } from "@/lib/types"
import {
  categoryCopy,
  colorCopy,
  heroCopy,
  optionCopy,
  postCopy,
  productCopy,
} from "@/lib/i18n-content"

export const locales = ["en", "ka", "uk", "uz", "hy", "az"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "ka"
export const localeCookie = "shopohit-locale"

export function isLocale(value: string | undefined | null): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value)
}

export const localeOptions = [
  { id: "en" as const, label: "English" },
  { id: "ka" as const, label: "ქართული" },
  { id: "uk" as const, label: "Українська" },
  { id: "uz" as const, label: "Oʻzbekcha" },
  { id: "hy" as const, label: "Հայերեն" },
  { id: "az" as const, label: "Azərbaycan" },
]

function ukPlural(n: number, one: string, few: string, many: string) {
  const n10 = n % 10
  const n100 = n % 100
  if (n10 === 1 && n100 !== 11) return `${n} ${one}`
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return `${n} ${few}`
  return `${n} ${many}`
}

const ka = {
  language: "ენა",
  close: "დახურვა",
  nav: {
    home: "მთავარი",
    categories: "კატეგორიები",
    brands: "ბრენდები",
    sales: "აქციები",
    about: "ჩვენ შესახებ",
    blog: "ბლოგი",
    contact: "კონტაქტი",
    search: "ძიება",
    cart: "კალათა",
    menu: "მენიუ",
    account: "ანგარიში",
  },
  hero: {
    viewCatalog: "კატალოგის ნახვა",
    previous: "წინა სლაიდი",
    next: "შემდეგი სლაიდი",
    slide: (n: number) => `სლაიდი ${n}`,
  },
  trust: {
    original: "100% ორიგინალი ამერიკიდან",
    shipping: "უფასო მიტანა თქვენს მიერ არჩეულ გადამზიდამდე აშშ-ში",
    delivery: "გარანტირებული ჩაბარება",
    price: "ფასი დოლარში, ფარული საკომისიოს გარეშე",
  },
  sections: {
    categories: "კატეგორიები",
    all: "ყველა პროდუქტი",
    sales: "აქციები",
    similar: "მსგავსი პროდუქტები",
    viewAll: "ყველას ნახვა",
  },
  pager: {
    label: "გვერდები",
    previous: "წინა გვერდი",
    next: "შემდეგი გვერდი",
    page: (n: number) => `გვერდი ${n}`,
  },
  badgeNew: "ახალი",
  product: {
    color: "ფერი",
    size: "ზომა",
    memory: "მეხსიერება",
    volume: "მოცულობა",
    version: "ვერსია",
    qty: "რაოდენობა",
    decrease: "შემცირება",
    increase: "გაზრდა",
    add: "კალათაში დამატება",
    image: (n: number) => `სურათი ${n}`,
  },
  cart: {
    title: "კალათა",
    empty: "კალათა ცარიელია",
    emptyHint: "ჯერ არაფერი დაგიმატებიათ.",
    viewCatalog: "კატალოგის ნახვა",
    count: (n: number) => `${n} ნივთი`,
    total: "ჯამი",
    checkout: "შეკვეთის გაფორმება",
    notice: "ონლაინ გადახდა ამ ჩონჩხში ჯერ არ ირთვება. კალათა შენახულია.",
    remove: "წაშლა",
  },
  catalog: {
    title: "კატალოგი",
    count: (n: number) => `${n} პროდუქტი`,
    category: "კატეგორია",
    subcategory: "ქვეკატეგორია",
    brand: "ბრენდი",
    all: "ყველა",
    clear: "გასუფთავება",
    empty: "ამ ფილტრით პროდუქტი ვერ მოიძებნა.",
    viewCatalog: "კატალოგის ნახვა",
    searchTitle: (q: string) => `ძიება: „${q}“`,
  },
  footer: {
    blurb:
      "ორიგინალი პროდუქცია ამერიკიდან — ფეხსაცმელი, ტანსაცმელი, ტექნიკა და პრემიუმ ბრენდები ერთ სივრცეში.",
    quick: "სწრაფი ბმულები",
    categories: "კატეგორიები",
    contact: "კონტაქტი",
    social: "სოციალური ქსელები",
    facebook: "ფეისბუქი",
    instagram: "ინსტაგრამი",
    tiktok: "ტიკტოკი",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% ორიგინალი ამერიკიდან",
  },
  about: {
    title: "ჩვენ შესახებ",
    pageTitle: "ჩვენ შესახებ",
    eyebrow: "SHOPOHIT.COM",
    heading: "ორიგინალი ბრენდები ამერიკიდან, პირდაპირ თქვენამდე",
    p1: "SHOPOHIT.COM მულტიბრენდული ონლაინ მაღაზიაა. ვაგროვებთ ფეხსაცმელს, ტანსაცმელს, ტექნიკას, ჩანთებს, საათებსა და პარფიუმერიას იმ ბრენდებიდან, რომლებსაც ყოველდღე ეძებთ: Nike, Apple, Coach, Tissot, Dior და სხვები.",
    p2: "ყველა ნივთი ორიგინალია და ამერიკის ოფიციალური მაღაზიებიდან მოდის. ფასი დოლარშია, აღწერა კი ზუსტად იმას ამბობს, რასაც კოლოფში იპოვით — ფერს, ზომას ან მეხსიერებას.",
    p3: "შეკვეთის შემდეგ ამანათს უფასოდ მივიტანთ თქვენს მიერ არჩეულ გადამზიდამდე აშშ-ში. ჩაბარება გარანტირებულია: სანამ ამანათი პარტნიორს არ გადაეცემა, შეკვეთა ღია რჩება.",
    aside: "რას იღებთ",
  },
  contact: {
    title: "კონტაქტი",
    intro: "კითხვა გაქვთ შეკვეთაზე, ზომაზე ან გადამზიდზე? მოგვწერეთ და სამუშაო დღეს გიპასუხებთ.",
    place: "თბილისი, საქართველო",
    name: "სახელი",
    email: "ელფოსტა",
    message: "შეტყობინება",
    send: "გაგზავნა",
    sentTitle: "შეტყობინება გაიგზავნა.",
    sentBody: "მალე დაგიკავშირდებით იმ ელფოსტაზე, რომელიც მიუთითეთ.",
  },
  blog: {
    title: "ბლოგი",
    intro: "მოკლე ჩანაწერები შეკვეთაზე, სეზონზე და იმაზე, როგორ ვამოწმებთ ორიგინალს.",
  },
  salesPage: {
    title: "აქციები",
    intro: "შერჩეული პროდუქტები დაბალი ფასით. ფასდაკლება მოქმედებს მანამ, სანამ მარაგი გრძელდება.",
  },
  account: {
    title: "ანგარიში",
    signInTitle: "შესვლა",
    lead: "გააგრძელე Google, Facebook ან Apple ანგარიშით. პირველ შესვლაზე ანგარიში თავისით იქმნება.",
    google: "გაგრძელება Google-ით",
    facebook: "გაგრძელება Facebook-ით",
    apple: "გაგრძელება Apple-ით",
    signedIn: "შესული ხარ",
    email: "ელფოსტა",
    via: "შესვლა",
    signOut: "გასვლა",
    signingIn: "გადამისამართება...",
    notReady: "ეს შესვლა ჯერ არ არის ჩართული.",
    cancelled: "შესვლა გაუქმდა.",
    failed: "შესვლა ვერ მოხერხდა. სცადე თავიდან.",
    unavailable: "შესვლა ამ მომენტში ხელმისაწვდომი არ არის.",
    setup: "ჩასართავად .env.local-ში ჩაწერე პროვაიდერის გასაღებები.",
  },
  notFound: {
    title: "გვერდი ვერ მოიძებნა",
    body: "ეს მისამართი არ არსებობს ან პროდუქტი მოხსნილია.",
    home: "მთავარზე დაბრუნება",
  },
}

const en: Messages = {
  language: "Language",
  close: "Close",
  nav: {
    home: "Home",
    categories: "Categories",
    brands: "Brands",
    sales: "Sale",
    about: "About",
    blog: "Blog",
    contact: "Contact",
    search: "Search",
    cart: "Cart",
    menu: "Menu",
    account: "Account",
  },
  hero: {
    viewCatalog: "Shop the catalog",
    previous: "Previous slide",
    next: "Next slide",
    slide: (n) => `Slide ${n}`,
  },
  trust: {
    original: "100% original from the US",
    shipping: "Free delivery to the US forwarder you choose",
    delivery: "Guaranteed handoff",
    price: "Price in dollars, with no hidden fees",
  },
  sections: {
    categories: "Categories",
    all: "All products",
    sales: "Sale",
    similar: "Similar products",
    viewAll: "View all",
  },
  pager: {
    label: "Pages",
    previous: "Previous page",
    next: "Next page",
    page: (n) => `Page ${n}`,
  },
  badgeNew: "New",
  product: {
    color: "Color",
    size: "Size",
    memory: "Storage",
    volume: "Size",
    version: "Edition",
    qty: "Quantity",
    decrease: "Decrease",
    increase: "Increase",
    add: "Add to cart",
    image: (n) => `Image ${n}`,
  },
  cart: {
    title: "Cart",
    empty: "Your cart is empty",
    emptyHint: "You have not added anything yet.",
    viewCatalog: "Shop the catalog",
    count: (n) => (n === 1 ? "1 item" : `${n} items`),
    total: "Total",
    checkout: "Checkout",
    notice: "Online checkout is not available in this preview yet. Your cart is saved.",
    remove: "Remove",
  },
  catalog: {
    title: "Catalog",
    count: (n) => (n === 1 ? "1 product" : `${n} products`),
    category: "Category",
    subcategory: "Subcategory",
    brand: "Brand",
    all: "All",
    clear: "Clear",
    empty: "No products match this filter.",
    viewCatalog: "Shop the catalog",
    searchTitle: (q) => `Search: “${q}”`,
  },
  footer: {
    blurb:
      "Original goods from the US — shoes, clothing, electronics and premium brands in one place.",
    quick: "Quick links",
    categories: "Categories",
    contact: "Contact",
    social: "Social",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% original from the US",
  },
  about: {
    title: "About",
    pageTitle: "About",
    eyebrow: "SHOPOHIT.COM",
    heading: "Original brands from the US, straight to you",
    p1: "SHOPOHIT.COM is a multi-brand online store. We bring together shoes, clothing, electronics, bags, watches and fragrance from the brands you look for every day: Nike, Apple, Coach, Tissot, Dior and others.",
    p2: "Every item is original and comes from official US retailers. The price is in dollars, and the description matches what you will find in the box — color, size or storage.",
    p3: "After you order, we deliver the parcel for free to the US forwarder you choose. Handoff is guaranteed: the order stays open until the parcel reaches your partner.",
    aside: "What you get",
  },
  contact: {
    title: "Contact",
    intro: "Have a question about an order, a size or a forwarder? Write to us and we will reply on a business day.",
    place: "Tbilisi, Georgia",
    name: "Name",
    email: "Email",
    message: "Message",
    send: "Send",
    sentTitle: "Message sent.",
    sentBody: "We will reply soon at the email you entered.",
  },
  blog: {
    title: "Blog",
    intro: "Short notes on ordering, the season, and how we check that an item is original.",
  },
  salesPage: {
    title: "Sale",
    intro: "Selected products at a lower price. The discount lasts while stock does.",
  },
  account: {
    title: "Account",
    signInTitle: "Sign in",
    lead: "Continue with Google, Facebook, or Apple. An account is created the first time you sign in.",
    google: "Continue with Google",
    facebook: "Continue with Facebook",
    apple: "Continue with Apple",
    signedIn: "You are signed in",
    email: "Email",
    via: "Signed in with",
    signOut: "Sign out",
    signingIn: "Redirecting...",
    notReady: "This sign-in is not turned on yet.",
    cancelled: "Sign-in was cancelled.",
    failed: "Sign-in did not finish. Try again.",
    unavailable: "Sign-in is not available right now.",
    setup: "Add the provider keys to .env.local to turn this on in development.",
  },
  notFound: {
    title: "Page not found",
    body: "This address does not exist, or the product has been removed.",
    home: "Back to home",
  },
}

const uk: Messages = {
  language: "Мова",
  close: "Закрити",
  nav: {
    home: "Головна",
    categories: "Категорії",
    brands: "Бренди",
    sales: "Акції",
    about: "Про нас",
    blog: "Блог",
    contact: "Контакти",
    search: "Пошук",
    cart: "Кошик",
    menu: "Меню",
    account: "Акаунт",
  },
  hero: {
    viewCatalog: "Дивитися каталог",
    previous: "Попередній слайд",
    next: "Наступний слайд",
    slide: (n) => `Слайд ${n}`,
  },
  trust: {
    original: "100% оригінал з Америки",
    shipping: "Безкоштовна доставка до обраного вами перевізника в США",
    delivery: "Гарантована передача",
    price: "Ціна в доларах, без прихованих комісій",
  },
  sections: {
    categories: "Категорії",
    all: "Усі товари",
    sales: "Акції",
    similar: "Схожі товари",
    viewAll: "Дивитися всі",
  },
  pager: {
    label: "Сторінки",
    previous: "Попередня сторінка",
    next: "Наступна сторінка",
    page: (n) => `Сторінка ${n}`,
  },
  badgeNew: "Нове",
  product: {
    color: "Колір",
    size: "Розмір",
    memory: "Пам'ять",
    volume: "Об'єм",
    version: "Версія",
    qty: "Кількість",
    decrease: "Зменшити",
    increase: "Збільшити",
    add: "Додати в кошик",
    image: (n) => `Зображення ${n}`,
  },
  cart: {
    title: "Кошик",
    empty: "Кошик порожній",
    emptyHint: "Ви ще нічого не додали.",
    viewCatalog: "Дивитися каталог",
    count: (n) => ukPlural(n, "товар", "товари", "товарів"),
    total: "Разом",
    checkout: "Оформити замовлення",
    notice: "Онлайн-оплата в цій версії ще не вмикається. Кошик збережено.",
    remove: "Видалити",
  },
  catalog: {
    title: "Каталог",
    count: (n) => ukPlural(n, "товар", "товари", "товарів"),
    category: "Категорія",
    subcategory: "Підкатегорія",
    brand: "Бренд",
    all: "Усі",
    clear: "Очистити",
    empty: "За цим фільтром товарів не знайдено.",
    viewCatalog: "Дивитися каталог",
    searchTitle: (q) => `Пошук: «${q}»`,
  },
  footer: {
    blurb:
      "Оригінальні товари з Америки — взуття, одяг, техніка та преміум-бренди в одному місці.",
    quick: "Швидкі посилання",
    categories: "Категорії",
    contact: "Контакти",
    social: "Соцмережі",
    facebook: "Фейсбук",
    instagram: "Інстаграм",
    tiktok: "Тікток",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% оригінал з Америки",
  },
  about: {
    title: "Про нас",
    pageTitle: "Про нас",
    eyebrow: "SHOPOHIT.COM",
    heading: "Оригінальні бренди з Америки, прямо до вас",
    p1: "SHOPOHIT.COM — мультибрендовий інтернет-магазин. Ми збираємо взуття, одяг, техніку, сумки, годинники та парфумерію від брендів, які ви шукаєте щодня: Nike, Apple, Coach, Tissot, Dior та інші.",
    p2: "Кожна річ оригінальна і надходить з офіційних магазинів Америки. Ціна в доларах, а опис каже саме те, що ви знайдете в коробці — колір, розмір або пам'ять.",
    p3: "Після замовлення ми безкоштовно доставляємо посилку до обраного вами перевізника в США. Передача гарантована: поки посилку не віддано партнеру, замовлення лишається відкритим.",
    aside: "Що ви отримуєте",
  },
  contact: {
    title: "Контакти",
    intro: "Є питання щодо замовлення, розміру чи перевізника? Напишіть нам, і ми відповімо в робочий день.",
    place: "Тбілісі, Грузія",
    name: "Ім'я",
    email: "Ел. пошта",
    message: "Повідомлення",
    send: "Надіслати",
    sentTitle: "Повідомлення надіслано.",
    sentBody: "Ми скоро відповімо на адресу, яку ви вказали.",
  },
  blog: {
    title: "Блог",
    intro: "Короткі нотатки про замовлення, сезон і те, як ми перевіряємо оригінал.",
  },
  salesPage: {
    title: "Акції",
    intro: "Обрані товари за нижчою ціною. Знижка діє, доки є в наявності.",
  },
  account: {
    title: "Акаунт",
    signInTitle: "Увійти",
    lead: "Продовжте з Google, Facebook або Apple. Обліковий запис створюється під час першого входу.",
    google: "Продовжити з Google",
    facebook: "Продовжити з Facebook",
    apple: "Продовжити з Apple",
    signedIn: "Ви увійшли",
    email: "Ел. пошта",
    via: "Вхід через",
    signOut: "Вийти",
    signingIn: "Перенаправлення...",
    notReady: "Цей вхід ще не увімкнено.",
    cancelled: "Вхід скасовано.",
    failed: "Не вдалося увійти. Спробуйте ще раз.",
    unavailable: "Вхід зараз недоступний.",
    setup: "Щоб увімкнути в розробці, додайте ключі в .env.local.",
  },
  notFound: {
    title: "Сторінку не знайдено",
    body: "Цієї адреси не існує або товар знято.",
    home: "На головну",
  },
}

export type Messages = typeof ka

const uz: Messages = {
  language: "Til",
  close: "Yopish",
  nav: {
    home: "Bosh sahifa",
    categories: "Toifalar",
    brands: "Brendlar",
    sales: "Aksiyalar",
    about: "Biz haqimizda",
    blog: "Blog",
    contact: "Aloqa",
    search: "Qidiruv",
    cart: "Savat",
    menu: "Menyu",
    account: "Hisob",
  },
  hero: {
    viewCatalog: "Katalogni ko'rish",
    previous: "Oldingi slayd",
    next: "Keyingi slayd",
    slide: (n) => `Slayd ${n}`,
  },
  trust: {
    original: "Amerikadan 100% original",
    shipping: "AQShdagi tanlagan yuk tashuvchingizgacha bepul yetkazish",
    delivery: "Kafolatlangan topshirish",
    price: "Narx dollarda, yashirin komissiyasiz",
  },
  sections: {
    categories: "Toifalar",
    all: "Barcha mahsulotlar",
    sales: "Aksiyalar",
    similar: "O'xshash mahsulotlar",
    viewAll: "Barchasini ko'rish",
  },
  pager: {
    label: "Sahifalar",
    previous: "Oldingi sahifa",
    next: "Keyingi sahifa",
    page: (n) => `Sahifa ${n}`,
  },
  badgeNew: "Yangi",
  product: {
    color: "Rang",
    size: "O'lcham",
    memory: "Xotira",
    volume: "Hajm",
    version: "Versiya",
    qty: "Miqdor",
    decrease: "Kamaytirish",
    increase: "Ko'paytirish",
    add: "Savatga qo'shish",
    image: (n) => `Rasm ${n}`,
  },
  cart: {
    title: "Savat",
    empty: "Savat bo'sh",
    emptyHint: "Hali hech narsa qo'shmagansiz.",
    viewCatalog: "Katalogni ko'rish",
    count: (n) => `${n} ta mahsulot`,
    total: "Jami",
    checkout: "Buyurtmani rasmiylashtirish",
    notice: "Onlayn to'lov bu versiyada hali yoqilmagan. Savat saqlangan.",
    remove: "O'chirish",
  },
  catalog: {
    title: "Katalog",
    count: (n) => `${n} ta mahsulot`,
    category: "Toifa",
    subcategory: "Ichki toifa",
    brand: "Brend",
    all: "Barchasi",
    clear: "Tozalash",
    empty: "Bu filtr bo'yicha mahsulot topilmadi.",
    viewCatalog: "Katalogni ko'rish",
    searchTitle: (q) => `Qidiruv: „${q}“`,
  },
  footer: {
    blurb: "Amerikadan original mahsulotlar — oyoq kiyim, kiyim, texnika va premium brendlar bir joyda.",
    quick: "Tezkor havolalar",
    categories: "Toifalar",
    contact: "Aloqa",
    social: "Ijtimoiy tarmoqlar",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rights: "© 2026 SHOPOHIT.COM",
    original: "Amerikadan 100% original",
  },
  about: {
    title: "Biz haqimizda",
    pageTitle: "Biz haqimizda",
    eyebrow: "SHOPOHIT.COM",
    heading: "Amerikadan original brendlar, to'g'ridan-to'g'ri sizga",
    p1: "SHOPOHIT.COM ko'p brendli onlayn do'kon. Har kuni qidiradigan brendlaringizdan oyoq kiyim, kiyim, texnika, sumka, soat va atirlarni jamlaymiz: Nike, Apple, Coach, Tissot, Dior va boshqalar.",
    p2: "Har bir buyum original va Amerikaning rasmiy do'konlaridan keladi. Narx dollarda, tavsif esa qutida topadigan narsani aytadi — rang, o'lcham yoki xotira.",
    p3: "Buyurtmadan so'ng posilkani AQShdagi tanlagan yuk tashuvchingizgacha bepul yetkazamiz. Topshirish kafolatlangan: posilka hamkorga berilmaguncha buyurtma ochiq qoladi.",
    aside: "Nima olasiz",
  },
  contact: {
    title: "Aloqa",
    intro: "Buyurtma, o'lcham yoki yuk tashuvchi haqida savolingiz bormi? Yozing, ish kunida javob beramiz.",
    place: "Tbilisi, Gruziya",
    name: "Ism",
    email: "Email",
    message: "Xabar",
    send: "Yuborish",
    sentTitle: "Xabar yuborildi.",
    sentBody: "Ko'rsatgan emailingizga tez orada javob beramiz.",
  },
  blog: {
    title: "Blog",
    intro: "Buyurtma, mavsum va originalni qanday tekshirishimiz haqida qisqa yozuvlar.",
  },
  salesPage: {
    title: "Aksiyalar",
    intro: "Tanlangan mahsulotlar arzonroq narxda. Chegirma zaxira tugaguncha amal qiladi.",
  },
  account: {
    title: "Hisob",
    signInTitle: "Kirish",
    lead: "Google, Facebook yoki Apple bilan davom eting. Hisob birinchi kirishda yaratiladi.",
    google: "Google bilan davom etish",
    facebook: "Facebook bilan davom etish",
    apple: "Apple bilan davom etish",
    signedIn: "Hisobingizga kirdingiz",
    email: "Email",
    via: "Kirish",
    signOut: "Chiqish",
    signingIn: "Yo'naltirilmoqda...",
    notReady: "Bu kirish hali yoqilmagan.",
    cancelled: "Kirish bekor qilindi.",
    failed: "Kirish amalga oshmadi. Qayta urinib ko'ring.",
    unavailable: "Kirish hozir mavjud emas.",
    setup: "Ishlab chiqishda yoqish uchun kalitlarni .env.local fayliga yozing.",
  },
  notFound: {
    title: "Sahifa topilmadi",
    body: "Bu manzil yo'q yoki mahsulot olib tashlangan.",
    home: "Bosh sahifaga qaytish",
  },
}

const hy: Messages = {
  language: "Լեզու",
  close: "Փակել",
  nav: {
    home: "Գլխավոր",
    categories: "Կատեգորիաներ",
    brands: "Բրենդներ",
    sales: "Ակցիաներ",
    about: "Մեր մասին",
    blog: "Բլոգ",
    contact: "Կապ",
    search: "Որոնում",
    cart: "Զամբյուղ",
    menu: "Մենյու",
    account: "Հաշիվ",
  },
  hero: {
    viewCatalog: "Դիտել կատալոգը",
    previous: "Նախորդ սլայդ",
    next: "Հաջորդ սլայդ",
    slide: (n) => `Սլայդ ${n}`,
  },
  trust: {
    original: "100% օրիգինալ Ամերիկայից",
    shipping: "Անվճար առաքում ԱՄՆ-ում ձեր ընտրած փոխադրողին",
    delivery: "Երաշխավորված հանձնում",
    price: "Գինը դոլարով, առանց թաքնված միջնորդավճարի",
  },
  sections: {
    categories: "Կատեգորիաներ",
    all: "Բոլոր ապրանքները",
    sales: "Ակցիաներ",
    similar: "Նման ապրանքներ",
    viewAll: "Տեսնել բոլորը",
  },
  pager: {
    label: "Էջեր",
    previous: "Նախորդ էջ",
    next: "Հաջորդ էջ",
    page: (n) => `Էջ ${n}`,
  },
  badgeNew: "Նոր",
  product: {
    color: "Գույն",
    size: "Չափս",
    memory: "Հիշողություն",
    volume: "Ծավալ",
    version: "Տարբերակ",
    qty: "Քանակ",
    decrease: "Նվազեցնել",
    increase: "Ավելացնել",
    add: "Ավելացնել զամբյուղ",
    image: (n) => `Նկար ${n}`,
  },
  cart: {
    title: "Զամբյուղ",
    empty: "Զամբյուղը դատարկ է",
    emptyHint: "Դեռ ոչինչ չեք ավելացրել։",
    viewCatalog: "Դիտել կատալոգը",
    count: (n) => `${n} ապրանք`,
    total: "Ընդամենը",
    checkout: "Ձևակերպել պատվերը",
    notice: "Առցանց վճարումն այս տարբերակում դեռ չի միանում։ Զամբյուղը պահված է։",
    remove: "Հեռացնել",
  },
  catalog: {
    title: "Կատալոգ",
    count: (n) => `${n} ապրանք`,
    category: "Կատեգորիա",
    subcategory: "Ենթակատեգորիա",
    brand: "Բրենդ",
    all: "Բոլորը",
    clear: "Մաքրել",
    empty: "Այս ֆիլտրով ապրանք չի գտնվել։",
    viewCatalog: "Դիտել կատալոգը",
    searchTitle: (q) => `Որոնում․ «${q}»`,
  },
  footer: {
    blurb: "Օրիգինալ ապրանքներ Ամերիկայից — կոշիկ, հագուստ, տեխնիկա և պրեմիում բրենդներ մեկ տեղում։",
    quick: "Արագ հղումներ",
    categories: "Կատեգորիաներ",
    contact: "Կապ",
    social: "Սոցցանցեր",
    facebook: "Ֆեյսբուք",
    instagram: "Ինստագրամ",
    tiktok: "ԹիկՏոկ",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% օրիգինալ Ամերիկայից",
  },
  about: {
    title: "Մեր մասին",
    pageTitle: "Մեր մասին",
    eyebrow: "SHOPOHIT.COM",
    heading: "Օրիգինալ բրենդներ Ամերիկայից, ուղիղ ձեզ",
    p1: "SHOPOHIT.COM-ը բազմաբրենդային առցանց խանութ է։ Միավորում ենք կոշիկ, հագուստ, տեխնիկա, պայուսակներ, ժամացույցներ և օծանելիք այն բրենդներից, որոնք փնտրում եք ամեն օր՝ Nike, Apple, Coach, Tissot, Dior և այլն։",
    p2: "Յուրաքանչյուր ապրանք օրիգինալ է և գալիս է Ամերիկայի պաշտոնական խանութներից։ Գինը դոլարով է, իսկ նկարագրությունը ճիշտ այն է, ինչ կգտնեք տուփում՝ գույն, չափս կամ հիշողություն։",
    p3: "Պատվերից հետո ծանրոցն անվճար հասցնում ենք ԱՄՆ-ում ձեր ընտրած փոխադրողին։ Հանձնումը երաշխավորված է․ քանի դեռ ծանրոցը չի հանձնվել գործընկերոջը, պատվերը բաց է մնում։",
    aside: "Ինչ եք ստանում",
  },
  contact: {
    title: "Կապ",
    intro: "Հարց ունե՞ք պատվերի, չափսի կամ փոխադրողի մասին։ Գրեք մեզ, և աշխատանքային օրը կպատասխանենք։",
    place: "Թբիլիսի, Վրաստան",
    name: "Անուն",
    email: "Էլ. փոստ",
    message: "Հաղորդագրություն",
    send: "Ուղարկել",
    sentTitle: "Հաղորդագրությունն ուղարկված է։",
    sentBody: "Շուտով կպատասխանենք ձեր նշած էլ. փոստին։",
  },
  blog: {
    title: "Բլոգ",
    intro: "Կարճ նոթեր պատվերի, սեզոնի և այն մասին, թե ինչպես ենք ստուգում օրիգինալը։",
  },
  salesPage: {
    title: "Ակցիաներ",
    intro: "Ընտրված ապրանքներ ավելի ցածր գնով։ Զեղչը գործում է, քանի դեռ կա պաշար։",
  },
  account: {
    title: "Հաշիվ",
    signInTitle: "Մուտք",
    lead: "Շարունակեք Google-ով, Facebook-ով կամ Apple-ով։ Հաշիվը ստեղծվում է առաջին մուտքի ժամանակ։",
    google: "Շարունակել Google-ով",
    facebook: "Շարունակել Facebook-ով",
    apple: "Շարունակել Apple-ով",
    signedIn: "Դուք մուտք եք գործել",
    email: "Էլ. փոստ",
    via: "Մուտք",
    signOut: "Ելք",
    signingIn: "Վերահղում...",
    notReady: "Այս մուտքը դեռ միացված չէ։",
    cancelled: "Մուտքը չեղարկվեց։",
    failed: "Մուտքը չհաջողվեց։ Կրկին փորձեք։",
    unavailable: "Մուտքն այս պահին հասանելի չէ։",
    setup: "Մշակման ժամանակ միացնելու համար բանալիները գրեք .env.local-ում։",
  },
  notFound: {
    title: "Էջը չի գտնվել",
    body: "Այս հասցեն գոյություն չունի, կամ ապրանքը հանված է։",
    home: "Վերադառնալ գլխավոր",
  },
}

const az: Messages = {
  language: "Dil",
  close: "Bağla",
  nav: {
    home: "Ana səhifə",
    categories: "Kateqoriyalar",
    brands: "Brendlər",
    sales: "Aksiyalar",
    about: "Haqqımızda",
    blog: "Bloq",
    contact: "Əlaqə",
    search: "Axtarış",
    cart: "Səbət",
    menu: "Menyu",
    account: "Hesab",
  },
  hero: {
    viewCatalog: "Kataloqa bax",
    previous: "Əvvəlki slayd",
    next: "Növbəti slayd",
    slide: (n) => `Slayd ${n}`,
  },
  trust: {
    original: "Amerikadan 100% orijinal",
    shipping: "ABŞ-da seçdiyiniz daşıyıcıya pulsuz çatdırılma",
    delivery: "Zəmanətli təhvil",
    price: "Qiymət dollardadır, gizli komissiyasız",
  },
  sections: {
    categories: "Kateqoriyalar",
    all: "Bütün məhsullar",
    sales: "Aksiyalar",
    similar: "Oxşar məhsullar",
    viewAll: "Hamısına bax",
  },
  pager: {
    label: "Səhifələr",
    previous: "Əvvəlki səhifə",
    next: "Növbəti səhifə",
    page: (n) => `Səhifə ${n}`,
  },
  badgeNew: "Yeni",
  product: {
    color: "Rəng",
    size: "Ölçü",
    memory: "Yaddaş",
    volume: "Həcm",
    version: "Versiya",
    qty: "Miqdar",
    decrease: "Azalt",
    increase: "Artır",
    add: "Səbətə əlavə et",
    image: (n) => `Şəkil ${n}`,
  },
  cart: {
    title: "Səbət",
    empty: "Səbət boşdur",
    emptyHint: "Hələ heç nə əlavə etməmisiniz.",
    viewCatalog: "Kataloqa bax",
    count: (n) => `${n} məhsul`,
    total: "Cəmi",
    checkout: "Sifarişi rəsmiləşdir",
    notice: "Onlayn ödəniş bu versiyada hələ açılmır. Səbət saxlanılıb.",
    remove: "Sil",
  },
  catalog: {
    title: "Kataloq",
    count: (n) => `${n} məhsul`,
    category: "Kateqoriya",
    subcategory: "Alt kateqoriya",
    brand: "Brend",
    all: "Hamısı",
    clear: "Təmizlə",
    empty: "Bu filtrə uyğun məhsul tapılmadı.",
    viewCatalog: "Kataloqa bax",
    searchTitle: (q) => `Axtarış: «${q}»`,
  },
  footer: {
    blurb: "Amerikadan orijinal mallar — ayaqqabı, geyim, texnika və premium brendlər bir yerdə.",
    quick: "Sürətli keçidlər",
    categories: "Kateqoriyalar",
    contact: "Əlaqə",
    social: "Sosial şəbəkələr",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rights: "© 2026 SHOPOHIT.COM",
    original: "Amerikadan 100% orijinal",
  },
  about: {
    title: "Haqqımızda",
    pageTitle: "Haqqımızda",
    eyebrow: "SHOPOHIT.COM",
    heading: "Amerikadan orijinal brendlər, birbaşa sizə",
    p1: "SHOPOHIT.COM çoxbrendli onlayn mağazadır. Hər gün axtardığınız brendlərdən ayaqqabı, geyim, texnika, çanta, saat və ətiri bir araya gətiririk: Nike, Apple, Coach, Tissot, Dior və digərləri.",
    p2: "Hər əşya orijinaldır və Amerikanın rəsmi mağazalarından gəlir. Qiymət dollardadır, təsvir isə qutuda tapacağınızı deyir — rəng, ölçü və ya yaddaş.",
    p3: "Sifarişdən sonra bağlamanı ABŞ-da seçdiyiniz daşıyıcıya pulsuz çatdırırıq. Təhvil zəmanətlidir: bağlama tərəfdaşa verilənə qədər sifariş açıq qalır.",
    aside: "Nə əldə edirsiniz",
  },
  contact: {
    title: "Əlaqə",
    intro: "Sifariş, ölçü və ya daşıyıcı barədə sualınız var? Yazın, iş günü cavab verəcəyik.",
    place: "Tbilisi, Gürcüstan",
    name: "Ad",
    email: "E-poçt",
    message: "Mesaj",
    send: "Göndər",
    sentTitle: "Mesaj göndərildi.",
    sentBody: "Göstərdiyiniz e-poçta tezliklə cavab verəcəyik.",
  },
  blog: {
    title: "Bloq",
    intro: "Sifariş, mövsüm və orijinalı necə yoxladığımız barədə qısa qeydlər.",
  },
  salesPage: {
    title: "Aksiyalar",
    intro: "Seçilmiş məhsullar daha aşağı qiymətə. Endirim ehtiyat bitənə qədər qüvvədədir.",
  },
  account: {
    title: "Hesab",
    signInTitle: "Giriş",
    lead: "Google, Facebook və ya Apple ilə davam edin. Hesab ilk girişdə yaranır.",
    google: "Google ilə davam et",
    facebook: "Facebook ilə davam et",
    apple: "Apple ilə davam et",
    signedIn: "Giriş etdiniz",
    email: "E-poçt",
    via: "Giriş",
    signOut: "Çıxış",
    signingIn: "Yönləndirilir...",
    notReady: "Bu giriş hələ aktiv deyil.",
    cancelled: "Giriş ləğv edildi.",
    failed: "Giriş alınmadı. Yenidən cəhd edin.",
    unavailable: "Giriş hazırda mümkün deyil.",
    setup: "Development-də açmaq üçün açarları .env.local-a yazın.",
  },
  notFound: {
    title: "Səhifə tapılmadı",
    body: "Bu ünvan yoxdur və ya məhsul çıxarılıb.",
    home: "Ana səhifəyə qayıt",
  },
}

const messages: Record<Locale, Messages> = { ka, en, uk, uz, hy, az }

export function getMessages(locale: Locale) {
  return messages[locale]
}

export function localizeCategory(category: Category, locale: Locale): Category {
  if (locale === "ka") return category
  const copy = categoryCopy[category.slug]
  if (!copy) return category
  return {
    ...category,
    name: copy.name[locale],
    brandMenuLabel: copy.brandMenuLabel?.[locale],
    subcategories: category.subcategories.map((sub) => ({
      ...sub,
      name: copy.subs[sub.slug]?.[locale] ?? sub.name,
    })),
  }
}

export function localizeCategories(locale: Locale) {
  return categories.map((category) => localizeCategory(category, locale))
}

function storedDescription(product: Product, locale: Locale) {
  const copy = product.descriptions
  if (!copy) return null
  return copy[locale] || copy.ka || copy.en || product.description
}

export function localizeProduct(product: Product, locale: Locale): Product {
  const own = storedDescription(product, locale)
  if (locale === "ka") return own ? { ...product, description: own } : product
  const copy = productCopy[product.id]
  return {
    ...product,
    name: copy?.name?.[locale] ?? product.name,
    description: own ?? copy?.description[locale] ?? product.description,
    variants: product.variants.map((variant) => ({
      ...variant,
      color: colorCopy[variant.id]?.[locale] ?? variant.color,
      options: variant.options.map((option) => ({
        ...option,
        label: optionCopy[option.label]?.[locale] ?? option.label,
      })),
    })),
  }
}

export function localizePosts(locale: Locale): BlogPost[] {
  if (locale === "ka") return posts
  return posts.map((post) => {
    const copy = postCopy[post.slug]
    if (!copy) return post
    return {
      ...post,
      title: copy.title[locale],
      excerpt: copy.excerpt[locale],
      date: copy.date[locale],
      paragraphs: copy.paragraphs[locale],
    }
  })
}

export function localizeHero(locale: Locale) {
  if (locale === "ka") return heroSlides
  return heroSlides.map((slide) => {
    const copy = heroCopy[slide.id]
    if (!copy) return slide
    return {
      ...slide,
      kicker: copy.kicker[locale],
      title: copy.title[locale],
      subtitle: copy.subtitle[locale],
    }
  })
}

export function optionGroupName(product: Product, t: Messages) {
  if (
    product.categorySlug === "tech" &&
    (product.subcategorySlug === "phones" || product.subcategorySlug === "laptops")
  ) {
    return t.product.memory
  }
  if (product.categorySlug === "beauty") return t.product.volume
  if (product.subcategorySlug === "consoles") return t.product.version
  return t.product.size
}
