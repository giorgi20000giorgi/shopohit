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
    details: "პროდუქტის დეტალები",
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
  checkout: {
    title: "შეკვეთა",
    contact: "საკონტაქტო",
    firstName: "სახელი",
    lastName: "გვარი",
    email: "ელფოსტა",
    phone: "ტელეფონი",
    optional: "არასავალდებულო",
    carrier: "გადამზიდი",
    carrierHint: "აირჩიე კომპანია. საწყობის მისამართი შეკვეთაზე თავისით ეწერება.",
    room: "ოთახის ნომერი",
    roomPlaceholder: "GM12345",
    summary: "შეჯამება",
    confirm: "შეკვეთის დადასტურება",
    confirming: "ინახება...",
    empty: "კალათა ცარიელია.",
    viewCatalog: "კატალოგის ნახვა",
    signIn: "შეკვეთისთვის შედი ანგარიშში.",
    signInAction: "შესვლა",
    noCarrier: "ამ ქვეყანაზე გადამზიდი ჯერ არ არის.",
    total: "სულ",
    successTitle: "შეკვეთა მიღებულია",
    successBody: "ნომერი შეინახე. ამანათი არჩეულ საწყობამდე მიდის.",
    orderNumber: "შეკვეთის ნომერი",
    home: "მთავარზე დაბრუნება",
    contactRequired: "ჩაწერე სახელი, გვარი და ელფოსტა.",
    phoneInvalid: "ტელეფონის ნომერი არასწორია.",
    roomRequired: "ჩაწერე ოთახის ნომერი.",
    chooseCarrier: "აირჩიე გადამზიდი.",
    failed: "შეკვეთა ვერ შეინახა. სცადე თავიდან.",
    payWithCard: "ან გადაიხადეთ ბარათით",
    pay: "გადახდა",
    paying: "მუშავდება...",
    cardNumber: "ბარათის ნომერი",
    expiry: "ვადა",
    cvc: "CVC",
    paymentFailed: "გადახდა ვერ შესრულდა. სცადე თავიდან.",
    continueToPay: "გაგრძელება გადახდაზე",
    change: "შეცვლა",
    carrierInfo: "დამატებითი ინფორმაცია",
    register: "არ გაქვს ოთახის ნომერი? დარეგისტრირდი აქ",
    termsRequired: "გადახდამდე დაადასტურე, რომ შეკვეთა არჩეულ გადამზიდთან მივა.",
    signature: "ხელმოწერა",
    signBelow: "Sign below / მოაწერეთ ხელი ქვემოთ:",
    clearSignature: "Clear",
    signatureRequired: "გადახდამდე მოაწერე ხელი ველში.",
    payLockedHint: "გადახდის გასააქტიურებლად მონიშნეთ თანხმობა და მოაწერეთ ხელი",
    checkingStock: "ვამოწმებთ მარაგსა და ფასს ფილიალში (15–40 წამი)...",
    stockGone: "პიკაპი ამ ფილიალში აღარ არის. პროდუქტი კალათიდან ამოვიღეთ.",
    verifyFailed: "მარაგის შემოწმება ვერ დასრულდა. სცადე ხელახლა.",
    termsLocal: (carrier: string, room: string) =>
      `ვადასტურებ, რომ შეკვეთა მივა არჩეულ გადამზიდთან (${carrier}, ოთახი #${room}). ვაღიარებ, რომ გამყიდველის პასუხისმგებლობა სრულდება ამ აშშ საწყობის მისამართზე დადასტურებული ჩაბარების შემდეგ.`,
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
    info: "ინფორმაცია",
    terms: "წესები და პირობები",
    shipping: "მიწოდება და დაბრუნება",
    privacy: "კონფიდენციალურობა",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% ორიგინალი ამერიკიდან",
  },
  about: {
    title: "ჩვენ შესახებ",
    pageTitle: "ჩვენ შესახებ",
    eyebrow: "SHOPOHIT.COM",
    heading: "ორიგინალი ბრენდები ამერიკიდან — 100%-იანი გარანტიით თქვენს გადამზიდამდე",
    p1: "SHOPOHIT.COM მულტიბრენდული ონლაინ მაღაზიაა ამერიკაში, რომელიც შექმნილია იმისთვის, რომ ამერიკული ბრენდების ორიგინალი პროდუქციის შეძენა იყოს მაქსიმალურად მარტივი, სწრაფი და სრულიად უსაფრთხო. ჩვენთან ერთ სივრცეშია თავმოყრილი ფეხსაცმელი, ტანსაცმელი, ტექნიკა, ჩანთები, საათები და პარფიუმერია ისეთი წამყვანი ბრენდებისგან, როგორებიცაა Nike, Apple, Coach, Michael Kors, Tissot, Dior და სხვები.",
    p2: "ჩვენთან წარმოდგენილი თითოეული ნივთი 100%-ით ორიგინალია და სრულად შეესაბამება საიტზე მითითებულ მახასიათებლებს. ონლაინ შოპინგისას მომხმარებლის მთავარი შიში წუნიანი ან არასწორი ნივთის მიღებაა — სწორედ ამიტომ, შეკვეთის მიღებისთანავე ჩვენ ადგილზე ფიზიკურად ვამოწმებთ ნივთის ვიზუალურ მდგომარეობას, ზომას, ფერსა და სრულ კომპლექტაციას, სანამ ის საერთაშორისო რეისზე გაიგზავნება.",
    p3: "შემოწმების დასრულების შემდეგ, ამანათი საიმედოდ იფუთება, პირადად მიგვაქვს და ვაბარებთ თქვენს მიერ შეკვეთისას მითითებულ გადამზიდ კომპანიაში აშშ-ში. ჩაბარება 100%-ით გარანტირებულია: სანამ ამანათი გადამზიდის საწყობში არ ჩაბარდება და ოფიციალურად არ აისახება, შეკვეთა ჩვენი სრული პასუხისმგებლობის ქვეშ რჩება. ჩვენ ვზრუნავთ ყველა დეტალზე ამერიკაში, რათა თქვენ მიიღოთ ზუსტად ის, რაც შეუკვეთეთ — ზედმეტი ნერვიულობისა და რისკების გარეშე.",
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
    lead: "გააგრძელე Google-ით, Facebook-ით, Apple-ით ან ელფოსტით.",
    google: "გაგრძელება Google-ით",
    facebook: "გაგრძელება Facebook-ით",
    apple: "გაგრძელება Apple-ით",
    or: "ან",
    registerTitle: "რეგისტრაცია",
    name: "სახელი",
    password: "პაროლი",
    forgot: "დაგავიწყდათ პაროლი?",
    resetTitle: "პაროლის აღდგენა",
    resetLead: "ჩაწერე ელფოსტა. თუ ანგარიში არსებობს, ბმულს გამოგიგზავნით.",
    resetSent: "თუ ეს ელფოსტა ანგარიშზეა, ბმული გამოგზავნილია. ბმული 1 საათი მოქმედებს.",
    resetNew: "ახალი პაროლი",
    resetSave: "პაროლის შენახვა",
    resetDone: "პაროლი შეიცვალა. შეგიძლია შეხვიდე.",
    resetExpired: "ბმული ვადაგასულია ან არასწორია.",
    resetLimited: "ძალიან ბევრი მცდელობაა. 15 წუთში სცადე.",
    resetBack: "შესვლაზე დაბრუნება",
    create: "ანგარიშის შექმნა",
    switchToSignIn: "უკვე გაქვს ანგარიში? შესვლა",
    switchToRegister: "ანგარიში არ გაქვს? რეგისტრაცია",
    emailTaken: "ეს ელფოსტა უკვე გამოყენებულია.",
    badLogin: "ელფოსტა ან პაროლი არასწორია.",
    blocked: "ეს ანგარიში დაბლოკილია.",
    weak: "პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს.",
    signedIn: "შესული ხარ",
    email: "ელფოსტა",
    via: "შესვლა",
    profileOrders: "ჩემი პროფილი / შეკვეთები",
    orders: "შეკვეთები",
    noOrders: "შეკვეთა ჯერ არ არის.",
    room: "ოთახი",
    statusPaid: "გადახდილია",
    statusProcessing: "მუშავდება",
    statusTransit: "გზაშია",
    statusDelivered: "მიტანილია",
    deliveryPhoto: "ჩაბარების ფოტო",
    signOut: "გასვლა",
    signingIn: "გადამისამართება...",
    notReady: "ეს შესვლა ჯერ არ არის ჩართული.",
    cancelled: "შესვლა გაუქმდა.",
    failed: "შესვლა ვერ მოხერხდა. სცადე თავიდან.",
    unavailable: "შესვლა ამ მომენტში ხელმისაწვდომი არ არის.",
    setup: "ჩასართავად .env.local-ში ჩაწერე პროვაიდერის გასაღებები.",
  },
  termsPage: {
    sections: [
      {
        title: "1. ზოგადი დებულებები",
        paragraphs: [
          "ვებგვერდზე SHOPOHIT.COM შეკვეთის განთავსებით მომხმარებელი ეთანხმება წინამდებარე წესებსა და პირობებს. SHOPOHIT.COM უზრუნველყოფს საიტზე წარმოდგენილი ორიგინალი პროდუქციის შეძენას აშშ-ში, საიმედოდ შეფუთვას და მომხმარებლის მიერ არჩეულ გადამზიდ კომპანიაში ჩაბარებას.",
        ],
      },
      {
        title: "2. შეკვეთის გაფორმება და გადახდა",
        paragraphs: [
          "საიტზე მითითებული ფასები საბოლოოა ნივთის შესაძენად და მოიცავს მომსახურების ღირებულებას გადამზიდამდე მიტანის ჩათვლით. შეკვეთის დადასტურებისა და ანგარიშსწორების შემდეგ იწყება ნივთის მომზადება გადამზიდთან ჩასაბარებლად.",
        ],
      },
      {
        title: "3. 100%-იანი ჩაბარების გარანტია და პასუხისმგებლობის გამიჯვნა",
        paragraphs: [
          "ჩვენ ვიძლევით 100%-იან გარანტიას, რომ შეკვეთილი ნივთი სრულიად უვნებელი და ხარისხიანი ჩაბარდება მომხმარებლის მიერ არჩეულ გადამზიდ კომპანიას აშშ-ში. ჩაბარების პროცესში, უმეტეს შემთხვევაში, ხდება პირადი კომუნიკაცია გადამზიდის წარმომადგენელთან და ნივთის ჩაბარება დასტურდება შესაბამისი ფოტოფიქსაციითა და ხელმოწერით, რაც ადასტურებს, რომ გადამზიდმა ამანათი ჩაიბარა გამართულ და უვნებელ მდგომარეობაში.",
          "ჩვენი პასუხისმგებლობა სრულად სრულდება ამანათის გადამზიდის საწყობში ჩაბარების მომენტში. სანამ ამანათი ამერიკულ საწყობს დატოვებს და საერთაშორისო რეისზე გამოიგზავნება, მომხმარებელი ვალდებულია თავად დაუკავშირდეს საკუთარ გადამზიდ კომპანიას და გადაამოწმოს ნივთის მდგომარეობა. თუ მომხმარებელი წინასწარ არ გადაამოწმებს ამანათს გადამზიდთან და ნივთი დანიშნულების ადგილზე დაზიანებული ჩავა, ამაზე სრული პასუხისმგებლობა ეკისრება თავად გადამზიდ კომპანიას და არა SHOPOHIT.COM-ს.",
        ],
      },
      {
        title: "4. მომხმარებლის პასუხისმგებლობა (მიმღების მონაცემები და Room ID)",
        paragraphs: [
          "საწყობის მისამართები სისტემაში ავტომატურად არის მითითებული, თუმცა შეკვეთის გაფორმებისას მომხმარებელი ვალდებულია სწორად აირჩიოს სასურველი გადამზიდი კომპანია და უშეცდომოდ ჩაწეროს საკუთარი პირადი ოთახის ნომერი (Room ID). ამასთან, შეკვეთაში მითითებული მიმღების სახელი და გვარი ზუსტად უნდა ემთხვეოდეს იმ სახელსა და გვარს, რომლითაც მომხმარებელი რეგისტრირებულია თავის გადამზიდ კომპანიაში, რათა ამანათი უპრობლემოდ აისახოს მის პირად ოთახში. არასწორად მითითებული ოთახის ნომრით ან შეუსაბამო სახელითა და გვარით გამოწვეულ შეფერხებაზე SHOPOHIT.COM პასუხისმგებლობას არ იღებს.",
        ],
      },
      {
        title: "5. საერთაშორისო ტრანსპორტირება და განბაჟება",
        paragraphs: [
          "ამერიკული საწყობიდან დანიშნულების ქვეყნამდე ამანათის ტრანსპორტირების ღირებულებას, ასევე მიმღები ქვეყნის კანონმდებლობით გათვალისწინებულ საბაჟო მოსაკრებლებს (თუ ამანათი ექვემდებარება განბაჟებას), მომხმარებელი იხდის დამოუკიდებლად, საკუთარ გადამზიდ კომპანიასთან.",
        ],
      },
      {
        title: "6. შეკვეთის გაუქმება და დაბრუნება",
        paragraphs: [
          "გადამზიდ კომპანიაში ჩაბარებამდე, თუ ნივთს აღმოაჩნდა ქარხნული წუნი ან შეუსაბამობა, შეკვეთა უქმდება და თანხა სრულად უბრუნდება მომხმარებელს, ან სურვილის შემთხვევაში ნივთი იცვლება ახლით. მას შემდეგ, რაც ამანათი ჩაბარდება გადამზიდ კომპანიას, შეკვეთის გაუქმება ან უკან დაბრუნება აღარ ხდება.",
        ],
      },
    ],
  },
  shippingPage: {
    sections: [
      {
        title: "1. მიწოდება გადამზიდ კომპანიამდე (აშშ)",
        paragraphs: [
          "შეკვეთის დადასტურებისა და ანგარიშსწორების შემდეგ, ნივთი მზადდება, უსაფრთხოდ იფუთება და მიგვაქვს თქვენს მიერ შეკვეთისას არჩეული გადამზიდი კომპანიის ამერიკულ საწყობში. გადამზიდამდე მიტანა სრულად შედის ნივთის ღირებულებაში და არ საჭიროებს დამატებით გადახდას.",
        ],
      },
      {
        title: "2. ჩაბარების დადასტურება",
        paragraphs: [
          "ამანათის გადამზიდის საწყობში ჩაბარება 100%-ით გარანტირებულია. უმეტეს შემთხვევაში, ჩაბარება ხდება გადამზიდის წარმომადგენელთან პირადი კომუნიკაციით, ფოტოფიქსაციითა და ხელმოწერით, რაც ადასტურებს, რომ ამანათი საწყობში ჩაბარდა სრულიად უვნებელ და გამართულ მდგომარეობაში.",
        ],
      },
      {
        title: "3. საერთაშორისო რეისი და ვადები",
        paragraphs: [
          "მას შემდეგ, რაც ამანათი აისახება გადამზიდი კომპანიის სისტემაში (თქვენს პირად ოთახში), საერთაშორისო ტრანსპორტირების ვადებს, რეისების განრიგსა და ტრანსპორტირების საფასურს განსაზღვრავს თავად თქვენს მიერ არჩეული გადამზიდი კომპანია.",
        ],
      },
      {
        title: "4. შეკვეთის გაუქმება და დაბრუნება გადამზიდთან ჩაბარებამდე",
        paragraphs: [
          "სანამ ნივთი აშშ-შია და ჯერ არ ჩაბარებულა გადამზიდ კომპანიას, ჩვენ ვამოწმებთ მის ვიზუალურ მდგომარეობას, ზომასა და კომპლექტაციას. თუ ამ ეტაპზე ნივთს აღმოაჩნდა ქარხნული წუნი ან შეუსაბამობა, შეკვეთა უქმდება და თანხა სრულად გიბრუნდებათ, ან სურვილის შემთხვევაში ნივთი იცვლება ახლით.",
        ],
      },
      {
        title: "5. დაბრუნების პირობები გადამზიდთან ჩაბარების შემდეგ",
        paragraphs: [
          "მას შემდეგ, რაც ამანათი უვნებელი ჩაბარდება გადამზიდ კომპანიას ამერიკაში, შეკვეთის გაუქმება, გადაცვლა ან უკან დაბრუნება აღარ ხდება. საერთაშორისო რეისზე გამოგზავნამდე ნივთის მდგომარეობის გადამოწმება გადამზიდ კომპანიასთან წარმოადგენს მომხმარებლის პასუხისმგებლობას.",
        ],
      },
    ],
  },
  privacyPage: {
    sections: [
      {
        title: "1. ზოგადი დებულებები",
        paragraphs: [
          "SHOPOHIT.COM პატივს სცემს თითოეული მომხმარებლის პირად სივრცეს და უზრუნველყოფს პერსონალური მონაცემების მაქსიმალურ დაცვას. ვებგვერდით სარგებლობისა და შეკვეთის გაფორმებისას მოწოდებული ინფორმაცია გამოიყენება მხოლოდ შეკვეთის შესასრულებლად და გადამზიდ კომპანიაში ჩასაბარებლად.",
        ],
      },
      {
        title: "2. რა მონაცემებს ვაგროვებთ",
        paragraphs: [
          "შეკვეთის დასამუშავებლად ჩვენ ვითხოვთ მხოლოდ აუცილებელ საკონტაქტო და საკურიერო ინფორმაციას: მიმღების სახელსა და გვარს, ელექტრონულ ფოსტას, ტელეფონის ნომერს, არჩეულ გადამზიდ კომპანიასა და თქვენს პირადი ოთახის ნომერს (Room ID).",
        ],
      },
      {
        title: "3. მონაცემების გამოყენების მიზანი",
        paragraphs: [
          "თქვენი მონაცემები გამოიყენება მხოლოდ იმისთვის, რომ შეძენილი ნივთი სწორად გაფორმდეს თქვენს სახელზე, უვნებელი ჩაბარდეს არჩეულ გადამზიდ კომპანიას აშშ-ში და დროულად აისახოს თქვენს პირად ოთახში, ასევე შეკვეთის სტატუსის შესახებ შეტყობინებების გამოსაგზავნად.",
        ],
      },
      {
        title: "4. საგადახდო უსაფრთხოება (Stripe და 3D Secure)",
        paragraphs: [
          "SHOPOHIT.COM არ ინახავს და არ აქვს წვდომა თქვენი საბანკო ბარათის რეკვიზიტებთან. ყველა გადახდა ხორციელდება საერთაშორისო საგადახდო სისტემა Stripe-ის მეშვეობით, უსაფრთხოების უმაღლესი სტანდარტების (PCI-DSS) სრული დაცვით. ამასთან, თითოეული გადახდა დაცულია 3D Secure ტექნოლოგიით — რაც ნიშნავს, რომ თანხის ჩამოჭრამდე ტრანზაქცია დამატებით მოწმდება და დასტურდება თქვენი ბანკის მიერ გამოგზავნილი ერთჯერადი SMS კოდით ან მობილბანკის მეშვეობით.",
        ],
      },
      {
        title: "5. ინფორმაციის გაზიარება მესამე პირებთან",
        paragraphs: [
          "ჩვენ არ ვყიდით და არ გადავცემთ თქვენს პირად მონაცემებს მესამე პირებს მარკეტინგული მიზნებისთვის. მიმღების სახელი, გვარი და ოთახის ნომერი (Room ID) გადაეცემა მხოლოდ თქვენს მიერ არჩეულ გადამზიდ კომპანიას — უშუალოდ ამანათის ჩაბარების მიზნით.",
        ],
      },
    ],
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
    details: "Product Details",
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
  checkout: {
    title: "Checkout",
    contact: "Contact",
    firstName: "First name",
    lastName: "Last name",
    email: "Email",
    phone: "Phone",
    optional: "Optional",
    carrier: "Forwarder",
    carrierHint: "Choose a company. The warehouse address is saved with the order.",
    room: "Room number",
    roomPlaceholder: "GM12345",
    summary: "Summary",
    confirm: "Place order",
    confirming: "Saving...",
    empty: "Your cart is empty.",
    viewCatalog: "Shop the catalog",
    signIn: "Sign in to place an order.",
    signInAction: "Sign in",
    noCarrier: "No forwarder is set for this country yet.",
    total: "Total",
    successTitle: "Order received",
    successBody: "Keep the number. The parcel goes to the warehouse you chose.",
    orderNumber: "Order number",
    home: "Back home",
    contactRequired: "Enter your first name, last name, and email.",
    phoneInvalid: "That phone number does not look right.",
    roomRequired: "Enter the room number.",
    chooseCarrier: "Choose a forwarder.",
    failed: "The order could not be saved. Try again.",
    payWithCard: "or pay with card",
    pay: "Pay",
    paying: "Processing...",
    cardNumber: "Card number",
    expiry: "Expiry",
    cvc: "CVC",
    paymentFailed: "Payment did not go through. Try again.",
    continueToPay: "Continue to payment",
    change: "Change",
    carrierInfo: "More about this forwarder",
    register: "No room number yet? Register here",
    termsRequired: "Confirm the freight-forwarder delivery terms before paying.",
    signature: "Signature",
    signBelow: "Sign below / მოაწერეთ ხელი ქვემოთ:",
    clearSignature: "Clear",
    signatureRequired: "Sign in the box before paying.",
    payLockedHint: "Check the consent box and sign to enable payment",
    checkingStock: "Checking store stock and price (15–40 seconds)...",
    stockGone: "Pickup is no longer available at this store. The product was removed from your cart.",
    verifyFailed: "The stock check did not finish. Try again.",
    termsLocal: (carrier: string, room: string) =>
      `I confirm that my order will be delivered to my selected freight forwarder (${carrier}, Room #${room}). I acknowledge that the seller's responsibility ends upon confirmed delivery to this US warehouse address.`,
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
    info: "Information",
    terms: "Terms and conditions",
    shipping: "Shipping and returns",
    privacy: "Privacy",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% original from the US",
  },
  about: {
    title: "About us",
    pageTitle: "About us",
    eyebrow: "SHOPOHIT.COM",
    heading: "Original brands from the US — with a 100% delivery guarantee to your freight forwarder",
    p1: "SHOPOHIT.COM is a multi-brand online store in the United States, created to make buying original American brand products as simple, fast, and completely safe as possible. In one space, we bring together footwear, clothing, electronics, bags, watches, and perfumes from leading brands such as Nike, Apple, Coach, Michael Kors, Tissot, Dior, and more.",
    p2: "Every single item offered on our platform is 100% authentic and fully matches the specifications listed on the website. A shopper's biggest concern when buying online is receiving a defective or incorrect item — which is why, upon receiving your order, we physically inspect the item's visual condition, size, color, and full packaging on-site before it is sent on an international flight.",
    p3: "Once the inspection is complete, the parcel is securely packed, personally delivered, and handed over to the freight forwarding company you specified in the US during checkout. Handover is 100% guaranteed: until the parcel is delivered to the forwarder's warehouse and officially registered, the order remains under our full responsibility. We take care of every detail in the US so you receive exactly what you ordered — without unnecessary worry or risk.",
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
    lead: "Continue with Google, Facebook, Apple, or email.",
    google: "Continue with Google",
    facebook: "Continue with Facebook",
    apple: "Continue with Apple",
    or: "or",
    registerTitle: "Create account",
    name: "Name",
    password: "Password",
    forgot: "Forgot password?",
    resetTitle: "Reset password",
    resetLead: "Enter your email. If an account exists, we will send a link.",
    resetSent: "If this email is on an account, the link has been sent. The link works for 1 hour.",
    resetNew: "New password",
    resetSave: "Save password",
    resetDone: "Password updated. You can sign in.",
    resetExpired: "This link has expired or is not valid.",
    resetLimited: "Too many attempts. Try again in 15 minutes.",
    resetBack: "Back to sign in",
    create: "Create account",
    switchToSignIn: "Already have an account? Sign in",
    switchToRegister: "New here? Create an account",
    emailTaken: "This email is already in use.",
    badLogin: "Email or password is incorrect.",
    blocked: "This account is blocked.",
    weak: "Use at least 8 characters.",
    signedIn: "You are signed in",
    email: "Email",
    via: "Signed in with",
    profileOrders: "My profile / orders",
    orders: "Orders",
    noOrders: "No orders yet.",
    room: "Room",
    statusPaid: "Paid",
    statusProcessing: "Processing",
    statusTransit: "On the way",
    statusDelivered: "Delivered",
    deliveryPhoto: "Delivery photo",
    signOut: "Sign out",
    signingIn: "Redirecting...",
    notReady: "This sign-in is not turned on yet.",
    cancelled: "Sign-in was cancelled.",
    failed: "Sign-in did not finish. Try again.",
    unavailable: "Sign-in is not available right now.",
    setup: "Add the provider keys to .env.local to turn this on in development.",
  },
  termsPage: {
    sections: [
      {
        title: "1. General Provisions",
        paragraphs: [
          "By placing an order on SHOPOHIT.COM, the user agrees to these Terms and Conditions. SHOPOHIT.COM ensures the purchase of authentic products listed on the website in the US, their secure packaging, and handover to the freight forwarding company selected by the user.",
        ],
      },
      {
        title: "2. Order Placement and Payment",
        paragraphs: [
          "The prices listed on the website are final for purchasing the item and include the service fee for delivery up to the freight forwarder. Once the order is confirmed and payment is completed, preparation of the item for handover to the forwarder begins.",
        ],
      },
      {
        title: "3. 100% Handover Guarantee and Limitation of Liability",
        paragraphs: [
          "We provide a 100% guarantee that the ordered item will be handed over completely intact and in quality condition to the freight forwarding company selected by the user in the US. In most cases, the handover process involves direct communication with the forwarder's representative, and delivery is confirmed with photo documentation and a signature, verifying that the forwarder accepted the parcel in sound and undamaged condition.",
          "Our responsibility ends completely at the moment the parcel is handed over to the forwarder's warehouse. Before the parcel leaves the US warehouse and is dispatched on an international flight, the user is responsible for contacting their freight forwarding company directly to verify the condition of the item. If the user fails to inspect or inquire about the parcel with the forwarder in advance and the item arrives damaged at its destination, full responsibility lies solely with the freight forwarding company and not with SHOPOHIT.COM.",
        ],
      },
      {
        title: "4. User Responsibility (Recipient Details and Room ID)",
        paragraphs: [
          "Warehouse addresses are automatically provided in the system; however, when placing an order, the user is obligated to select the correct freight forwarding company and accurately enter their personal Room ID. Additionally, the recipient's first and last name entered in the order must exactly match the name under which the user is registered with their freight forwarding company so that the parcel is properly credited to their account. SHOPOHIT.COM bears no responsibility for delays caused by an incorrect Room ID or mismatched recipient name.",
        ],
      },
      {
        title: "5. International Shipping and Customs Clearance",
        paragraphs: [
          "The cost of shipping the parcel from the US warehouse to the destination country, as well as any customs duties required by the laws of the receiving country (if the parcel is subject to customs clearance), shall be paid independently by the user directly to their freight forwarding company.",
        ],
      },
      {
        title: "6. Order Cancellation and Returns",
        paragraphs: [
          "Prior to handover to the freight forwarding company, if an item is found to have a manufacturing defect or discrepancy, the order will be canceled and fully refunded to the user, or replaced with a new item upon request. Once the parcel has been handed over to the freight forwarding company, order cancellation or return is no longer possible.",
        ],
      },
    ],
  },
  shippingPage: {
    sections: [
      {
        title: "1. Delivery to the Freight Forwarding Company (USA)",
        paragraphs: [
          "Once your order is confirmed and payment is completed, the item is prepared, securely packed, and delivered to the US warehouse of the freight forwarding company you selected during checkout. Delivery up to the freight forwarder is fully included in the item price and requires no additional payment.",
        ],
      },
      {
        title: "2. Confirmation of Handover",
        paragraphs: [
          "Handover of the parcel to the forwarder's warehouse is 100% guaranteed. In most cases, delivery involves direct communication with the forwarder's representative, photo documentation, and a signature, confirming that the parcel was accepted into the warehouse in completely intact and proper condition.",
        ],
      },
      {
        title: "3. International Transit and Timelines",
        paragraphs: [
          "Once the parcel is registered in the freight forwarding company's system (in your personal Room ID), international shipping timelines, flight schedules, and transit fees are determined solely by the freight forwarding company you selected.",
        ],
      },
      {
        title: "4. Order Cancellation and Returns Prior to Handover",
        paragraphs: [
          "While the item is still in the US and has not yet been handed over to the freight forwarding company, we inspect its visual condition, size, and packaging. If a manufacturing defect or discrepancy is found at this stage, the order is canceled and fully refunded, or replaced with a new item upon request.",
        ],
      },
      {
        title: "5. Return Policy After Handover to the Forwarder",
        paragraphs: [
          "Once the parcel has been handed over intact to the freight forwarding company in the US, order cancellation, exchange, or return is no longer possible. Verifying the condition of the item with the freight forwarding company prior to international dispatch is the responsibility of the user.",
        ],
      },
    ],
  },
  privacyPage: {
    sections: [
      {
        title: "1. General Provisions",
        paragraphs: [
          "SHOPOHIT.COM respects the privacy of every user and ensures maximum protection of personal data. Information provided while using the website and placing an order is used solely to fulfill the order and hand it over to the freight forwarding company.",
        ],
      },
      {
        title: "2. Data We Collect",
        paragraphs: [
          "To process an order, we collect only the necessary contact and delivery details: recipient's first and last name, email address, phone number, selected freight forwarding company, and your personal Room ID.",
        ],
      },
      {
        title: "3. Purpose of Data Usage",
        paragraphs: [
          "Your information is used exclusively to properly register the purchased item under your name, deliver it intact to your selected freight forwarding company in the US so it is promptly credited to your personal account, and send notifications regarding your order status.",
        ],
      },
      {
        title: "4. Payment Security (Stripe & 3D Secure)",
        paragraphs: [
          "SHOPOHIT.COM does not store and has no access to your bank card details. All payments are processed securely through the global payment platform Stripe in full compliance with the highest security standards (PCI-DSS). Additionally, every payment is protected by 3D Secure technology — meaning that before funds are charged, the transaction is verified and confirmed via a one-time SMS code or mobile banking approval sent by your bank.",
        ],
      },
      {
        title: "5. Sharing Information with Third Parties",
        paragraphs: [
          "We do not sell or share your personal data with third parties for marketing purposes. Your first name, last name, and Room ID are shared solely with the freight forwarding company you selected, strictly for the purpose of handing over your parcel.",
        ],
      },
    ],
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
    details: "Деталі товару",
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
  checkout: {
    title: "Замовлення",
    contact: "Контакт",
    firstName: "Ім'я",
    lastName: "Прізвище",
    email: "Ел. пошта",
    phone: "Телефон",
    optional: "Необов'язково",
    carrier: "Перевізник",
    carrierHint: "Оберіть компанію. Адресу складу ми запишемо в замовлення самі.",
    room: "Номер кімнати",
    roomPlaceholder: "GM12345",
    summary: "Підсумок",
    confirm: "Підтвердити замовлення",
    confirming: "Зберігаємо...",
    empty: "Кошик порожній.",
    viewCatalog: "До каталогу",
    signIn: "Щоб замовити, увійдіть в акаунт.",
    signInAction: "Увійти",
    noCarrier: "Для цієї країни перевізника ще немає.",
    total: "Разом",
    successTitle: "Замовлення прийнято",
    successBody: "Збережіть номер. Посилка їде на обраний склад.",
    orderNumber: "Номер замовлення",
    home: "На головну",
    contactRequired: "Вкажіть ім'я, прізвище та ел. пошту.",
    phoneInvalid: "Номер телефону виглядає неправильно.",
    roomRequired: "Вкажіть номер кімнати.",
    chooseCarrier: "Оберіть перевізника.",
    failed: "Замовлення не збереглося. Спробуйте ще раз.",
    payWithCard: "або оплатіть карткою",
    pay: "Оплатити",
    paying: "Обробляємо...",
    cardNumber: "Номер картки",
    expiry: "Термін",
    cvc: "CVC",
    paymentFailed: "Оплату не вдалося провести. Спробуйте ще раз.",
    continueToPay: "Перейти до оплати",
    change: "Змінити",
    carrierInfo: "Докладніше про перевізника",
    register: "Немає номера кімнати? Зареєструйтесь тут",
    termsRequired: "Перед оплатою підтвердіть доставку до обраного перевізника.",
    signature: "Підпис",
    signBelow: "Sign below / მოაწერეთ ხელი ქვემოთ:",
    clearSignature: "Clear",
    signatureRequired: "Поставте підпис перед оплатою.",
    payLockedHint: "Щоб увімкнути оплату, позначте згоду та поставте підпис",
    checkingStock: "Перевіряємо наявність і ціну у філії (15–40 секунд)...",
    stockGone: "Самовивіз у цій філії більше недоступний. Товар прибрано з кошика.",
    verifyFailed: "Перевірку наявності не завершено. Спробуйте ще раз.",
    termsLocal: (carrier: string, room: string) =>
      `Підтверджую, що замовлення буде доставлено обраному перевізнику (${carrier}, кімната #${room}). Визнаю, що відповідальність продавця закінчується після підтвердженої доставки на цю адресу складу в США.`,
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
    info: "Інформація",
    terms: "Правила та умови",
    shipping: "Доставка та повернення",
    privacy: "Конфіденційність",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% оригінал з Америки",
  },
  about: {
    title: "Про нас",
    pageTitle: "Про нас",
    eyebrow: "SHOPOHIT.COM",
    heading: "Оригінальні бренди зі США — зі 100% гарантією доставки до вашого перевізника",
    p1: "SHOPOHIT.COM — це мультибрендовий онлайн-магазин у США, створений для того, щоб покупка оригінальної продукції американських брендів була максимально простою, швидкою та абсолютно безпечною. В одному місці ми зібрали взуття, одяг, техніку, сумки, годинники та парфумерію від провідних брендів, таких як Nike, Apple, Coach, Michael Kors, Tissot, Dior та інших.",
    p2: "Кожен товар, представлений у нас, на 100% оригінальний і повністю відповідає характеристикам, зазначеним на сайті. Головний страх під час онлайн-шопінгу — отримати браковану або невідповідну річ. Саме тому одразу після отримання замовлення ми фізично перевіряємо на місці візуальний стан товару, розмір, колір і повну комплектацію перед відправленням на міжнародний рейс.",
    p3: "Після завершення перевірки посилка надійно пакується, особисто доставляється та передається обраній вами транспортній компанії у США. Передача гарантована на 100%: доки посилка не буде доставлена на склад перевізника та офіційно там не відобразиться, замовлення залишається під нашою повною відповідальністю. Ми дбаємо про кожну деталь у США, щоб ви отримали саме те, що замовили — без зайвих хвилювань і ризиків.",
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
    lead: "Продовжте з Google, Facebook, Apple або електронною поштою.",
    google: "Продовжити з Google",
    facebook: "Продовжити з Facebook",
    apple: "Продовжити з Apple",
    or: "або",
    registerTitle: "Реєстрація",
    name: "Ім'я",
    password: "Пароль",
    forgot: "Забули пароль?",
    resetTitle: "Відновлення пароля",
    resetLead: "Введіть електронну пошту. Якщо акаунт існує, ми надішлемо посилання.",
    resetSent: "Якщо ця пошта є на акаунті, посилання надіслано. Воно діє 1 годину.",
    resetNew: "Новий пароль",
    resetSave: "Зберегти пароль",
    resetDone: "Пароль змінено. Можна увійти.",
    resetExpired: "Посилання прострочене або недійсне.",
    resetLimited: "Забагато спроб. Спробуйте через 15 хвилин.",
    resetBack: "Назад до входу",
    create: "Створити акаунт",
    switchToSignIn: "Вже маєте акаунт? Увійти",
    switchToRegister: "Немає акаунта? Реєстрація",
    emailTaken: "Ця електронна пошта вже використовується.",
    badLogin: "Електронна пошта або пароль неправильні.",
    blocked: "Цей обліковий запис заблоковано.",
    weak: "Пароль має містити щонайменше 8 символів.",
    signedIn: "Ви увійшли",
    email: "Ел. пошта",
    via: "Вхід через",
    profileOrders: "Мій профіль / замовлення",
    orders: "Замовлення",
    noOrders: "Замовлень ще немає.",
    room: "Кімната",
    statusPaid: "Оплачено",
    statusProcessing: "Опрацьовується",
    statusTransit: "У дорозі",
    statusDelivered: "Доставлено",
    deliveryPhoto: "Фото здачі",
    signOut: "Вийти",
    signingIn: "Перенаправлення...",
    notReady: "Цей вхід ще не увімкнено.",
    cancelled: "Вхід скасовано.",
    failed: "Не вдалося увійти. Спробуйте ще раз.",
    unavailable: "Вхід зараз недоступний.",
    setup: "Щоб увімкнути в розробці, додайте ключі в .env.local.",
  },
  termsPage: {
    sections: [
      {
        title: "1. Загальні положення",
        paragraphs: [
          "Розміщуючи замовлення на вебсайті SHOPOHIT.COM, користувач погоджується з цими Правилами та умовами. SHOPOHIT.COM забезпечує придбання оригінальної продукції, представленої на сайті, у США, її надійне пакування та передачу обраній користувачем транспортній компанії.",
        ],
      },
      {
        title: "2. Оформлення замовлення та оплата",
        paragraphs: [
          "Ціни, вказані на сайті, є остаточними для придбання товару та включають вартість послуги з доставки до перевізника. Після підтвердження замовлення та проведення оплати розпочинається підготовка товару до передачі перевізнику.",
        ],
      },
      {
        title: "3. 100% гарантія передачі та розмежування відповідальності",
        paragraphs: [
          "Ми надаємо 100% гарантію того, що замовлений товар буде переданий абсолютно неушкодженим та якісним обраній користувачем транспортній компанії у США. У більшості випадків процес передачі супроводжується особистим спілкуванням із представником перевізника, а факт передачі підтверджується фотофіксацією та підписом, що засвідчує приймання посилки перевізником у справному та неушкодженому стані.",
          "Наша відповідальність повністю припиняється в момент передачі посилки на склад перевізника. До того як посилка залишить американський склад і буде відправлена міжнародним рейсом, користувач зобов'язаний самостійно зв'язатися зі своєю транспортною компанією та перевірити стан товару. Якщо користувач заздалегідь не перевірить посилку у перевізника і товар прибуде до місця призначення пошкодженим, повну відповідальність за це несе сама транспортна компанія, а не SHOPOHIT.COM.",
        ],
      },
      {
        title: "4. Відповідальність користувача (дані отримувача та Room ID)",
        paragraphs: [
          "Адреси складів вказані в системі автоматично, проте під час оформлення замовлення користувач зобов'язаний правильно обрати потрібну транспортну компанію та безпомилково вказати свій особистий номер кімнати (Room ID). Крім того, ім'я та прізвище отримувача, вказані в замовленні, повинні точно збігатися з ім'ям та прізвищем, під якими користувач зареєстрований у своїй транспортній компанії, щоб посилка безперешкодно відобразилася в його особистому кабінеті. За затримки, спричинені неправильно вказаним номером кімнати або невідповідними даними отримувача, SHOPOHIT.COM відповідальності не несе.",
        ],
      },
      {
        title: "5. Міжнародне транспортування та розмитнення",
        paragraphs: [
          "Вартість транспортування посилки зі складу в США до країни призначення, а також митні збори, передбачені законодавством країни отримувача (якщо посилка підлягає розмитненню), користувач оплачує самостійно безпосередньо своїй транспортній компанії.",
        ],
      },
      {
        title: "6. Скасування замовлення та повернення",
        paragraphs: [
          "До моменту передачі транспортній компанії, якщо у товару виявлено заводський брак або невідповідність, замовлення скасовується і кошти повністю повертаються користувачеві, або за бажанням товар замінюється на новий. Після того як посилка передана транспортній компанії, скасування замовлення або повернення товару неможливі.",
        ],
      },
    ],
  },
  shippingPage: {
    sections: [
      {
        title: "1. Доставка до транспортної компанії (США)",
        paragraphs: [
          "Після підтвердження замовлення та проведення оплати товар готується, надійно пакується та доставляється на американський склад обраної вами під час оформлення замовлення транспортної компанії. Доставка до перевізника повністю включена у вартість товару та не потребує додаткової оплати.",
        ],
      },
      {
        title: "2. Підтвердження передачі",
        paragraphs: [
          "Передача посилки на склад перевізника гарантована на 100%. У більшості випадків передача відбувається за особистого спілкування з представником перевізника, із фотофіксацією та підписом, що підтверджує приймання посилки на склад у повністю неушкодженому та справному стані.",
        ],
      },
      {
        title: "3. Міжнародний рейс та терміни",
        paragraphs: [
          "Після того як посилка відобразиться в системі транспортної компанії (у вашому особистому кабінеті), терміни міжнародного транспортування, графік рейсів та вартість перевезення визначаються безпосередньо обраною вами транспортною компанією.",
        ],
      },
      {
        title: "4. Скасування замовлення та повернення до передачі перевізнику",
        paragraphs: [
          "Доки товар перебуває у США і ще не переданий транспортній компанії, ми перевіряємо його візуальний стан, розмір та комплектацію. Якщо на цьому етапі виявлено заводський брак або невідповідність, замовлення скасовується і кошти повністю повертаються вам, або за бажанням товар замінюється на новий.",
        ],
      },
      {
        title: "5. Умови повернення після передачі перевізнику",
        paragraphs: [
          "Після того як посилка неушкодженою передана транспортній компанії у США, скасування замовлення, обмін або повернення товару неможливі. Перевірка стану товару у транспортної компанії перед відправленням міжнародним рейсом є відповідальністю користувача.",
        ],
      },
    ],
  },
  privacyPage: {
    sections: [
      {
        title: "1. Загальні положення",
        paragraphs: [
          "SHOPOHIT.COM поважає конфіденційність кожного користувача та забезпечує максимальний захист персональних даних. Інформація, надана під час користування вебсайтом та оформлення замовлення, використовується виключно для виконання замовлення та передачі його транспортній компанії.",
        ],
      },
      {
        title: "2. Які дані ми збираємо",
        paragraphs: [
          "Для обробки замовлення ми запитуємо лише необхідну контактну та кур'єрську інформацію: ім'я та прізвище отримувача, електронну пошту, номер телефону, обрану транспортну компанію та ваш особистий номер кімнати (Room ID).",
        ],
      },
      {
        title: "3. Мета використання даних",
        paragraphs: [
          "Ваші дані використовуються лише для того, щоб придбаний товар був правильно оформлений на ваше ім'я, неушкодженим переданий обраній транспортній компанії у США та вчасно відобразився у вашому особистому кабінеті, а також для надсилання сповіщень про статус замовлення.",
        ],
      },
      {
        title: "4. Безпека платежів (Stripe та 3D Secure)",
        paragraphs: [
          "SHOPOHIT.COM не зберігає і не має доступу до реквізитів вашої банківської картки. Усі платежі здійснюються через міжнародну платіжну систему Stripe із повним дотриманням найвищих стандартів безпеки (PCI-DSS). Крім того, кожен платіж захищений технологією 3D Secure — це означає, що перед списанням коштів транзакція додатково перевіряється та підтверджується одноразовим SMS-кодом або через мобільний банкінг вашого банку.",
        ],
      },
      {
        title: "5. Передача інформації третім особам",
        paragraphs: [
          "Ми не продаємо і не передаємо ваші особисті дані третім особам у маркетингових цілях. Ім'я, прізвище отримувача та номер кімнати (Room ID) передаються виключно обраній вами транспортній компанії — безпосередньо для передачі посилки.",
        ],
      },
    ],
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
    details: "Mahsulot tafsilotlari",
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
  checkout: {
    title: "Buyurtma",
    contact: "Aloqa",
    firstName: "Ism",
    lastName: "Familiya",
    email: "Email",
    phone: "Telefon",
    optional: "Ixtiyoriy",
    carrier: "Yuk tashuvchi",
    carrierHint: "Kompaniyani tanlang. Ombor manzilini buyurtmaga o'zimiz yozamiz.",
    room: "Xona raqami",
    roomPlaceholder: "GM12345",
    summary: "Xulosa",
    confirm: "Buyurtmani tasdiqlash",
    confirming: "Saqlanmoqda...",
    empty: "Savat bo'sh.",
    viewCatalog: "Katalogga o'tish",
    signIn: "Buyurtma uchun hisobga kiring.",
    signInAction: "Kirish",
    noCarrier: "Bu mamlakat uchun tashuvchi hali yo'q.",
    total: "Jami",
    successTitle: "Buyurtma qabul qilindi",
    successBody: "Raqamni saqlang. Posilka tanlangan omborga boradi.",
    orderNumber: "Buyurtma raqami",
    home: "Bosh sahifa",
    contactRequired: "Ism, familiya va emailni yozing.",
    phoneInvalid: "Telefon raqami noto'g'ri.",
    roomRequired: "Xona raqamini yozing.",
    chooseCarrier: "Tashuvchini tanlang.",
    failed: "Buyurtma saqlanmadi. Qayta urinib ko'ring.",
    payWithCard: "yoki karta bilan to‘lang",
    pay: "To‘lash",
    paying: "Jarayonda...",
    cardNumber: "Karta raqami",
    expiry: "Amal qilish muddati",
    cvc: "CVC",
    paymentFailed: "To‘lov amalga oshmadi. Qayta urinib ko‘ring.",
    continueToPay: "To‘lovga o‘tish",
    change: "O‘zgartirish",
    carrierInfo: "Tashuvchi haqida",
    register: "Xona raqamingiz yo‘qmi? Bu yerda ro‘yxatdan o‘ting",
    termsRequired: "To‘lovdan oldin tanlangan tashuvchiga yetkazishni tasdiqlang.",
    signature: "Imzo",
    signBelow: "Sign below / მოაწერეთ ხელი ქვემოთ:",
    clearSignature: "Clear",
    signatureRequired: "To‘lovdan oldin imzo qo‘ying.",
    payLockedHint: "To‘lovni yoqish uchun rozilikni belgilang va imzo qo‘ying",
    checkingStock: "Filialdagi zaxira va narx tekshirilmoqda (15–40 soniya)...",
    stockGone: "Bu filialda olib ketish endi yo‘q. Mahsulot savatdan olindi.",
    verifyFailed: "Zaxirani tekshirish tugamadi. Qayta urinib ko‘ring.",
    termsLocal: (carrier: string, room: string) =>
      `Buyurtmam tanlangan tashuvchiga (${carrier}, xona #${room}) yetkazilishini tasdiqlayman. Sotuvchining javobgarligi ushbu AQSH ombor manziliga tasdiqlangan yetkazib berishdan keyin tugashini tan olaman.`,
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
    info: "Ma'lumot",
    terms: "Qoidalar va shartlar",
    shipping: "Yetkazib berish va qaytarish",
    privacy: "Maxfiylik",
    rights: "© 2026 SHOPOHIT.COM",
    original: "Amerikadan 100% original",
  },
  about: {
    title: "Biz haqimizda",
    pageTitle: "Biz haqimizda",
    eyebrow: "SHOPOHIT.COM",
    heading: "AQSHdan original brendlar — yuk tashuvchingizgacha 100% kafolat bilan",
    p1: "SHOPOHIT.COM — bu AQSHdagi ko'p brendli onlayn-do'kon bo'lib, Amerika brendlarining original mahsulotlarini xarid qilishni maksimal darajada oson, tez va mutlaqo xavfsiz qilish uchun yaratilgan. Biz bir joyda Nike, Apple, Coach, Michael Kors, Tissot, Dior va boshqa yetakchi brendlarning poyabzal, kiyim-kechak, texnika, sumka, soat va parfyumeriya mahsulotlarini jamladik.",
    p2: "Saytimizda taqdim etilgan har bir mahsulot 100% original bo'lib, ko'rsatilgan xususiyatlarga to'liq mos keladi. Onlayn xarid qilishda mijozning asosiy xavotiri nuqsonli yoki noto'g'ri mahsulot olishdir — aynan shuning uchun buyurtma olingan zahoti, xalqaro reysga yuborilishidan oldin biz joyida mahsulotning tashqi holati, o'lchami, rangi va to'liq jamlanmasini jismonan tekshiramiz.",
    p3: "Tekshiruv yakunlangach, posilka ishonchli qadoqlanadi, shaxsan olib boriladi va buyurtma berishda siz ko'rsatgan AQSHdagi yuk tashuvchi kompaniyaga topshiriladi. Topshirish 100% kafolatlangan: posilka yuk tashuvchi omboriga yetkazilib, rasman ro'yxatdan o'tmaguncha, buyurtma bizning to'liq mas'uliyatimiz ostida qoladi. Siz ortiqcha xavotir va xavf-xatarsiz aynan buyurtma qilgan narsangizni olishingiz uchun biz AQSHdagi har bir detalga g'amxo'rlik qilamiz.",
    aside: "Nimalarga ega bo'lasiz",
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
    lead: "Google, Facebook, Apple yoki email bilan davom eting.",
    google: "Google bilan davom etish",
    facebook: "Facebook bilan davom etish",
    apple: "Apple bilan davom etish",
    or: "yoki",
    registerTitle: "Ro'yxatdan o'tish",
    name: "Ism",
    password: "Parol",
    forgot: "Parolni unutdingizmi?",
    resetTitle: "Parolni tiklash",
    resetLead: "Emailingizni yozing. Hisob bo'lsa, havola yuboramiz.",
    resetSent: "Agar bu email hisobda bo'lsa, havola yuborildi. Havola 1 soat amal qiladi.",
    resetNew: "Yangi parol",
    resetSave: "Parolni saqlash",
    resetDone: "Parol yangilandi. Kirishingiz mumkin.",
    resetExpired: "Havola muddati o'tgan yoki yaroqsiz.",
    resetLimited: "Juda ko'p urinish. 15 daqiqadan keyin urinib ko'ring.",
    resetBack: "Kirishga qaytish",
    create: "Hisob yaratish",
    switchToSignIn: "Hisobingiz bormi? Kirish",
    switchToRegister: "Hisobingiz yo'qmi? Ro'yxatdan o'ting",
    emailTaken: "Bu email allaqachon ishlatilgan.",
    badLogin: "Email yoki parol noto'g'ri.",
    blocked: "Bu hisob bloklangan.",
    weak: "Parol kamida 8 ta belgidan iborat bo'lsin.",
    signedIn: "Hisobingizga kirdingiz",
    email: "Email",
    via: "Kirish",
    profileOrders: "Mening profilim / buyurtmalar",
    orders: "Buyurtmalar",
    noOrders: "Hali buyurtma yo'q.",
    room: "Xona",
    statusPaid: "To'langan",
    statusProcessing: "Ishlanmoqda",
    statusTransit: "Yo'lda",
    statusDelivered: "Yetkazildi",
    deliveryPhoto: "Topshirish surati",
    signOut: "Chiqish",
    signingIn: "Yo'naltirilmoqda...",
    notReady: "Bu kirish hali yoqilmagan.",
    cancelled: "Kirish bekor qilindi.",
    failed: "Kirish amalga oshmadi. Qayta urinib ko'ring.",
    unavailable: "Kirish hozir mavjud emas.",
    setup: "Ishlab chiqishda yoqish uchun kalitlarni .env.local fayliga yozing.",
  },
  termsPage: {
    sections: [
      {
        title: "1. Umumiy qoidalar",
        paragraphs: [
          "SHOPOHIT.COM veb-saytida buyurtma berish orqali foydalanuvchi ushbu Qoidalar va shartlarga rozilik bildiradi. SHOPOHIT.COM saytda taqdim etilgan original mahsulotlarni AQSHda xarid qilish, ularni ishonchli qadoqlash va foydalanuvchi tanlagan yuk tashuvchi kompaniyaga topshirishni ta'minlaydi.",
        ],
      },
      {
        title: "2. Buyurtmani rasmiylashtirish va to'lov",
        paragraphs: [
          "Saytda ko'rsatilgan narxlar mahsulotni xarid qilish uchun yakuniy hisoblanadi va yuk tashuvchigacha yetkazib berish xizmati narxini o'z ichiga oladi. Buyurtma tasdiqlanib, to'lov amalga oshirilgandan so'ng mahsulotni yuk tashuvchiga topshirishga tayyorlash boshlanadi.",
        ],
      },
      {
        title: "3. 100% topshirish kafolati va javobgarlikni ajratish",
        paragraphs: [
          "Biz buyurtma qilingan mahsulot AQSHda foydalanuvchi tanlagan yuk tashuvchi kompaniyaga mutlaqo shikastlanmagan va sifatli holatda topshirilishiga 100% kafolat beramiz. Topshirish jarayonida ko'pchilik hollarda yuk tashuvchi vakili bilan shaxsan muloqot qilinadi va topshirish fakti tegishli fotosurat hamda imzo bilan tasdiqlanadi, bu esa yuk tashuvchi posilkani soz va shikastlanmagan holatda qabul qilib olganini anglatadi.",
          "Bizning javobgarligimiz posilka yuk tashuvchi omboriga topshirilgan paytda to'liq yakunlanadi. Posilka Amerika omborini tark etib, xalqaro reysga yuborilishidan oldin foydalanuvchi o'z yuk tashuvchi kompaniyasi bilan bog'lanib, mahsulot holatini tekshirishi shart. Agar foydalanuvchi posilkani oldindan yuk tashuvchidan tekshirmasa va mahsulot belgilangan manzilga shikastlangan holda yetib borsa, buning uchun to'liq javobgarlik SHOPOHIT.COM zimmasiga emas, balki yuk tashuvchi kompaniya zimmasiga yuklatiladi.",
        ],
      },
      {
        title: "4. Foydalanuvchi javobgarligi (qabul qiluvchi ma'lumotlari va Room ID)",
        paragraphs: [
          "Ombor manzillari tizimda avtomatik tarzda ko'rsatilgan, biroq buyurtmani rasmiylashtirishda foydalanuvchi kerakli yuk tashuvchi kompaniyani to'g'ri tanlashi va o'zining shaxsiy xona raqamini (Room ID) xatosiz kiritishi shart. Shuningdek, posilka shaxsiy kabinetda muammosiz aks etishi uchun buyurtmada ko'rsatilgan qabul qiluvchining ism-familiyasi foydalanuvchi o'z yuk tashuvchi kompaniyasida ro'yxatdan o'tgan ism-familiyaga aniq mos kelishi kerak. Noto'g'ri kiritilgan xona raqami yoki mos kelmaydigan ism-familiya tufayli yuzaga kelgan kechikishlar uchun SHOPOHIT.COM javobgarlikni o'z zimmasiga olmaydi.",
        ],
      },
      {
        title: "5. Xalqaro tashish va bojxona rasmiylashtiruvi",
        paragraphs: [
          "Amerika omboridan belgilangan mamlakatgacha posilkani tashish xarajatlarini, shuningdek qabul qiluvchi mamlakat qonunchiligida nazarda tutilgan bojxona to'lovlarini (agar posilka bojxona rasmiylashtiruviga tortilsa) foydalanuvchi mustaqil ravishda o'z yuk tashuvchi kompaniyasiga to'laydi.",
        ],
      },
      {
        title: "6. Buyurtmani bekor qilish va qaytarish",
        paragraphs: [
          "Yuk tashuvchi kompaniyaga topshirilgunga qadar mahsulotda zavod nuqsoni yoki nomuvofiqlik aniqlansa, buyurtma bekor qilinadi va mablag' foydalanuvchiga to'liq qaytariladi yoki xohishga ko'ra mahsulot yangisiga almashtiriladi. Posilka yuk tashuvchi kompaniyaga topshirilgandan so'ng buyurtmani bekor qilish yoki qaytarish amalga oshirilmaydi.",
        ],
      },
    ],
  },
  shippingPage: {
    sections: [
      {
        title: "1. Yuk tashuvchi kompaniyagacha yetkazib berish (AQSH)",
        paragraphs: [
          "Buyurtma tasdiqlanib, to'lov amalga oshirilgandan so'ng mahsulot tayyorlanadi, xavfsiz qadoqlanadi va buyurtma berishda siz tanlagan yuk tashuvchi kompaniyaning Amerika omboriga yetkazib beriladi. Yuk tashuvchigacha yetkazib berish mahsulot narxiga to'liq kiritilgan va qo'shimcha to'lovni talab qilmaydi.",
        ],
      },
      {
        title: "2. Topshirishni tasdiqlash",
        paragraphs: [
          "Posilkani yuk tashuvchi omboriga topshirish 100% kafolatlangan. Ko'pchilik hollarda topshirish yuk tashuvchi vakili bilan shaxsan muloqot qilish, fotosuratga olish va imzo qo'yish orqali amalga oshiriladi, bu esa posilka omborga mutlaqo shikastlanmagan va soz holatda topshirilganini tasdiqlaydi.",
        ],
      },
      {
        title: "3. Xalqaro reys va muddatlar",
        paragraphs: [
          "Posilka yuk tashuvchi kompaniya tizimida (shaxsiy xonangizda) aks etganidan so'ng, xalqaro tashish muddatlari, reyslar jadvali va tashish narxi bevosita siz tanlagan yuk tashuvchi kompaniya tomonidan belgilanadi.",
        ],
      },
      {
        title: "4. Yuk tashuvchiga topshirilgunga qadar buyurtmani bekor qilish va qaytarish",
        paragraphs: [
          "Mahsulot AQSHda bo'lib, hali yuk tashuvchi kompaniyaga topshirilmagan vaqtda biz uning tashqi holati, o'lchami va jamlanmasini tekshiramiz. Agar ushbu bosqichda mahsulotda zavod nuqsoni yoki nomuvofiqlik aniqlansa, buyurtma bekor qilinadi va mablag' sizga to'liq qaytariladi yoki xohishingizga ko'ra mahsulot yangisiga almashtiriladi.",
        ],
      },
      {
        title: "5. Yuk tashuvchiga topshirilgandan keyingi qaytarish shartlari",
        paragraphs: [
          "Posilka Amerikada yuk tashuvchi kompaniyaga shikastlanmagan holatda topshirilgandan so'ng, buyurtmani bekor qilish, almashtirish yoki qaytarish amalga oshirilmaydi. Xalqaro reysga yuborilishidan oldin yuk tashuvchi kompaniyadan mahsulot holatini tekshirish foydalanuvchining mas'uliyati hisoblanadi.",
        ],
      },
    ],
  },
  privacyPage: {
    sections: [
      {
        title: "1. Umumiy qoidalar",
        paragraphs: [
          "SHOPOHIT.COM har bir foydalanuvchining shaxsiy daxlsizligini hurmat qiladi va shaxsiy ma'lumotlarning maksimal darajada himoyalanishini ta'minlaydi. Veb-saytdan foydalanish va buyurtma berish chog'ida taqdim etilgan ma'lumotlar faqat buyurtmani bajarish va yuk tashuvchi kompaniyaga topshirish uchun ishlatiladi.",
        ],
      },
      {
        title: "2. Biz qanday ma'lumotlarni to'playmiz",
        paragraphs: [
          "Buyurtmani qayta ishlash uchun biz faqat zarur aloqa va yetkazib berish ma'lumotlarini so'raymiz: qabul qiluvchining ism-familiyasi, elektron pochtasi, telefon raqami, tanlangan yuk tashuvchi kompaniya va shaxsiy xona raqamingiz (Room ID).",
        ],
      },
      {
        title: "3. Ma'lumotlardan foydalanish maqsadi",
        paragraphs: [
          "Ma'lumotlaringiz faqat xarid qilingan mahsulot sizning nomingizga to'g'ri rasmiylashtirilishi, AQSHda tanlangan yuk tashuvchi kompaniyaga shikastlanmagan holda topshirilishi va shaxsiy xonangizda o'z vaqtida aks etishi, shuningdek buyurtma holati haqida xabarnomalar yuborish uchun ishlatiladi.",
        ],
      },
      {
        title: "4. To'lov xavfsizligi (Stripe va 3D Secure)",
        paragraphs: [
          "SHOPOHIT.COM bank kartangiz rekvizitlarini saqlamaydi va ularga kirish huquqiga ega emas. Barcha to'lovlar eng yuqori xavfsizlik standartlariga (PCI-DSS) to'liq rioya qilgan holda xalqaro Stripe to'lov tizimi orqali amalga oshiriladi. Shuningdek, har bir to'lov 3D Secure texnologiyasi bilan himoyalangan — bu mablag' yechib olinishidan oldin tranzaksiya bankingiz tomonidan yuborilgan bir martalik SMS-kod yoki mobil banking orqali qo'shimcha tekshirilishi va tasdiqlanishini anglatadi.",
        ],
      },
      {
        title: "5. Ma'lumotlarni uchinchi shaxslarga berish",
        paragraphs: [
          "Biz shaxsiy ma'lumotlaringizni marketing maqsadlarida uchinchi shaxslarga sotmaymiz va bermaymiz. Qabul qiluvchining ism-familiyasi va xona raqami (Room ID) faqat siz tanlagan yuk tashuvchi kompaniyaga — bevosita posilkani topshirish maqsadida taqdim etiladi.",
        ],
      },
    ],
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
    details: "Ապրանքի մանրամասներ",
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
  checkout: {
    title: "Պատվեր",
    contact: "Կապ",
    firstName: "Անուն",
    lastName: "Ազգանուն",
    email: "Էլ. փոստ",
    phone: "Հեռախոս",
    optional: "Ոչ պարտադիր",
    carrier: "Փոխադրող",
    carrierHint: "Ընտրեք ընկերությունը։ Պահեստի հասցեն պատվերին մենք ենք կցում։",
    room: "Սենյակի համարը",
    roomPlaceholder: "GM12345",
    summary: "Ամփոփում",
    confirm: "Հաստատել պատվերը",
    confirming: "Պահվում է...",
    empty: "Զամբյուղը դատարկ է։",
    viewCatalog: "Դեպի կատալոգ",
    signIn: "Պատվերի համար մտեք հաշիվ։",
    signInAction: "Մուտք",
    noCarrier: "Այս երկրի համար փոխադրող դեռ չկա։",
    total: "Ընդամենը",
    successTitle: "Պատվերն ընդունված է",
    successBody: "Պահեք համարը։ Փաթեթը գնում է ընտրված պահեստ։",
    orderNumber: "Պատվերի համարը",
    home: "Գլխավոր էջ",
    contactRequired: "Գրեք անունը, ազգանունը և էլ. փոստը։",
    phoneInvalid: "Հեռախոսահամարը սխալ է։",
    roomRequired: "Գրեք սենյակի համարը։",
    chooseCarrier: "Ընտրեք փոխադրողին։",
    failed: "Պատվերը չպահվեց։ Կրկին փորձեք։",
    payWithCard: "կամ վճարեք քարտով",
    pay: "Վճարել",
    paying: "Մշակվում է...",
    cardNumber: "Քարտի համար",
    expiry: "Ժամկետ",
    cvc: "CVC",
    paymentFailed: "Վճարումը չստացվեց։ Կրկին փորձեք։",
    continueToPay: "Անցնել վճարմանը",
    change: "Փոխել",
    carrierInfo: "Ավելին փոխադրողի մասին",
    register: "Սենյակի համար չունե՞ք։ Գրանցվեք այստեղ",
    termsRequired: "Վճարելուց առաջ հաստատեք առաքումը ընտրված փոխադրողին։",
    signature: "Ստորագրություն",
    signBelow: "Sign below / მოაწერეთ ხელი ქვემოთ:",
    clearSignature: "Clear",
    signatureRequired: "Վճարելուց առաջ ստորագրեք։",
    payLockedHint: "Վճարումը միացնելու համար նշեք համաձայնությունը և ստորագրեք",
    checkingStock: "Ստուգում ենք մասնաճյուղի պաշարը և գինը (15–40 վայրկյան)...",
    stockGone: "Այս մասնաճյուղում վերցնելն այլևս հասանելի չէ։ Ապրանքը հանվեց զամբյուղից։",
    verifyFailed: "Պաշարի ստուգումն չավարտվեց։ Կրկին փորձեք։",
    termsLocal: (carrier: string, room: string) =>
      `Հաստատում եմ, որ պատվերը կառաքվի ընտրված փոխադրողին (${carrier}, սենյակ #${room}): Ընդունում եմ, որ վաճառողի պատասխանատվությունն ավարտվում է ԱՄՆ այս պահեստի հասցեին հաստատված առաքումից հետո:`,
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
    info: "Տեղեկություն",
    terms: "Կանոններ և պայմաններ",
    shipping: "Առաքում և վերադարձ",
    privacy: "Գաղտնիություն",
    rights: "© 2026 SHOPOHIT.COM",
    original: "100% օրիգինալ Ամերիկայից",
  },
  about: {
    title: "Մեր մասին",
    pageTitle: "Մեր մասին",
    eyebrow: "SHOPOHIT.COM",
    heading: "Օրիգինալ բրենդներ ԱՄՆ-ից՝ 100% երաշխիքով մինչև ձեր փոխադրող ընկերություն",
    p1: "SHOPOHIT.COM-ը բազմաբրենդային օնլայն խանութ է ԱՄՆ-ում, որը ստեղծված է ամերիկյան բրենդների օրիգինալ արտադրանքի գնումը հնարավորինս պարզ, արագ և լիովին անվտանգ դարձնելու համար։ Մեկ հարթակում մենք համախմբել ենք կոշիկ, հագուստ, տեխնիկա, պայուսակներ, ժամացույցներ և օծանելիք այնպիսի առաջատար բրենդներից, ինչպիսիք են Nike-ը, Apple-ը, Coach-ը, Michael Kors-ը, Tissot-ն, Dior-ը և այլն։",
    p2: "Մեզ մոտ ներկայացված յուրաքանչյուր ապրանք 100% օրիգինալ է և լիովին համապատասխանում է կայքում նշված բնութագրերին։ Օնլայն գնումների ժամանակ հաճախորդի գլխավոր մտավախությունը թերի կամ սխալ ապրանք ստանալն է. հենց այդ պատճառով պատվերը ստանալուն պես մենք տեղում ֆիզիկապես ստուգում ենք ապրանքի արտաքին վիճակը, չափսը, գույնը և ամբողջական կոմպլեկտավորումը՝ նախքան այն միջազգային չվերթով ուղարկելը։",
    p3: "Ստուգման ավարտից հետո ծանրոցը հուսալիորեն փաթեթավորվում է, անձամբ տարվում և հանձնվում պատվերի ձևակերպման ժամանակ ձեր կողմից նշված ԱՄՆ-ի փոխադրող ընկերությանը։ Հանձնումը 100% երաշխավորված է. քանի դեռ ծանրոցը չի հանձնվել փոխադրողի պահեստ և պաշտոնապես չի արտացոլվել համակարգում, պատվերը մնում է մեր լիակատար պատասխանատվության ներքո։ Մենք հոգ ենք տանում ԱՄՆ-ում բոլոր մանրուքների մասին, որպեսզի դուք ստանաք հենց այն, ինչ պատվիրել եք՝ առանց ավելորդ անհանգստության և ռիսկերի։",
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
    lead: "Շարունակեք Google-ով, Facebook-ով, Apple-ով կամ էլ. փոստով։",
    google: "Շարունակել Google-ով",
    facebook: "Շարունակել Facebook-ով",
    apple: "Շարունակել Apple-ով",
    or: "կամ",
    registerTitle: "Գրանցում",
    name: "Անուն",
    password: "Գաղտնաբառ",
    forgot: "Մոռացե՞լ եք գաղտնաբառը։",
    resetTitle: "Գաղտնաբառի վերականգնում",
    resetLead: "Գրեք էլ. փոստը։ Եթե հաշիվ կա, հղում կուղարկենք։",
    resetSent: "Եթե այս էլ. փոստը հաշվի վրա է, հղումն ուղարկված է։ Հղումը գործում է 1 ժամ։",
    resetNew: "Նոր գաղտնաբառ",
    resetSave: "Պահել գաղտնաբառը",
    resetDone: "Գաղտնաբառը փոխվեց։ Կարող եք մուտք գործել։",
    resetExpired: "Հղումը ժամկետանց է կամ սխալ է։",
    resetLimited: "Չափազանց շատ փորձեր։ Փորձեք 15 րոպեից։",
    resetBack: "Վերադառնալ մուտք",
    create: "Ստեղծել հաշիվ",
    switchToSignIn: "Արդեն ունե՞ք հաշիվ։ Մուտք",
    switchToRegister: "Հաշիվ չունե՞ք։ Գրանցում",
    emailTaken: "Այս էլ. փոստն արդեն օգտագործվում է։",
    badLogin: "Էլ. փոստը կամ գաղտնաբառը սխալ է։",
    blocked: "Այս հաշիվը արգելափակված է։",
    weak: "Գաղտնաբառը պետք է լինի առնվազն 8 նիշ։",
    signedIn: "Դուք մուտք եք գործել",
    email: "Էլ. փոստ",
    via: "Մուտք",
    profileOrders: "Իմ պրոֆիլը / պատვերները",
    orders: "Պատվերներ",
    noOrders: "Պատվեր դեռ չկա։",
    room: "Սենյակ",
    statusPaid: "Վճարված է",
    statusProcessing: "Մշակվում է",
    statusTransit: "Ճանապարհին է",
    statusDelivered: "Հանձնված է",
    deliveryPhoto: "Հանձնման լուսանկար",
    signOut: "Ելք",
    signingIn: "Վերահղում...",
    notReady: "Այս մուտքը դեռ միացված չէ։",
    cancelled: "Մուտքը չեղարկվեց։",
    failed: "Մուտքը չհաջողվեց։ Կրկին փորձեք։",
    unavailable: "Մուտքն այս պահին հասանելի չէ։",
    setup: "Մշակման ժամանակ միացնելու համար բանալիները գրեք .env.local-ում։",
  },
  termsPage: {
    sections: [
      {
        title: "1. Ընդհանուր դրույթներ",
        paragraphs: [
          "SHOPOHIT.COM կայքում պատվեր ձևակերպելով՝ օգտատերը համաձայնում է սույն Կանոններին և պայմաններին։ SHOPOHIT.COM-ը ապահովում է կայքում ներկայացված օրիգինալ ապրանքների գնումը ԱՄՆ-ում, դրանց հուսալի փաթեթավորումը և հանձնումը օգտատիրոջ կողմից ընտրված փոխադրող ընկերությանը։",
        ],
      },
      {
        title: "2. Պատվերի ձևակերպում և վճարում",
        paragraphs: [
          "Կայքում նշված գները վերջնական են ապրանքը ձեռք բերելու համար և ներառում են ծառայության արժեքը՝ ներառյալ մինչև փոխադրող ընկերություն առաքումը։ Պատվերի հաստատումից և վճարման կատարումից հետո սկսվում է ապրանքի նախապատրաստումը փոխադրողին հանձնելու համար։",
        ],
      },
      {
        title: "3. 100% հանձնման երաշխիք և պատասխանատվության տարանջատում",
        paragraphs: [
          "Մենք տալիս ենք 100% երաշխիք, որ պատվիրված ապրանքը լիովին անվնաս և որակյալ կհանձնվի ԱՄՆ-ում օգտատիրոջ կողմից ընտրված փոխադրող ընկերությանը։ Հանձնման գործընթացում, մեծ մասամբ, տեղի է ունենում անձնական հաղորդակցություն փոխադրողի ներկայացուցչի հետ, և ապրանքի հանձնումը հաստատվում է համապատասխան լուսանկարահանմամբ և ստորագրությամբ, ինչը փաստում է, որ փոխադրողը ծանրոցն ընդունել է սարքին և անվնաս վիճակում։",
          "Մեր պատասխանատվությունը լիովին ավարտվում է ծանրոցը փոխադրողի պահեստ հանձնելու պահին։ Նախքան ծանրոցը կլքի ամերիկյան պահեստը և կուղարկվի միջազգային չվերթով, օգտատերը պարտավոր է ինքնուրույն կապ հաստատել իր փոխադրող ընկերության հետ և ստուգել ապրանքի վիճակը։ Եթե օգտատերը նախապես չստուգի ծանրոցը փոխադրողի մոտ և ապրանքը նշանակման վայր հասնի վնասված, դրա համար ամբողջ պատասխանատվությունը կրում է հենց փոխադրող ընկերությունը, այլ ոչ թե SHOPOHIT.COM-ը։",
        ],
      },
      {
        title: "4. Օգտատիրոջ պատասխանատվությունը (ստացողի տվյալներ և Room ID)",
        paragraphs: [
          "Պահեստների հասցեները համակարգում նշված են ավտոմատ կերպով, սակայն պատվերը ձևակերպելիս օգտատերը պարտավոր է ճիշտ ընտրել ցանկալի փոխադրող ընկերությունը և անսխալ գրել իր անձնական սենյակի համարը (Room ID)։ Բացի այդ, պատվերում նշված ստացողի անունն ու ազգանունը պետք է ճշգրտորեն համընկնեն այն անվան և ազգանվան հետ, որով օգտատերը գրանցված է իր փոխադրող ընկերությունում, որպեսզի ծանրոցն անխոչընդոտ արտացոլվի նրա անձնական էջում։ Սխալ նշված սենյակի համարի կամ անհամապատասխան անվան և ազգանվան հետևանքով առաջացած ուշացումների համար SHOPOHIT.COM-ը պատասխանատվություն չի կրում։",
        ],
      },
      {
        title: "5. Միջազգային փոխադրում և մաքսազերծում",
        paragraphs: [
          "Ամերիկյան պահեստից մինչև նշանակման երկիր ծանրոցի փոխադրման արժեքը, ինչպես նաև ստացող երկրի օրենսդրությամբ նախատեսված մաքսային վճարները (եթե ծանրոցը ենթակա է մաքսազերծման), օգտատերը վճարում է ինքնուրույն՝ իր փոխադրող ընկերությանը։",
        ],
      },
      {
        title: "6. Պատվերի չեղարկում և վերադարձ",
        paragraphs: [
          "Մինչև փոխադրող ընկերությանը հանձնելը, եթե ապրանքի մոտ հայտնաբերվի գործարանային թերություն կամ անհամապատասխանություն, պատվերը չեղարկվում է և գումարն ամբողջությամբ վերադարձվում է օգտատիրոջը, կամ ցանկության դեպքում ապրանքը փոխարինվում է նորով։ Այն բանից հետո, երբ ծանրոցը հանձնվում է փոխադրող ընկերությանը, պատվերի չեղարկում կամ հետ վերադարձ այլևս չի իրականացվում։",
        ],
      },
    ],
  },
  shippingPage: {
    sections: [
      {
        title: "1. Առաքում մինչև փոխադրող ընկերություն (ԱՄՆ)",
        paragraphs: [
          "Պատվերի հաստատումից և վճարման կատարումից հետո ապրանքը նախապատրաստվում է, ապահով փաթեթավորվում և տարվում պատվերի ձևակերպման ժամանակ ձեր կողմից ընտրված փոխադրող ընկերության ամերիկյան պահեստ։ Մինչև փոխադրող ընկերություն առաքումը լիովին ներառված է ապրանքի արժեքի մեջ և լրացուցիչ վճարում չի պահանջում։",
        ],
      },
      {
        title: "2. Հանձնման հաստատում",
        paragraphs: [
          "Ծանրոցի հանձնումը փոխադրողի պահեստ 100%-ով երաշխավորված է։ Մեծ մասամբ հանձնումն իրականացվում է փոխադրողի ներկայացուցչի հետ անձնական հաղորդակցությամբ, լուսանկարահանմամբ և ստորագրությամբ, ինչը հաստատում է, որ ծանրոցը պահեստ է հանձնվել լիովին անվնաս և սարքին վիճակում։",
        ],
      },
      {
        title: "3. Միջազգային չվերթ և ժամկետներ",
        paragraphs: [
          "Այն բանից հետո, երբ ծանրոցն արտացոլվում է փոխադրող ընկերության համակարգում (ձեր անձնական սենյակում), միջազգային փոխադրման ժամկետները, չվերթների ժամանակացույցը և փոխադրման արժեքը սահմանում է հենց ձեր ընտրած փոխադրող ընկերությունը։",
        ],
      },
      {
        title: "4. Պատվերի չեղարկում և վերադարձ մինչև փոխադրողին հանձնելը",
        paragraphs: [
          "Քանի դեռ ապրանքը գտնվում է ԱՄՆ-ում և դեռ չի հանձնվել փոխադրող ընկերությանը, մենք ստուգում ենք դրա արտաքին վիճակը, չափսը և կոմպլեկտավորումը։ Եթե այս փուլում ապրանքի մոտ հայտնաբերվում է գործարանային թերություն կամ անհամապատասխանություն, պատվերը չեղարկվում է և գումարն ամբողջությամբ վերադարձվում է ձեզ, կամ ցանկության դեպքում ապրանքը փոխարինվում է նորով։",
        ],
      },
      {
        title: "5. Վերադարձի պայմանները փոխադրողին հանձնելուց հետո",
        paragraphs: [
          "Այն բանից հետո, երբ ծանրոցն անվնաս հանձնվում է փոխադրող ընկերությանը Ամերիկայում, պատվերի չեղարկում, փոխանակում կամ հետ վերադարձ այլևս չի իրականացվում։ Միջազգային չվերթով ուղարկելուց առաջ փոխադրող ընկերության մոտ ապրանքի վիճակը ստուգելը հանդիսանում է օգտատիրոջ պատասխանատվությունը։",
        ],
      },
    ],
  },
  privacyPage: {
    sections: [
      {
        title: "1. Ընդհանուր դրույթներ",
        paragraphs: [
          "SHOPOHIT.COM-ը հարգում է յուրաքանչյուր օգտատիրոջ անձնական տարածքը և ապահովում անձնական տվյալների առավելագույն պաշտպանությունը։ Կայքից օգտվելիս և պատվեր ձևակերպելիս տրամադրված տեղեկատվությունն օգտագործվում է բացառապես պատվերը կատարելու և փոխադրող ընկերությանը հանձնելու համար։",
        ],
      },
      {
        title: "2. Ինչ տվյալներ ենք մենք հավաքագրում",
        paragraphs: [
          "Պատվերը մշակելու համար մենք պահանջում ենք միայն անհրաժեշտ կոնտակտային և առաքման տվյալներ՝ ստացողի անունն ու ազգանունը, էլեկտրոնային փոստը, հեռախոսահամարը, ընտրված փոխադրող ընկերությունը և ձեր անձնական սենյակի համարը (Room ID)։",
        ],
      },
      {
        title: "3. Տվյալների օգտագործման նպատակը",
        paragraphs: [
          "Ձեր տվյալներն օգտագործվում են միայն նրա համար, որպեսզի գնված ապրանքը ճիշտ ձևակերպվի ձեր անունով, անվնաս հանձնվի ԱՄՆ-ում ընտրված փոխադրող ընկերությանը և ժամանակին արտացոլվի ձեր անձնական սենյակում, ինչպես նաև պատվերի կարգավիճակի մասին ծանուցումներ ուղարկելու համար։",
        ],
      },
      {
        title: "4. Վճարումների անվտանգություն (Stripe և 3D Secure)",
        paragraphs: [
          "SHOPOHIT.COM-ը չի պահպանում և հասանելիություն չունի ձեր բանկային քարտի տվյալներին։ Բոլոր վճարումներն իրականացվում են միջազգային Stripe վճարային համակարգի միջոցով՝ անվտանգության բարձրագույն չափանիշների (PCI-DSS) լիարժեք պահպանմամբ։ Բացի այդ, յուրաքանչյուր վճարում պաշտպանված է 3D Secure տեխնոլոգիայով, ինչը նշանակում է, որ նախքան գումարի գանձումը գործարքը լրացուցիչ ստուգվում և հաստատվում է ձեր բանկի կողմից ուղարկված մեկանգամյա SMS կոդով կամ մոբայլ բանկինգի միջոցով։",
        ],
      },
      {
        title: "5. Տեղեկատվության փոխանցում երրորդ անձանց",
        paragraphs: [
          "Մենք չենք վաճառում և չենք փոխանցում ձեր անձնական տվյալները երրորդ անձանց մարքեթինգային նպատակներով։ Ստացողի անունը, ազգանունը և սենյակի համարը (Room ID) փոխանցվում են միայն ձեր կողմից ընտրված փոխադրող ընկերությանը՝ բացառապես ծանրոցը հանձնելու նպատակով։",
        ],
      },
    ],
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
    details: "Məhsul təfərrüatları",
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
  checkout: {
    title: "Sifariş",
    contact: "Əlaqə",
    firstName: "Ad",
    lastName: "Soyad",
    email: "E-poçt",
    phone: "Telefon",
    optional: "İstəyə bağlı",
    carrier: "Daşıyıcı",
    carrierHint: "Şirkəti seçin. Anbar ünvanını sifarişə biz yazırıq.",
    room: "Otaq nömrəsi",
    roomPlaceholder: "GM12345",
    summary: "Xülasə",
    confirm: "Sifarişi təsdiqlə",
    confirming: "Saxlanılır...",
    empty: "Səbət boşdur.",
    viewCatalog: "Kataloqa keç",
    signIn: "Sifariş üçün hesaba girin.",
    signInAction: "Giriş",
    noCarrier: "Bu ölkə üçün daşıyıcı hələ yoxdur.",
    total: "Cəmi",
    successTitle: "Sifariş qəbul olundu",
    successBody: "Nömrəni saxlayın. Bağlama seçilmiş anbara gedir.",
    orderNumber: "Sifariş nömrəsi",
    home: "Ana səhifə",
    contactRequired: "Ad, soyad və e-poçtu yazın.",
    phoneInvalid: "Telefon nömrəsi səhvdir.",
    roomRequired: "Otaq nömrəsini yazın.",
    chooseCarrier: "Daşıyıcını seçin.",
    failed: "Sifariş saxlanılmadı. Yenidən cəhd edin.",
    payWithCard: "və ya kartla ödəyin",
    pay: "Ödə",
    paying: "Emal olunur...",
    cardNumber: "Kart nömrəsi",
    expiry: "Bitmə tarixi",
    cvc: "CVC",
    paymentFailed: "Ödəniş alınmadı. Yenidən cəhd edin.",
    continueToPay: "Ödənişə keç",
    change: "Dəyiş",
    carrierInfo: "Daşıyıcı haqqında",
    register: "Otaq nömrəniz yoxdur? Burada qeydiyyatdan keçin",
    termsRequired: "Ödənişdən əvvəl seçilmiş daşıyıcıya çatdırılmanı təsdiqləyin.",
    signature: "İmza",
    signBelow: "Sign below / მოაწერეთ ხელი ქვემოთ:",
    clearSignature: "Clear",
    signatureRequired: "Ödənişdən əvvəl imza atın.",
    payLockedHint: "Ödənişi aktivləşdirmək üçün razılığı işarələyin və imza atın",
    checkingStock: "Filialda ehtiyat və qiymət yoxlanılır (15–40 saniyə)...",
    stockGone: "Bu filialda təhvil artıq yoxdur. Məhsul səbətdən çıxarıldı.",
    verifyFailed: "Ehtiyat yoxlaması bitmədi. Yenidən cəhd edin.",
    termsLocal: (carrier: string, room: string) =>
      `Sifarişimin seçilmiş daşıyıcıya (${carrier}, otaq #${room}) çatdırılacağını təsdiqləyirəm. Satıcının məsuliyyətinin bu ABŞ anbar ünvanına təsdiqlənmiş çatdırılmadan sonra bitdiyini qəbul edirəm.`,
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
    info: "Məlumat",
    terms: "Qaydalar və şərtlər",
    shipping: "Çatdırılma və qaytarma",
    privacy: "Məxfilik",
    rights: "© 2026 SHOPOHIT.COM",
    original: "Amerikadan 100% orijinal",
  },
  about: {
    title: "Haqqımızda",
    pageTitle: "Haqqımızda",
    eyebrow: "SHOPOHIT.COM",
    heading: "Amerikadan orijinal brendlər — daşıyıcı şirkətinizə qədər 100% zəmanətlə",
    p1: "SHOPOHIT.COM ABŞ-da yerləşən çoxbrendli onlayn mağazadır və Amerika brendlərinin orijinal məhsullarının alışını maksimum dərəcədə sadə, sürətli və tam təhlükəsiz etmək üçün yaradılıb. Biz bir məkanda Nike, Apple, Coach, Michael Kors, Tissot, Dior və digər aparıcı brendlərin ayaqqabı, geyim, texnika, çanta, saat və parfümeriya məhsullarını toplamışıq.",
    p2: "Saytımızda təqdim olunan hər bir məhsul 100% orijinaldır və göstərilən xüsusiyyətlərə tam uyğundur. Onlayn alış-veriş zamanı müştərinin əsas narahatlığı qüsurlu və ya səhv məhsul almaqdır — məhz buna görə sifariş qəbul olunan kimi, beynəlxalq reysə göndərilməzdən əvvəl biz yerində məhsulun vizual vəziyyətini, ölçüsünü, rəngini və tam komplektasiyasını fiziki olaraq yoxlayırıq.",
    p3: "Yoxlama bitdikdən sonra bağlama etibarlı şəkildə qablaşdırılır, şəxsən aparılır və sifariş zamanı qeyd etdiyiniz ABŞ-dakı daşıyıcı şirkətə təhvil verilir. Təhvil verilmə 100% zəmanətlidir: bağlama daşıyıcının anbarına təhvil verilənə və rəsmi olaraq qeydiyyata düşənə qədər sifariş bizim tam məsuliyyətimiz altında qalır. Siz əlavə narahatlıq və risk olmadan məhz sifariş etdiyiniz məhsulu əldə edəsiniz deyə, biz ABŞ-dakı bütün detalların qayğısına qalırıq.",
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
    lead: "Google, Facebook, Apple və ya e-poçt ilə davam edin.",
    google: "Google ilə davam et",
    facebook: "Facebook ilə davam et",
    apple: "Apple ilə davam et",
    or: "və ya",
    registerTitle: "Qeydiyyat",
    name: "Ad",
    password: "Şifrə",
    forgot: "Şifrəni unutmusunuz?",
    resetTitle: "Şifrəni bərpa et",
    resetLead: "E-poçtunuzu yazın. Hesab varsa, keçid göndərəcəyik.",
    resetSent: "Bu e-poçt hesabdadırsa, keçid göndərildi. Keçid 1 saat işləyir.",
    resetNew: "Yeni şifrə",
    resetSave: "Şifrəni saxla",
    resetDone: "Şifrə yeniləndi. Giriş edə bilərsiniz.",
    resetExpired: "Keçidin vaxtı bitib və ya keçid yanlışdır.",
    resetLimited: "Çox cəhd. 15 dəqiqədən sonra yenidən yoxlayın.",
    resetBack: "Girişə qayıt",
    create: "Hesab yarat",
    switchToSignIn: "Hesabınız var? Giriş",
    switchToRegister: "Hesabınız yoxdur? Qeydiyyat",
    emailTaken: "Bu e-poçt artıq istifadə olunur.",
    badLogin: "E-poçt və ya şifrə səhvdir.",
    blocked: "Bu hesab bloklanıb.",
    weak: "Şifrə ən azı 8 simvol olmalıdır.",
    signedIn: "Giriş etdiniz",
    email: "E-poçt",
    via: "Giriş",
    profileOrders: "Profilim / sifarişlər",
    orders: "Sifarişlər",
    noOrders: "Hələ sifariş yoxdur.",
    room: "Otaq",
    statusPaid: "Ödənilib",
    statusProcessing: "İşlənir",
    statusTransit: "Yoldadır",
    statusDelivered: "Çatdırılıb",
    deliveryPhoto: "Təhvil şəkli",
    signOut: "Çıxış",
    signingIn: "Yönləndirilir...",
    notReady: "Bu giriş hələ aktiv deyil.",
    cancelled: "Giriş ləğv edildi.",
    failed: "Giriş alınmadı. Yenidən cəhd edin.",
    unavailable: "Giriş hazırda mümkün deyil.",
    setup: "Development-də açmaq üçün açarları .env.local-a yazın.",
  },
  termsPage: {
    sections: [
      {
        title: "1. Ümumi müddəalar",
        paragraphs: [
          "SHOPOHIT.COM veb-saytında sifariş yerləşdirməklə istifadəçi hazırkı Qaydalar və şərtlərlə razılaşır. SHOPOHIT.COM saytda təqdim olunan orijinal məhsulların ABŞ-da alınmasını, etibarlı şəkildə qablaşdırılmasını və istifadəçinin seçdiyi daşıyıcı şirkətə təhvil verilməsini təmin edir.",
        ],
      },
      {
        title: "2. Sifarişin rəsmiləşdirilməsi və ödəniş",
        paragraphs: [
          "Saytda göstərilən qiymətlər məhsulun alınması üçün yekundur və daşıyıcı şirkətə qədər çatdırılma xidmətinin dəyərini əhatə edir. Sifariş təsdiqləndikdən və ödəniş edildikdən sonra məhsulun daşıyıcıya təhvil verilmək üçün hazırlanmasına başlanılır.",
        ],
      },
      {
        title: "3. 100% təhvil zəmanəti və məsuliyyətin bölünməsi",
        paragraphs: [
          "Biz sifariş edilən məhsulun ABŞ-da istifadəçinin seçdiyi daşıyıcı şirkətə tamamilə zədəsiz və keyfiyyətli vəziyyətdə təhvil veriləcəyinə 100% zəmanət veririk. Təhvilvermə prosesində, əksər hallarda, daşıyıcının nümayəndəsi ilə şəxsi ünsiyyət qurulur və məhsulun təhvil verilməsi müvafiq fotoçəkiliş və imza ilə təsdiqlənir ki, bu da daşıyıcının bağlamanı saz və zədəsiz vəziyyətdə qəbul etdiyini təsdiqləyir.",
          "Bizim məsuliyyətimiz bağlama daşıyıcının anbarına təhvil verildiyi anda tam başa çatır. Bağlama Amerika anbarını tərk edib beynəlxalq reyslə göndərilməzdən əvvəl istifadəçi öz daşıyıcı şirkəti ilə əlaqə saxlamalı və məhsulun vəziyyətini yoxlamalıdır. İstifadəçi bağlamanı əvvəlcədən daşıyıcıdan yoxlamazsa və məhsul təyinat yerinə zədələnmiş çatarsa, buna görə tam məsuliyyət SHOPOHIT.COM-un deyil, məhz daşıyıcı şirkətin üzərinə düşür.",
        ],
      },
      {
        title: "4. İstifadəçinin məsuliyyəti (alıcı məlumatları və Room ID)",
        paragraphs: [
          "Anbar ünvanları sistemdə avtomatik olaraq göstərilib, lakin sifarişi rəsmiləşdirərkən istifadəçi istədiyi daşıyıcı şirkəti düzgün seçməli və şəxsi otaq nömrəsini (Room ID) səhvsiz qeyd etməlidir. Bundan əlavə, bağlamanın şəxsi kabinetdə problemsiz əks olunması üçün sifarişdə göstərilən alıcının adı və soyadı istifadəçinin öz daşıyıcı şirkətində qeydiyyatdan keçdiyi ad və soyadla dəqiq üst-üstə düşməlidir. Səhv qeyd edilmiş otaq nömrəsi və ya uyğun gəlməyən ad və soyad səbəbindən yaranan gecikmələrə görə SHOPOHIT.COM məsuliyyət daşımır.",
        ],
      },
      {
        title: "5. Beynəlxalq daşınma və gömrük rəsmiləşdirilməsi",
        paragraphs: [
          "Amerika anbarından təyinat ölkəsinə qədər bağlamanın daşınma dəyərini, həmçinin qəbul edən ölkənin qanunvericiliyi ilə nəzərdə tutulmuş gömrük rüsumlarını (əgər bağlama gömrük rəsmiləşdirilməsinə cəlb olunursa) istifadəçi müstəqil şəkildə öz daşıyıcı şirkətinə ödəyir.",
        ],
      },
      {
        title: "6. Sifarişin ləğvi və geri qaytarılması",
        paragraphs: [
          "Daşıyıcı şirkətə təhvil verilənə qədər məhsulda zavod qüsuru və ya uyğunsuzluq aşkar edilərsə, sifariş ləğv edilir və məbləğ istifadəçiyə tam geri qaytarılır, yaxud istəyə uyğun olaraq məhsul yenisi ilə əvəz olunur. Bağlama daşıyıcı şirkətə təhvil verildikdən sonra sifarişin ləğvi və ya geri qaytarılması həyata keçirilmir.",
        ],
      },
    ],
  },
  shippingPage: {
    sections: [
      {
        title: "1. Daşıyıcı şirkətə qədər çatdırılma (ABŞ)",
        paragraphs: [
          "Sifariş təsdiqləndikdən və ödəniş edildikdən sonra məhsul hazırlanır, təhlükəsiz şəkildə qablaşdırılır və sifariş zamanı seçdiyiniz daşıyıcı şirkətin Amerika anbarına çatdırılır. Daşıyıcıya qədər çatdırılma məhsulun qiymətinə tam daxildir və əlavə ödəniş tələb etmir.",
        ],
      },
      {
        title: "2. Təhvilvermənin təsdiqi",
        paragraphs: [
          "Bağlamanın daşıyıcının anbarına təhvil verilməsi 100% zəmanətlidir. Əksər hallarda təhvilvermə daşıyıcının nümayəndəsi ilə şəxsi ünsiyyət, fotoçəkiliş və imza ilə həyata keçirilir ki, bu da bağlamanın anbara tamamilə zədəsiz və saz vəziyyətdə təhvil verildiyini təsdiqləyir.",
        ],
      },
      {
        title: "3. Beynəlxalq reys və müddətlər",
        paragraphs: [
          "Bağlama daşıyıcı şirkətin sistemində (şəxsi otağınızda) əks olunduqdan sonra beynəlxalq daşınma müddətlərini, reys cədvəlini və daşınma haqqını məhz sizin seçdiyiniz daşıyıcı şirkət müəyyən edir.",
        ],
      },
      {
        title: "4. Daşıyıcıya təhvil verilənə qədər sifarişin ləğvi və qaytarılması",
        paragraphs: [
          "Məhsul ABŞ-da olduğu və hələ daşıyıcı şirkətə təhvil verilmədiyi müddətdə biz onun vizual vəziyyətini, ölçüsünü və komplektasiyasını yoxlayırıq. Bu mərhələdə məhsulda zavod qüsuru və ya uyğunsuzluq aşkar edilərsə, sifariş ləğv edilir və məbləğ sizə tam geri qaytarılır, yaxud istəyinizə uyğun olaraq məhsul yenisi ilə əvəz olunur.",
        ],
      },
      {
        title: "5. Daşıyıcıya təhvil verildikdən sonra qaytarma şərtləri",
        paragraphs: [
          "Bağlama Amerikada daşıyıcı şirkətə zədəsiz təhvil verildikdən sonra sifarişin ləğvi, dəyişdirilməsi və ya geri qaytarılması həyata keçirilmir. Beynəlxalq reyslə göndərilməzdən əvvəl daşıyıcı şirkətdən məhsulun vəziyyətini yoxlamaq istifadəçinin məsuliyyətidir.",
        ],
      },
    ],
  },
  privacyPage: {
    sections: [
      {
        title: "1. Ümumi müddəalar",
        paragraphs: [
          "SHOPOHIT.COM hər bir istifadəçinin şəxsi məxfiliyinə hörmətlə yanaşır və fərdi məlumatların maksimum qorunmasını təmin edir. Veb-saytdan istifadə və sifarişin rəsmiləşdirilməsi zamanı təqdim olunan məlumatlar yalnız sifarişin yerinə yetirilməsi və daşıyıcı şirkətə təhvil verilməsi üçün istifadə olunur.",
        ],
      },
      {
        title: "2. Hansı məlumatları toplayırıq",
        paragraphs: [
          "Sifarişi icra etmək üçün biz yalnız zəruri əlaqə və çatdırılma məlumatlarını tələb edirik: alıcının adı və soyadı, elektron poçt ünvanı, telefon nömrəsi, seçilmiş daşıyıcı şirkət və şəxsi otaq nömrəniz (Room ID).",
        ],
      },
      {
        title: "3. Məlumatların istifadə məqsədi",
        paragraphs: [
          "Məlumatlarınız yalnız alınmış məhsulun sizin adınıza düzgün rəsmiləşdirilməsi, ABŞ-da seçilmiş daşıyıcı şirkətə zədəsiz təhvil verilməsi və şəxsi otağınızda vaxtında əks olunması, həmçinin sifarişin statusu barədə bildirişlərin göndərilməsi üçün istifadə edilir.",
        ],
      },
      {
        title: "4. Ödəniş təhlükəsizliyi (Stripe və 3D Secure)",
        paragraphs: [
          "SHOPOHIT.COM bank kartınızın rekvizitlərini saxlamır və onlara çıxışı yoxdur. Bütün ödənişlər ən yüksək təhlükəsizlik standartlarına (PCI-DSS) tam riayət olunmaqla beynəlxalq Stripe ödəniş sistemi vasitəsilə həyata keçirilir. Bundan əlavə, hər bir ödəniş 3D Secure texnologiyası ilə qorunur — bu o deməkdir ki, vəsait silinməzdən əvvəl əməliyyat bankınız tərəfindən göndərilən birdəfəlik SMS-kod və ya mobil bankinq vasitəsilə əlavə yoxlanılır və təsdiqlənir.",
        ],
      },
      {
        title: "5. Məlumatların üçüncü şəxslərlə paylaşılması",
        paragraphs: [
          "Biz şəxsi məlumatlarınızı marketinq məqsədləri üçün üçüncü şəxslərə satmırıq və ötürmürük. Alıcının adı, soyadı və otaq nömrəsi (Room ID) yalnız sizin seçdiyiniz daşıyıcı şirkətə — bilavasitə bağlamanın təhvil verilməsi məqsədilə təqdim olunur.",
        ],
      },
    ],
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
