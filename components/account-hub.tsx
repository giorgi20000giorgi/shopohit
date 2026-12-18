"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Check,
  Copy,
  Headset,
  Heart,
  MapPin,
  Package,
  Receipt,
  UserRound,
} from "lucide-react"
import { GoogleMark } from "@/components/brand-marks"
import { ForwarderMark } from "@/components/forwarder-mark"
import { usePublicPrice } from "@/components/price"
import { Input } from "@/components/ui/input"
import { useI18n, usePageTitle } from "@/components/i18n-provider"
import {
  saveAccountForwarder,
  saveAccountPhone,
  type AccountSaveState,
} from "@/lib/account/actions"
import type { AccountForwarder, AccountProfile, AccountViewId } from "@/lib/account/views"
import type { AccountProvider } from "@/lib/auth/customers"
import type { Locale } from "@/lib/i18n"
import type { AccountOrder } from "@/lib/orders/present"
import type { OrderProgress } from "@/lib/orders/status"

const initialSave: AccountSaveState = { ok: false, error: null }

type HubCopy = {
  hello: string
  google: string
  facebook: string
  apple: string
  emailLogin: string
  open: string
  back: string
  ordersTitle: string
  ordersText: string
  forwardersTitle: string
  forwardersText: string
  savedTitle: string
  savedText: string
  paymentsTitle: string
  paymentsText: string
  profileTitle: string
  profileText: string
  helpTitle: string
  helpText: string
  stepStore: string
  stepForwarder: string
  stepDelivered: string
  tracking: string
  trackingEmpty: string
  room: string
  noOrders: string
  chooseForwarder: string
  noForwarder: string
  copyAddress: string
  copied: string
  roomLabel: string
  roomHint: string
  save: string
  saving: string
  saved: string
  roomError: string
  forwarderError: string
  phoneError: string
  authError: string
  savedEmpty: string
  catalog: string
  paymentsEmpty: string
  receipt: string
  phone: string
  phoneHint: string
  name: string
  email: string
  security: string
  securityEmail: string
  securitySocial: string
  reset: string
  helpLead: string
  writeShopper: string
  contactPage: string
  signOut: string
  signingOut: string
}

const copy: Record<Locale, HubCopy> = {
  ka: {
    hello: "გამარჯობა",
    google: "Google",
    facebook: "Facebook",
    apple: "Apple",
    emailLogin: "ელფოსტა",
    open: "გახსნა",
    back: "← ანგარიშზე დაბრუნება",
    ordersTitle: "ჩემი შეკვეთები",
    ordersText: "სტატუსი და თრექინგ კოდი. შეძენილია მაღაზიაში თუ გადამზიდთანაა.",
    forwardersTitle: "გადამზიდის მისამართები",
    forwardersText: "დელავერის მისამართები და პერსონალური ოთახის ნომერი.",
    savedTitle: "შენახული პროდუქტები",
    savedText: "სასურველი ნივთების სია სწრაფი შეკვეთისთვის.",
    paymentsTitle: "გადახდები და ქვითრები",
    paymentsText: "ტრანზაქციების ისტორია და შეკვეთის თანხები.",
    profileTitle: "პირადი მონაცემები",
    profileText: "ტელეფონი, საკონტაქტო ინფორმაცია და უსაფრთხოება.",
    helpTitle: "დახმარება და კონტაქტი",
    helpText: "პირდაპირი კავშირი პერსონალურ შოპერთან.",
    stepStore: "შეძენილია მაღაზიაში",
    stepForwarder: "ჩაბარებულია გადამზიდს",
    stepDelivered: "მიტანილია",
    tracking: "თრექინგ კოდი",
    trackingEmpty: "ჯერ არ არის მინიჭებული",
    room: "ოთახი",
    noOrders: "შეკვეთა ჯერ არ არის.",
    chooseForwarder: "აირჩიე გადამზიდი",
    noForwarder: "გადამზიდის მისამართი ჯერ არ არის.",
    copyAddress: "მისამართის კოპირება",
    copied: "დაკოპირდა",
    roomLabel: "ოთახის ნომერი",
    roomHint: "ეს ნომერი ეწერება ამანათს გადამზიდის საწყობში.",
    save: "შენახვა",
    saving: "ინახება...",
    saved: "შენახულია",
    roomError: "ოთახის ნომერი უნდა იყოს 2–40 სიმბოლო: ასო, ციფრი ან ტირე.",
    forwarderError: "აირჩიე გადამზიდი.",
    phoneError: "ტელეფონის ნომერი შეამოწმე.",
    authError: "შესვლა საჭიროა.",
    savedEmpty: "შენახული პროდუქტი ჯერ არ არის.",
    catalog: "კატალოგის ნახვა",
    paymentsEmpty: "გადახდა ჯერ არ არის.",
    receipt: "ქვითარი",
    phone: "ტელეფონი",
    phoneHint: "ნომერი გამოიყენება შეკვეთის საკონტაქტოდ.",
    name: "სახელი",
    email: "ელფოსტა",
    security: "უსაფრთხოება",
    securityEmail: "პაროლის შეცვლა შეგიძლია აღდგენის ბმულით.",
    securitySocial: "შესვლა ამ პროვაიდერით ხდება. პაროლი აქ არ ინახება.",
    reset: "პაროლის აღდგენა",
    helpLead: "შეკვეთაზე, მისამართზე ან ამანათზე კითხვა პირდაპირ შოპერთან მიდის.",
    writeShopper: "მიწერე შოპერს",
    contactPage: "კონტაქტის გვერდი",
    signOut: "გასვლა",
    signingOut: "გასვლა...",
  },
  en: {
    hello: "Hello",
    google: "Google",
    facebook: "Facebook",
    apple: "Apple",
    emailLogin: "Email",
    open: "Open",
    back: "← Back to account",
    ordersTitle: "My orders",
    ordersText: "Order status — bought in the store or handed to the forwarder — and the tracking code.",
    forwardersTitle: "Forwarder addresses",
    forwardersText: "Delaware addresses and your personal room number.",
    savedTitle: "Saved products",
    savedText: "A wishlist of items you want to order quickly.",
    paymentsTitle: "Payments and receipts",
    paymentsText: "Transaction history and order totals.",
    profileTitle: "Personal details",
    profileText: "Phone number, contact details, and security.",
    helpTitle: "Help and contact",
    helpText: "Direct contact with your personal shopper.",
    stepStore: "Bought in the store",
    stepForwarder: "Handed to the forwarder",
    stepDelivered: "Delivered",
    tracking: "Tracking code",
    trackingEmpty: "Not assigned yet",
    room: "Room",
    noOrders: "No orders yet.",
    chooseForwarder: "Choose a forwarder",
    noForwarder: "No forwarder address yet.",
    copyAddress: "Copy address",
    copied: "Copied",
    roomLabel: "Room number",
    roomHint: "This number is written on the parcel at the forwarder warehouse.",
    save: "Save",
    saving: "Saving...",
    saved: "Saved",
    roomError: "Use 2–40 letters, numbers, or hyphens.",
    forwarderError: "Choose a forwarder.",
    phoneError: "Check the phone number.",
    authError: "Sign in to save this.",
    savedEmpty: "No saved products yet.",
    catalog: "View the catalog",
    paymentsEmpty: "No payments yet.",
    receipt: "Receipt",
    phone: "Phone",
    phoneHint: "This number is used to contact you about an order.",
    name: "Name",
    email: "Email",
    security: "Security",
    securityEmail: "You can change the password with a reset link.",
    securitySocial: "You sign in with this provider. No password is stored here.",
    reset: "Reset password",
    helpLead: "Questions about an order, an address, or a parcel go straight to the shopper.",
    writeShopper: "Write to the shopper",
    contactPage: "Contact page",
    signOut: "Sign out",
    signingOut: "Signing out...",
  },
  uk: {
    hello: "Вітаємо",
    google: "Google",
    facebook: "Facebook",
    apple: "Apple",
    emailLogin: "Електронна пошта",
    open: "Відкрити",
    back: "← Назад до акаунта",
    ordersTitle: "Мої замовлення",
    ordersText: "Статус замовлення — куплено в магазині чи передано перевізнику — і код відстеження.",
    forwardersTitle: "Адреси перевізника",
    forwardersText: "Адреси в Делавері та ваш персональний номер кімнати.",
    savedTitle: "Збережені товари",
    savedText: "Список бажаних речей для швидкого замовлення.",
    paymentsTitle: "Платежі та квитанції",
    paymentsText: "Історія транзакцій і суми замовлень.",
    profileTitle: "Особисті дані",
    profileText: "Номер телефону, контактні дані та безпека.",
    helpTitle: "Допомога і контакт",
    helpText: "Прямий зв’язок з персональним шопером.",
    stepStore: "Куплено в магазині",
    stepForwarder: "Передано перевізнику",
    stepDelivered: "Доставлено",
    tracking: "Код відстеження",
    trackingEmpty: "Ще не призначено",
    room: "Кімната",
    noOrders: "Замовлень ще немає.",
    chooseForwarder: "Оберіть перевізника",
    noForwarder: "Адреси перевізника ще немає.",
    copyAddress: "Скопіювати адресу",
    copied: "Скопійовано",
    roomLabel: "Номер кімнати",
    roomHint: "Цей номер пишуть на посилку на складі перевізника.",
    save: "Зберегти",
    saving: "Збереження...",
    saved: "Збережено",
    roomError: "Потрібно 2–40 літер, цифр або дефісів.",
    forwarderError: "Оберіть перевізника.",
    phoneError: "Перевірте номер телефону.",
    authError: "Увійдіть, щоб зберегти.",
    savedEmpty: "Збережених товарів ще немає.",
    catalog: "До каталогу",
    paymentsEmpty: "Платежів ще немає.",
    receipt: "Квитанція",
    phone: "Телефон",
    phoneHint: "Цей номер використовується для зв’язку щодо замовлення.",
    name: "Ім’я",
    email: "Електронна пошта",
    security: "Безпека",
    securityEmail: "Пароль можна змінити за посиланням для відновлення.",
    securitySocial: "Вхід відбувається через цього провайдера. Пароль тут не зберігається.",
    reset: "Відновити пароль",
    helpLead: "Питання про замовлення, адресу чи посилку йдуть прямо до шопера.",
    writeShopper: "Написати шоперу",
    contactPage: "Сторінка контакту",
    signOut: "Вийти",
    signingOut: "Вихід...",
  },
  uz: {
    hello: "Salom",
    google: "Google",
    facebook: "Facebook",
    apple: "Apple",
    emailLogin: "Elektron pochta",
    open: "Ochish",
    back: "← Hisobga qaytish",
    ordersTitle: "Buyurtmalarim",
    ordersText: "Buyurtma holati — do‘konda sotib olingan yoki tashuvchiga topshirilgan — va kuzatuv kodi.",
    forwardersTitle: "Tashuvchi manzillari",
    forwardersText: "Delaver manzillari va shaxsiy xona raqamingiz.",
    savedTitle: "Saqlangan mahsulotlar",
    savedText: "Tez buyurtma uchun yoqqan narsalar ro‘yxati.",
    paymentsTitle: "To‘lovlar va cheklar",
    paymentsText: "Tranzaksiyalar tarixi va buyurtma summalari.",
    profileTitle: "Shaxsiy ma’lumotlar",
    profileText: "Telefon raqami, aloqa ma’lumoti va xavfsizlik.",
    helpTitle: "Yordam va aloqa",
    helpText: "Shaxsiy shopper bilan to‘g‘ridan-to‘g‘ri aloqa.",
    stepStore: "Do‘konda sotib olindi",
    stepForwarder: "Tashuvchiga topshirildi",
    stepDelivered: "Yetkazildi",
    tracking: "Kuzatuv kodi",
    trackingEmpty: "Hali berilmagan",
    room: "Xona",
    noOrders: "Hali buyurtma yo‘q.",
    chooseForwarder: "Tashuvchini tanlang",
    noForwarder: "Tashuvchi manzili hali yo‘q.",
    copyAddress: "Manzilni nusxalash",
    copied: "Nusxalandi",
    roomLabel: "Xona raqami",
    roomHint: "Bu raqam tashuvchi omborida posilkaga yoziladi.",
    save: "Saqlash",
    saving: "Saqlanmoqda...",
    saved: "Saqlandi",
    roomError: "2–40 ta harf, raqam yoki chiziqcha kerak.",
    forwarderError: "Tashuvchini tanlang.",
    phoneError: "Telefon raqamini tekshiring.",
    authError: "Saqlash uchun kiring.",
    savedEmpty: "Saqlangan mahsulot hali yo‘q.",
    catalog: "Katalogni ko‘rish",
    paymentsEmpty: "Hali to‘lov yo‘q.",
    receipt: "Chek",
    phone: "Telefon",
    phoneHint: "Bu raqam buyurtma bo‘yicha bog‘lanish uchun ishlatiladi.",
    name: "Ism",
    email: "Elektron pochta",
    security: "Xavfsizlik",
    securityEmail: "Parolni tiklash havolasi orqali o‘zgartirish mumkin.",
    securitySocial: "Kirish shu provayder orqali bo‘ladi. Parol bu yerda saqlanmaydi.",
    reset: "Parolni tiklash",
    helpLead: "Buyurtma, manzil yoki posilka haqidagi savol to‘g‘ridan-to‘g‘ri shopperga boradi.",
    writeShopper: "Shopperga yozish",
    contactPage: "Aloqa sahifasi",
    signOut: "Chiqish",
    signingOut: "Chiqilmoqda...",
  },
  hy: {
    hello: "Բարև",
    google: "Google",
    facebook: "Facebook",
    apple: "Apple",
    emailLogin: "Էլ․ փոստ",
    open: "Բացել",
    back: "← Վերադառնալ հաշիվ",
    ordersTitle: "Իմ պատվերները",
    ordersText: "Պատվերի կարգավիճակ՝ գնված է խանութում, թե հանձնված է փոխադրողին, և հետևման կոդ։",
    forwardersTitle: "Փոխադրողի հասցեներ",
    forwardersText: "Դելավերի հասցեներ և ձեր անձնական սենյակի համարը։",
    savedTitle: "Պահված ապրանքներ",
    savedText: "Ցանկալի իրերի ցանկ արագ պատվերի համար։",
    paymentsTitle: "Վճարումներ և անդորրագրեր",
    paymentsText: "Գործարքների պատմություն և պատվերի գումարներ։",
    profileTitle: "Անձնական տվյալներ",
    profileText: "Հեռախոսահամար, կոնտակտային տվյալներ և անվտանգություն։",
    helpTitle: "Օգնություն և կապ",
    helpText: "Ուղիղ կապ անձնական շոփերի հետ։",
    stepStore: "Գնված է խանութում",
    stepForwarder: "Հանձնված է փոխադրողին",
    stepDelivered: "Առաքված է",
    tracking: "Հետևման կոդ",
    trackingEmpty: "Դեռ նշանակված չէ",
    room: "Սենյակ",
    noOrders: "Պատվեր դեռ չկա։",
    chooseForwarder: "Ընտրեք փոխադրողին",
    noForwarder: "Փոխադրողի հասցե դեռ չկա։",
    copyAddress: "Պատճենել հասցեն",
    copied: "Պատճենված է",
    roomLabel: "Սենյակի համար",
    roomHint: "Այս համարը գրվում է ծանրոցի վրա փոխադրողի պահեստում։",
    save: "Պահել",
    saving: "Պահվում է...",
    saved: "Պահված է",
    roomError: "Պետք է 2–40 տառ, թիվ կամ գծիկ։",
    forwarderError: "Ընտրեք փոխադրողին։",
    phoneError: "Ստուգեք հեռախոսահամարը։",
    authError: "Պահելու համար մուտք գործեք։",
    savedEmpty: "Պահված ապրանք դեռ չկա։",
    catalog: "Դիտել կատալոգը",
    paymentsEmpty: "Վճարում դեռ չկա։",
    receipt: "Անդորրագիր",
    phone: "Հեռախոս",
    phoneHint: "Այս համարը օգտագործվում է պատվերի վերաբերյալ կապի համար։",
    name: "Անուն",
    email: "Էլ․ փոստ",
    security: "Անվտանգություն",
    securityEmail: "Գաղտնաբառը կարող եք փոխել վերականգնման հղումով։",
    securitySocial: "Մուտքը կատարվում է այս մատակարարով։ Գաղտնաբառն այստեղ չի պահվում։",
    reset: "Վերականգնել գաղտնաբառը",
    helpLead: "Պատվերի, հասցեի կամ ծանրոցի հարցը գնում է ուղիղ շոփերին։",
    writeShopper: "Գրել շոփերին",
    contactPage: "Կապի էջ",
    signOut: "Դուրս գալ",
    signingOut: "Դուրս է գալիս...",
  },
  az: {
    hello: "Salam",
    google: "Google",
    facebook: "Facebook",
    apple: "Apple",
    emailLogin: "E-poçt",
    open: "Aç",
    back: "← Hesaba qayıt",
    ordersTitle: "Sifarişlərim",
    ordersText: "Sifariş statusu — mağazada alınıb, yoxsa daşıyıcıya təhvil verilib — və izləmə kodu.",
    forwardersTitle: "Daşıyıcı ünvanları",
    forwardersText: "Delaver ünvanları və şəxsi otaq nömrəniz.",
    savedTitle: "Saxlanmış məhsullar",
    savedText: "Sürətli sifariş üçün istədiyiniz əşyaların siyahısı.",
    paymentsTitle: "Ödənişlər və qəbzlər",
    paymentsText: "Əməliyyat tarixçəsi və sifariş məbləğləri.",
    profileTitle: "Şəxsi məlumatlar",
    profileText: "Telefon nömrəsi, əlaqə məlumatı və təhlükəsizlik.",
    helpTitle: "Kömək və əlaqə",
    helpText: "Şəxsi shopper ilə birbaşa əlaqə.",
    stepStore: "Mağazada alınıb",
    stepForwarder: "Daşıyıcıya təhvil verilib",
    stepDelivered: "Çatdırılıb",
    tracking: "İzləmə kodu",
    trackingEmpty: "Hələ təyin olunmayıb",
    room: "Otaq",
    noOrders: "Hələ sifariş yoxdur.",
    chooseForwarder: "Daşıyıcı seçin",
    noForwarder: "Daşıyıcı ünvanı hələ yoxdur.",
    copyAddress: "Ünvanı kopyala",
    copied: "Kopyalandı",
    roomLabel: "Otaq nömrəsi",
    roomHint: "Bu nömrə daşıyıcı anbarında bağlamanın üzərinə yazılır.",
    save: "Saxla",
    saving: "Saxlanılır...",
    saved: "Saxlanıldı",
    roomError: "2–40 hərf, rəqəm və ya defis lazımdır.",
    forwarderError: "Daşıyıcı seçin.",
    phoneError: "Telefon nömrəsini yoxlayın.",
    authError: "Saxlamaq üçün daxil olun.",
    savedEmpty: "Saxlanmış məhsul hələ yoxdur.",
    catalog: "Kataloqa bax",
    paymentsEmpty: "Hələ ödəniş yoxdur.",
    receipt: "Qəbz",
    phone: "Telefon",
    phoneHint: "Bu nömrə sifariş barədə əlaqə üçün istifadə olunur.",
    name: "Ad",
    email: "E-poçt",
    security: "Təhlükəsizlik",
    securityEmail: "Şifrəni bərpa linki ilə dəyişə bilərsiniz.",
    securitySocial: "Giriş bu provayderlə olur. Şifrə burada saxlanılmır.",
    reset: "Şifrəni bərpa et",
    helpLead: "Sifariş, ünvan və ya bağlama sualı birbaşa shopperə gedir.",
    writeShopper: "Shopperə yaz",
    contactPage: "Əlaqə səhifəsi",
    signOut: "Çıxış",
    signingOut: "Çıxılır...",
  },
}

const cards: {
  id: AccountViewId
  title: keyof HubCopy
  text: keyof HubCopy
  icon: typeof Package
  tone: string
}[] = [
  { id: "orders", title: "ordersTitle", text: "ordersText", icon: Package, tone: "bg-sky-50 text-sky-700" },
  { id: "forwarders", title: "forwardersTitle", text: "forwardersText", icon: MapPin, tone: "bg-amber-50 text-amber-700" },
  { id: "saved", title: "savedTitle", text: "savedText", icon: Heart, tone: "bg-rose-50 text-rose-700" },
  { id: "payments", title: "paymentsTitle", text: "paymentsText", icon: Receipt, tone: "bg-emerald-50 text-emerald-700" },
  { id: "profile", title: "profileTitle", text: "profileText", icon: UserRound, tone: "bg-neutral-100 text-neutral-700" },
  { id: "help", title: "helpTitle", text: "helpText", icon: Headset, tone: "bg-violet-50 text-violet-700" },
]

export function AccountHub({
  user,
  orders,
  profile,
  forwarders,
  view,
  signingOut,
  onSignOut,
}: {
  user: { name: string; email: string; image: string; provider: AccountProvider | "" }
  orders: AccountOrder[]
  profile: AccountProfile
  forwarders: AccountForwarder[]
  view: AccountViewId | ""
  signingOut: boolean
  onSignOut: () => void
}) {
  const { t, locale } = useI18n()
  const text = copy[locale]
  const router = useRouter()
  usePageTitle(view ? text[cards.find((card) => card.id === view)?.title ?? "ordersTitle"] : t.account.title)
  const label = user.name || user.email || t.account.title

  function open(next: AccountViewId) {
    router.push(`/account?view=${next}`)
  }

  function back() {
    router.push("/account")
  }

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      {view ? (
        <section>
          <button
            type="button"
            onClick={back}
            className="text-sm font-medium text-neutral-600 hover:text-neutral-950"
          >
            {text.back}
          </button>
          <div className="mt-5">
            {view === "orders" ? <OrdersSection orders={orders} text={text} locale={locale} /> : null}
            {view === "forwarders" ? (
              <ForwardersSection profile={profile} forwarders={forwarders} orders={orders} text={text} />
            ) : null}
            {view === "saved" ? <SavedSection text={text} /> : null}
            {view === "payments" ? <PaymentsSection orders={orders} text={text} locale={locale} /> : null}
            {view === "profile" ? <ProfileSection user={user} profile={profile} text={text} /> : null}
            {view === "help" ? <HelpSection text={text} /> : null}
          </div>
        </section>
      ) : (
        <>
          <header className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white px-4 py-4 sm:px-5">
            <Avatar name={label} image={user.image} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-neutral-500">{text.hello}</p>
              <h1 className="truncate text-lg font-semibold tracking-tight">{label}</h1>
              {user.email ? <p className="truncate text-sm text-neutral-500">{user.email}</p> : null}
            </div>
            <ProviderBadge provider={user.provider} text={text} />
          </header>

          <div className="mt-5 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const Icon = card.icon
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => open(card.id)}
                  className="flex h-full min-h-44 flex-col justify-between rounded-xl border border-gray-200 bg-white p-6 text-left transition hover:border-gray-300 hover:shadow-md"
                >
                  <span className="flex items-start gap-4">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${card.tone}`}>
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base font-semibold tracking-tight">{text[card.title]}</span>
                      <span className="mt-1 line-clamp-2 text-sm leading-6 text-neutral-500">{text[card.text]}</span>
                    </span>
                  </span>
                  <span className="mt-5 text-sm font-medium text-neutral-700">{text.open}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="h-11 min-w-40 rounded-xl border border-gray-200 bg-white px-6 text-sm font-medium hover:border-gray-300 hover:bg-neutral-50 disabled:opacity-60"
            >
              {signingOut ? text.signingOut : text.signOut}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function OrdersSection({
  orders,
  text,
  locale,
}: {
  orders: AccountOrder[]
  text: HubCopy
  locale: string
}) {
  const { t } = useI18n()
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{text.ordersTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">{text.ordersText}</p>
      {orders.length === 0 ? (
        <p className="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-sm text-neutral-500">{text.noOrders}</p>
      ) : (
        <ul className="mt-6 grid gap-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{order.id}</p>
                  <p className="mt-1 text-sm text-neutral-500">
                    {orderDate(order.createdAt, locale)}
                    {order.roomId ? ` · ${text.room} ${order.roomId}` : ""}
                    {order.dropoffName ? ` · ${order.dropoffName}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium">
                  {statusLabel(order.progress, t.account)}
                </span>
              </div>
              <StatusBar progress={order.progress} text={text} />
              <label className="mt-5 grid gap-1.5 text-sm">
                <span className="font-medium">{text.tracking}</span>
                <Input
                  readOnly
                  value={text.trackingEmpty}
                  className="h-11 bg-neutral-50 text-neutral-500"
                />
              </label>
              {order.lines.length > 0 ? (
                <ul className="mt-4 grid gap-1 text-sm">
                  {order.lines.map((line, index) => (
                    <li key={`${order.id}-${index}`}>
                      {line.brand} {line.name}
                      {line.optionLabel ? ` · ${line.optionLabel}` : ""}
                      {line.color ? ` · ${line.color}` : ""} × {line.qty}
                    </li>
                  ))}
                </ul>
              ) : null}
              {order.deliveryPhoto ? (
                <a href={order.deliveryPhoto} target="_blank" rel="noreferrer" className="mt-4 block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={order.deliveryPhoto} alt={t.account.deliveryPhoto} className="h-36 w-full rounded-xl object-cover" />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StatusBar({ progress, text }: { progress: OrderProgress; text: HubCopy }) {
  const current = progress === "delivered" ? 2 : progress === "in_transit" ? 1 : 0
  const steps = [text.stepStore, text.stepForwarder, text.stepDelivered]
  return (
    <ol className="mt-5 grid grid-cols-3 gap-2">
      {steps.map((step, index) => {
        const done = index <= current
        return (
          <li key={step} className="min-w-0">
            <span className={`block h-1.5 rounded-full ${done ? "bg-neutral-950" : "bg-neutral-200"}`} />
            <span className={`mt-2 block text-xs leading-4 ${done ? "font-medium text-neutral-950" : "text-neutral-400"}`}>
              {step}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function ForwardersSection({
  profile,
  forwarders,
  orders,
  text,
}: {
  profile: AccountProfile
  forwarders: AccountForwarder[]
  orders: AccountOrder[]
  text: HubCopy
}) {
  const latest = orders[0]
  const [forwarderId, setForwarderId] = useState(
    profile.forwarderId || latest?.dropoffId || forwarders[0]?.id || "",
  )
  const [copied, setCopied] = useState("")
  const [state, formAction, pending] = useActionState(saveAccountForwarder, initialSave)
  const selected = forwarders.find((item) => item.id === forwarderId) ?? null
  const roomDefault = profile.roomId || latest?.roomId || ""
  const message =
    state.error === "room"
      ? text.roomError
      : state.error === "forwarder"
        ? text.forwarderError
        : state.error === "auth"
          ? text.authError
          : null

  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address)
      setCopied(address)
    } catch {
      setCopied("")
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{text.forwardersTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">{text.forwardersText}</p>
      {forwarders.length === 0 ? (
        <p className="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-sm text-neutral-500">{text.noForwarder}</p>
      ) : (
        <form action={formAction} className="mt-6 grid gap-4">
          <input type="hidden" name="forwarderId" value={forwarderId} />
          <p className="text-sm font-medium">{text.chooseForwarder}</p>
          <div className="grid gap-3">
            {forwarders.map((forwarder) => {
              const active = forwarder.id === forwarderId
              return (
                <div
                  key={forwarder.id}
                  className={`rounded-xl border bg-white p-5 transition ${
                    active ? "border-neutral-950" : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <button type="button" onClick={() => setForwarderId(forwarder.id)} className="w-full text-left">
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <ForwarderMark name={forwarder.name} />
                        <span className="font-semibold">{forwarder.name}</span>
                      </span>
                      {active ? <Check className="size-4" /> : null}
                    </span>
                    <span className="mt-2 block text-sm leading-6 text-neutral-500">{forwarder.address}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyAddress(forwarder.address)}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 hover:text-neutral-950"
                  >
                    <Copy className="size-3.5" />
                    {copied === forwarder.address ? text.copied : text.copyAddress}
                  </button>
                </div>
              )
            })}
          </div>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">{text.roomLabel}</span>
            <Input
              name="roomId"
              defaultValue={roomDefault}
              placeholder="GM12345"
              autoComplete="off"
              required
              minLength={2}
              maxLength={40}
              className="h-11"
            />
            <span className="text-neutral-500">{text.roomHint}</span>
          </label>
          {message ? <p className="text-sm text-red-600">{message}</p> : null}
          {state.ok ? <p className="text-sm text-neutral-600">{text.saved}</p> : null}
          <button
            type="submit"
            disabled={pending || !forwarderId}
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 sm:w-auto sm:px-6"
          >
            {pending ? text.saving : text.save}
          </button>
        </form>
      )}
    </div>
  )
}

function SavedSection({ text }: { text: HubCopy }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{text.savedTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">{text.savedText}</p>
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <p className="text-sm text-neutral-500">{text.savedEmpty}</p>
        <Link href="/catalog" className="mt-4 inline-flex text-sm font-medium underline underline-offset-4">
          {text.catalog}
        </Link>
      </div>
    </div>
  )
}

function PaymentsSection({
  orders,
  text,
  locale,
}: {
  orders: AccountOrder[]
  text: HubCopy
  locale: string
}) {
  const { t } = useI18n()
  const { format } = usePublicPrice()
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{text.paymentsTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">{text.paymentsText}</p>
      {orders.length === 0 ? (
        <p className="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-sm text-neutral-500">{text.paymentsEmpty}</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {orders.map((order) => (
            <li key={order.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-neutral-500">{text.receipt}</p>
                  <p className="font-semibold">{order.id}</p>
                  <p className="mt-1 text-sm text-neutral-500">{orderDate(order.createdAt, locale)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{format(order.total)}</p>
                  <p className="mt-1 text-xs text-neutral-500">{statusLabel(order.progress, t.account)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ProfileSection({
  user,
  profile,
  text,
}: {
  user: { name: string; email: string; provider: AccountProvider | "" }
  profile: AccountProfile
  text: HubCopy
}) {
  const [state, formAction, pending] = useActionState(saveAccountPhone, initialSave)
  const message =
    state.error === "phone" ? text.phoneError : state.error === "auth" ? text.authError : null

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{text.profileTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">{text.profileText}</p>
      <div className="mt-6 grid gap-4">
        <dl className="grid gap-3 rounded-xl border border-gray-200 bg-white p-6 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500">{text.name}</dt>
            <dd className="truncate font-medium">{user.name || "—"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500">{text.email}</dt>
            <dd className="truncate font-medium">{user.email || "—"}</dd>
          </div>
        </dl>
        <form action={formAction} className="grid gap-3 rounded-xl border border-gray-200 bg-white p-6">
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">{text.phone}</span>
            <Input name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" required className="h-11" />
            <span className="text-neutral-500">{text.phoneHint}</span>
          </label>
          {message ? <p className="text-sm text-red-600">{message}</p> : null}
          {state.ok ? <p className="text-sm text-neutral-600">{text.saved}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="h-11 rounded-xl bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 sm:w-auto sm:px-6"
          >
            {pending ? text.saving : text.save}
          </button>
        </form>
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-sm font-semibold">{text.security}</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-500">
            {user.provider === "email" ? text.securityEmail : text.securitySocial}
          </p>
          {user.provider === "email" ? (
            <Link href="/account/reset" className="mt-3 inline-flex text-sm font-medium underline underline-offset-4">
              {text.reset}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function HelpSection({ text }: { text: HubCopy }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{text.helpTitle}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500">{text.helpLead}</p>
      <div className="mt-6 grid gap-3">
        <a
          href="mailto:support@shopohit.com"
          className="rounded-xl border border-gray-200 bg-white p-6 transition hover:border-gray-300 hover:shadow-md"
        >
          <p className="font-semibold">{text.writeShopper}</p>
          <p className="mt-1 text-sm text-neutral-500">support@shopohit.com</p>
        </a>
        <Link
          href="/contact"
          className="rounded-xl border border-gray-200 bg-white p-6 transition hover:border-gray-300 hover:shadow-md"
        >
          <p className="font-semibold">{text.contactPage}</p>
          <p className="mt-1 text-sm text-neutral-500">shopohit.com/contact</p>
        </Link>
      </div>
    </div>
  )
}

function ProviderBadge({ provider, text }: { provider: AccountProvider | ""; text: HubCopy }) {
  if (!provider) return null
  const label =
    provider === "google"
      ? text.google
      : provider === "facebook"
        ? text.facebook
        : provider === "apple"
          ? text.apple
          : text.emailLogin
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium">
      {provider === "google" ? (
        <span className="grid size-3.5 place-items-center">
          <GoogleMark />
        </span>
      ) : null}
      {label}
    </span>
  )
}

function Avatar({ name, image }: { name: string; image: string }) {
  if (image.startsWith("https://")) {
    return (
      // OAuth avatar hosts are not on the image optimizer allowlist.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" referrerPolicy="no-referrer" className="size-12 rounded-full object-cover" />
    )
  }
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-neutral-950 text-base font-semibold text-white">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  )
}

const localeTag: Record<string, string> = {
  ka: "ka-GE",
  en: "en-US",
  uk: "uk-UA",
  uz: "uz-UZ",
  hy: "hy-AM",
  az: "az-AZ",
}

function orderDate(value: string, locale: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat(localeTag[locale] ?? "en-US", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

function statusLabel(
  progress: OrderProgress,
  labels: { statusPaid: string; statusProcessing: string; statusTransit: string; statusDelivered: string },
) {
  if (progress === "processing") return labels.statusProcessing
  if (progress === "in_transit") return labels.statusTransit
  if (progress === "delivered") return labels.statusDelivered
  return labels.statusPaid
}
