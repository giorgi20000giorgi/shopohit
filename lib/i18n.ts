import { categories, heroSlides, posts, products } from "@/lib/data"
import type { BlogPost, Category, Product } from "@/lib/types"
import {
  categoryCopy,
  colorCopy,
  heroCopy,
  optionCopy,
  postCopy,
  productCopy,
} from "@/lib/i18n-content"

export const locales = ["en", "ka", "uk"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "ka"
export const localeCookie = "shopohit-locale"

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "ka" || value === "uk"
}

export const localeOptions = [
  { id: "en" as const, label: "English" },
  { id: "ka" as const, label: "ქართული" },
  { id: "uk" as const, label: "Українська" },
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
  notFound: {
    title: "Сторінку не знайдено",
    body: "Цієї адреси не існує або товар знято.",
    home: "На головну",
  },
}

export type Messages = typeof ka

const messages: Record<Locale, Messages> = { ka, en, uk }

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

export function localizeProducts(locale: Locale) {
  return products.map((product) => localizeProduct(product, locale))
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
