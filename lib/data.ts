import type { BlogPost, Category } from "@/lib/types"

function img(id: string) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=80`
}

export const categories: Category[] = [
  {
    slug: "shoes",
    name: "ფეხსაცმელი",
    showInBrandMenu: true,
    image: img("1549298916-b41d501d3772"),
    subcategories: [
      { slug: "mens", name: "მამაკაცის" },
      { slug: "womens", name: "ქალის" },
      { slug: "kids", name: "საბავშვო" },
      { slug: "unisex", name: "უნისექსი" },
    ],
    brands: [
      { slug: "nike", name: "Nike" },
      { slug: "adidas", name: "Adidas" },
      { slug: "new-balance", name: "New Balance" },
    ],
  },
  {
    slug: "clothing",
    name: "ტანსაცმელი",
    showInBrandMenu: true,
    image: img("1445205170230-053b83016050"),
    subcategories: [
      { slug: "tshirts", name: "მაისურები" },
      { slug: "pants", name: "შარვლები" },
      { slug: "hoodies", name: "ჰუდები" },
      { slug: "jackets", name: "ქურთუკები" },
    ],
    brands: [
      { slug: "nike", name: "Nike" },
      { slug: "adidas", name: "Adidas" },
      { slug: "levis", name: "Levi's" },
    ],
  },
  {
    slug: "tech",
    name: "ტექნიკა",
    showInBrandMenu: true,
    image: img("1510557880182-3d4d3cba35a5"),
    subcategories: [
      { slug: "laptops", name: "ლეპტოპები" },
      { slug: "phones", name: "ტელეფონები" },
      { slug: "headphones", name: "ყურსასმენები" },
      { slug: "consoles", name: "კონსოლები" },
      { slug: "cameras", name: "ფოტოაპარატები" },
    ],
    brands: [
      { slug: "apple", name: "Apple" },
      { slug: "sony", name: "Sony" },
      { slug: "playstation", name: "PlayStation" },
    ],
  },
  {
    slug: "bags",
    name: "ჩანთები და აქსესუარები",
    showInBrandMenu: true,
    image: img("1548036328-c9fa89d128fa"),
    subcategories: [
      { slug: "bags", name: "ჩანთები" },
      { slug: "wallets", name: "საფულეები" },
      { slug: "sunglasses", name: "მზის სათვალეები" },
    ],
    brands: [
      { slug: "coach", name: "Coach" },
      { slug: "michael-kors", name: "Michael Kors" },
      { slug: "ray-ban", name: "Ray-Ban" },
    ],
  },
  {
    slug: "watches",
    name: "საათები",
    showInBrandMenu: true,
    image: img("1523275335684-37898b6baf30"),
    subcategories: [
      { slug: "classic", name: "კლასიკური" },
      { slug: "smart", name: "სმარტ საათები" },
    ],
    brands: [
      { slug: "tissot", name: "Tissot" },
      { slug: "apple", name: "Apple" },
      { slug: "seiko", name: "Seiko" },
    ],
  },
  {
    slug: "beauty",
    name: "პარფიუმერია და თავის მოვლა",
    brandMenuLabel: "პარფიუმერია",
    showInBrandMenu: true,
    image: img("1541643600914-78b084683601"),
    subcategories: [
      { slug: "perfume", name: "სუნამოები" },
      { slug: "skincare", name: "კოსმეტიკა" },
      { slug: "makeup", name: "მაკიაჟი" },
      { slug: "haircare", name: "თავის მოვლა" },
      { slug: "vitamins", name: "ვიტამინები მინერალები პროტეინები" },
    ],
    brands: [
      { slug: "dior", name: "Dior" },
      { slug: "chanel", name: "Chanel" },
      { slug: "tom-ford", name: "Tom Ford" },
    ],
  },
  {
    slug: "kids",
    name: "საბავშვო",
    showInBrandMenu: false,
    image: img("1515488042361-ee00e0ddd4e4"),
    subcategories: [
      { slug: "clothing", name: "ტანსაცმელი" },
      { slug: "shoes", name: "ფეხსაცმელი" },
      { slug: "toys", name: "სათამაშოები" },
    ],
    brands: [],
  },
]

export const posts: BlogPost[] = [
  {
    slug: "rogor-sheukvetot-amerikidan",
    title: "როგორ შევუკვეთოთ პროდუქტი ამერიკიდან",
    excerpt: "აირჩიეთ გადამზიდი აშშ-ში, დაადასტურეთ მისამართი და ჩვენ ამანათს იქ მივიტანთ.",
    date: "18 ნოემბერი, 2026",
    image: img("1441986300917-64674bd600d8"),
    paragraphs: [
      "SHOPOHIT.COM-ზე შეკვეთა იწყება კატალოგიდან. ირჩევთ ფერს, ზომას ან მეხსიერებას და ამატებთ კალათაში.",
      "გადახდის შემდეგ ამანათი უფასოდ მიდის იმ გადამზიდამდე, რომელიც თქვენ მიუთითეთ აშშ-ში. ეს შეიძლება იყოს ნებისმიერი სერვისი, რომელსაც უკვე იყენებთ.",
      "ჩაბარების შემდეგ იღებთ დადასტურებას. იქიდან პროდუქტი უკვე თქვენი გადამზიდის წესებით მოდის საქართველოში.",
    ],
  },
  {
    slug: "sezonis-gidi-2026",
    title: "2026 წლის სეზონის მოკლე გიდი",
    excerpt: "ფეხსაცმელი, ტანსაცმელი და აქსესუარები, რომლებიც ამ სეზონზე ყველაზე ხშირად კითხულობენ.",
    date: "2 ნოემბერი, 2026",
    image: img("1483985988355-763728e1935b"),
    paragraphs: [
      "სეზონის ბირთვი კვლავ სუფთა სილუეტებია: თეთრი და შავი სპორტული ფეხსაცმელი, სწორი ჯინსი და მსუბუქი ქურთუკი.",
      "აქსესუარებში გამოირჩევა ტყავის ჩანთა და კლასიკური საათი. თუ ერთ ნივთს ამატებთ, უკეთესია ნეიტრალური ფერი, რომელიც დანარჩენ კაბას ერგება.",
      "ტექნიკაში მოთხოვნა სტაბილურია ტელეფონებსა და ყურსასმენებზე. ფასდაკლებულ მოდელებს აქციების გვერდზე ვაგროვებთ.",
    ],
  },
  {
    slug: "originalis-shemowmeba",
    title: "როგორ ვამოწმებთ ორიგინალს",
    excerpt: "ყოველი პარტია ამერიკის ოფიციალური მაღაზიებიდან მოდის და იგზავნება დალუქული.",
    date: "20 ოქტომბერი, 2026",
    image: img("1468495244123-6c6c332eeece"),
    paragraphs: [
      "პროდუქტს ვიღებთ ბრენდის ოფიციალური ან ავტორიზებული ამერიკული მაღაზიიდან. მეორად ბაზარზე არ ვყიდულობთ.",
      "ფეხსაცმელსა და ტანსაცმელს ვამოწმებთ ქარხნულ მარკირებაზე, ტექნიკას — დალუქულ კომპლექტაციაზე, სუნამოს — ფლაკონისა და ყუთის კოდებზე.",
      "თუ ნივთი არ ემთხვევა აღწერას, შეკვეთა ჩერდება ჩაბარებამდე. ამიტომ ვწერთ, რომ ჩაბარება გარანტირებულია.",
    ],
  },
]

export const heroSlides = [
  {
    id: "originals",
    image: img("1441986300917-64674bd600d8"),
    kicker: "ამერიკიდან, ორიგინალი",
    title: "ბრენდები, რომლებსაც ენდობით, ერთ მაღაზიაში",
    subtitle: "Nike, Apple, Coach, Tissot და Dior — გამჭვირვალე ფასით დოლარში.",
    href: "/catalog",
  },
  {
    id: "tech",
    image: img("1468495244123-6c6c332eeece"),
    kicker: "ტექნიკა",
    title: "ტელეფონები, ლეპტოპები და კონსოლები",
    subtitle: "Apple, Sony და PlayStation ოფიციალური ამერიკული კომპლექტაციით.",
    href: "/catalog?category=tech",
  },
  {
    id: "sale",
    image: img("1483985988355-763728e1935b"),
    kicker: "ამ კვირის არჩევანი",
    title: "შერჩეული მოდელები სეზონურ ფასად",
    subtitle: "ფასდაკლება რჩეულ ფეხსაცმელზე, ტანსაცმელსა და აქსესუარებზე.",
    href: "/sales",
  },
]
