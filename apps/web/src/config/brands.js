/**
 * Brands & Clients shown in the infinite marquee bar on the homepage.
 *
 * HOW TO ADD A BRAND YOU WORKED WITH (2 easy ways):
 *
 * Option A (No code needed):
 *   Drop the brand's logo image (.png, .svg, .webp, .jpg) into:
 *     apps/web/public/assets/brands/
 *   It will appear automatically in the infinite brand bar!
 *
 * Option B (Add names, custom logos, industry tags, or links here):
 *   Add an object to CLIENT_BRANDS below:
 *   {
 *     name: "Acme Coffee Roasters",
 *     logo: "/assets/brands/acme-coffee.png", // optional — omit for a bold typographic badge
 *     industry: "Food & Beverage",            // optional — plain-English category
 *     href: "/en/work/acme-coffee",           // optional — links to case study or website
 *   }
 *
 * Published portfolio projects from your Staff Dashboard are also included automatically.
 */
export const CLIENT_BRANDS = [
  // Example (uncomment and replace with real brands you worked with):
  // {
  //   name: "Your Client Name",
  //   logo: "/assets/brands/client-logo.png",
  //   industry: "Retail",
  // },
];

/**
 * Shown only while CLIENT_BRANDS and published projects are both empty,
 * so visitors see authentic business categories without invented client claims.
 */
export const INDUSTRY_SHOWCASE = {
  en: [
    { id: "retail", name: "Retail & Boutiques", tag: "Online Stores & Inventory" },
    { id: "clinics", name: "Clinics & Healthcare", tag: "Bookings & Patient Care" },
    { id: "restaurants", name: "Restaurants & Cafés", tag: "Orders & Kitchen Flow" },
    { id: "education", name: "Schools & Academies", tag: "Students & Classes" },
    { id: "real-estate", name: "Real Estate", tag: "Listings & Client Follow-ups" },
    { id: "logistics", name: "Delivery & Logistics", tag: "Live Tracking & Dispatch" },
    { id: "services", name: "Local Service Brands", tag: "Scheduling & Billing" },
    { id: "b2b", name: "Wholesale & Suppliers", tag: "Orders & Stock Control" },
  ],
  ar: [
    { id: "retail", name: "المتاجر والتجزئة", tag: "متاجر إلكترونية ومخزون" },
    { id: "clinics", name: "العيادات والمراكز الطبية", tag: "حجوزات ومتابعة المرضى" },
    { id: "restaurants", name: "المطاعم والكافيهات", tag: "طلبات وتشغيل يومي" },
    { id: "education", name: "الأكاديميات والمدارس", tag: "طلاب وحصص ومتابعة" },
    { id: "real-estate", name: "العقارات", tag: "عرض الوحدات والعملاء" },
    { id: "logistics", name: "الشحن والتوصيل", tag: "تتبع مباشر وإدارة الطلبات" },
    { id: "services", name: "شركات الخدمات", tag: "مواعيد وفواتير بسهولة" },
    { id: "b2b", name: "الموردون وتجارة الجملة", tag: "طلبات وإدارة المخازن" },
  ],
};
