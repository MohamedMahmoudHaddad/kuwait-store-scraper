import { getDb } from "../api/queries/connection";
import { categories, kuwaitAreas } from "./schema";

async function seed() {
  const db = getDb();
  console.log("🌱 Seeding Kuwait data...\n");

  // ============ SEED CATEGORIES ============
  const cats = [
    { nameAr: "ملابس", nameEn: "Clothing", slug: "clothing", description: "ملابس رجالية ونسائية وأطفال" },
    { nameAr: "عبايات", nameEn: "Abayas", slug: "abayas", description: "عبايات وملابس تقليدية" },
    { nameAr: "عطور", nameEn: "Perfumes", slug: "perfumes", description: "عطور و بخور" },
    { nameAr: "أحذية", nameEn: "Shoes", slug: "shoes", description: "أحذية رجالية ونسائية وأطفال" },
    { nameAr: "إكسسوارات", nameEn: "Accessories", slug: "accessories", description: "إكسسوارات ومجوهرات" },
    { nameAr: "أثاث", nameEn: "Furniture", slug: "furniture", description: "أثاث منزلي ومكتبي" },
    { nameAr: "مطاعم", nameEn: "Restaurants", slug: "restaurants", description: "مطاعم وكافيهات" },
    { nameAr: "حلويات", nameEn: "Sweets", slug: "sweets", description: "حلويات وكيك" },
    { nameAr: "إلكترونيات", nameEn: "Electronics", slug: "electronics", description: "أجهزة إلكترونية" },
    { nameAr: "هواتف", nameEn: "Mobile Phones", slug: "mobile-phones", description: "هواتف واكسسوارات" },
    { nameAr: "مكياج", nameEn: "Cosmetics", slug: "cosmetics", description: "مكياج وعناية بالبشرة" },
    { nameAr: "حقائب", nameEn: "Bags", slug: "bags", description: "حقائب وشنط" },
    { nameAr: "ساعات", nameEn: "Watches", slug: "watches", description: "ساعات رجالية ونسائية" },
    { nameAr: "رياضة", nameEn: "Sports", slug: "sports", description: "معدات رياضية" },
    { nameAr: "ألعاب", nameEn: "Toys", slug: "toys", description: "ألعاب أطفال" },
    { nameAr: "كتب", nameEn: "Books", slug: "books", description: "كتب ومكتبات" },
    { nameAr: "زهور", nameEn: "Flowers", slug: "flowers", description: "زهور وهدايا" },
    { nameAr: "نظارات", nameEn: "Eyewear", slug: "eyewear", description: "نظارات طبية وشمسية" },
    { nameAr: "خدمات", nameEn: "Services", slug: "services", description: "خدمات متنوعة" },
    { nameAr: "تصوير", nameEn: "Photography", slug: "photography", description: "تصوير فوتوغرافي" },
    { nameAr: "ديكور", nameEn: "Decor", slug: "decor", description: "ديكورات داخلية" },
    { nameAr: "مجوهرات", nameEn: "Jewelry", slug: "jewelry", description: "ذهب ومجوهرات" },
    { nameAr: "مستلزمات أطفال", nameEn: "Baby Supplies", slug: "baby-supplies", description: "مستلزمات أطفال" },
    { nameAr: "صحة وجمال", nameEn: "Health & Beauty", slug: "health-beauty", description: "صحة وجمال" },
    { nameAr: "قرطاسية", nameEn: "Stationery", slug: "stationery", description: "قرطاسية ومكتبات" },
    { nameAr: "أدوات منزلية", nameEn: "Home Tools", slug: "home-tools", description: "أدوات منزلية" },
    { nameAr: "سيارات", nameEn: "Automotive", slug: "automotive", description: "اكسسوارات سيارات" },
    { nameAr: "حرف يدوية", nameEn: "Handcrafts", slug: "handcrafts", description: "حرف يدوية وفنية" },
    { nameAr: "تجارة إلكترونية", nameEn: "E-commerce", slug: "ecommerce", description: "متاجر إلكترونية" },
    { nameAr: "أخرى", nameEn: "Other", slug: "other", description: "فئات أخرى" },
  ];

  for (const cat of cats) {
    try {
      await db.insert(categories).values(cat);
      console.log(`  ✅ Category: ${cat.nameAr}`);
    } catch (e) {
      console.log(`  ⚠️ Category ${cat.nameAr} may already exist`);
    }
  }

  // ============ SEED KUWAIT AREAS ============
  const areas = [
    // Governorate: Capital (العاصمة)
    { nameAr: "الشويخ", nameEn: "Shuwaikh", governorate: "العاصمة", latitude: "29.3281", longitude: "47.9503" },
    { nameAr: "شرق", nameEn: "Sharq", governorate: "العاصمة", latitude: "29.3759", longitude: "47.9774" },
    { nameAr: "المرقاب", nameEn: "Mirqab", governorate: "العاصمة", latitude: "29.3697", longitude: "47.9914" },
    { nameAr: "الصوابر", nameEn: "Sawabir", governorate: "العاصمة", latitude: "29.3817", longitude: "47.9833" },
    { nameAr: "الدعية", nameEn: "Da'iya", governorate: "العاصمة", latitude: "29.3942", longitude: "48.0008" },
    { nameAr: "السالمية", nameEn: "Salmiya", governorate: "حولي", latitude: "29.3334", longitude: "48.0721" },
    { nameAr: "حولي", nameEn: "Hawalli", governorate: "حولي", latitude: "29.3375", longitude: "48.0237" },
    { nameAr: "الرميثية", nameEn: "Rumaithiya", governorate: "حولي", latitude: "29.3219", longitude: "48.0742" },
    { nameAr: "الجابرية", nameEn: "Jabriya", governorate: "حولي", latitude: "29.3222", longitude: "48.0372" },
    { nameAr: "مشرف", nameEn: "Mishref", governorate: "حولي", latitude: "29.2747", longitude: "48.0708" },
    { nameAr: "العديلية", nameEn: "Adailiya", governorate: "حولي", latitude: "29.3011", longitude: "48.0511" },
    { nameAr: "الفروانية", nameEn: "Farwaniya", governorate: "الفروانية", latitude: "29.2775", longitude: "47.9586" },
    { nameAr: "الخيطان", nameEn: "Khaitan", governorate: "الفروانية", latitude: "29.2944", longitude: "47.9739" },
    { nameAr: "العقيلة", nameEn: "Aqila", governorate: "الفروانية", latitude: "29.2450", longitude: "47.9400" },
    { nameAr: "أبرق خيطان", nameEn: "Abraq Khaitan", governorate: "الفروانية", latitude: "29.3100", longitude: "47.9800" },
    { nameAr: "الفحيحيل", nameEn: "Fahaheel", governorate: "الأحمدي", latitude: "29.0822", longitude: "48.1303" },
    { nameAr: "الأحمدي", nameEn: "Ahmadi", governorate: "الأحمدي", latitude: "29.0769", longitude: "48.0839" },
    { nameAr: "المنقف", nameEn: "Mangaf", governorate: "الأحمدي", latitude: "29.0972", longitude: "48.1308" },
    { nameAr: "الجهراء", nameEn: "Jahra", governorate: "الجهراء", latitude: "29.3375", longitude: "47.6581" },
    { nameAr: "الصليبيخات", nameEn: "Sulaibikhat", governorate: "العاصمة", latitude: "29.3022", longitude: "47.9331" },
    { nameAr: "بيان", nameEn: "Bayan", governorate: "حولي", latitude: "29.3033", longitude: "48.0433" },
    { nameAr: "السالمية الصناعية", nameEn: "Salmiya Industrial", governorate: "حولي", latitude: "29.3400", longitude: "48.0900" },
    { nameAr: "صباح السالم", nameEn: "Sabah Al-Salem", governorate: "مبارك الكبير", latitude: "29.2400", longitude: "48.0900" },
    { nameAr: "العدان", nameEn: "Adan", governorate: "مبارك الكبير", latitude: "29.2200", longitude: "48.1000" },
    { nameAr: "القرين", nameEn: "Qurain", governorate: "مبارك الكبير", latitude: "29.2000", longitude: "48.1000" },
    { nameAr: "الجابرية الصناعية", nameEn: "Jabriya Industrial", governorate: "حولي", latitude: "29.3300", longitude: "48.0500" },
    { nameAr: "الشعب", nameEn: "Sha'ab", governorate: "العاصمة", latitude: "29.3600", longitude: "48.0100" },
    { nameAr: "الدسمة", nameEn: "Dasman", governorate: "العاصمة", latitude: "29.3700", longitude: "47.9700" },
    { nameAr: "القبلة", nameEn: "Qibla", governorate: "العاصمة", latitude: "29.3800", longitude: "47.9700" },
    { nameAr: "الروضة", nameEn: "Rawda", governorate: "العاصمة", latitude: "29.3900", longitude: "47.9900" },
    { nameAr: "قرطبة", nameEn: "Qurtuba", governorate: "العاصمة", latitude: "29.3200", longitude: "47.9800" },
    { nameAr: "اليرموك", nameEn: "Yarmouk", governorate: "العاصمة", latitude: "29.3300", longitude: "48.0000" },
    { nameAr: "الشامية", nameEn: "Shamiya", governorate: "العاصمة", latitude: "29.3500", longitude: "48.0000" },
    { nameAr: "الفيحاء", nameEn: "Faiha", governorate: "العاصمة", latitude: "29.3800", longitude: "48.0000" },
    { nameAr: "السرة", nameEn: "Surra", governorate: "العاصمة", latitude: "29.3300", longitude: "48.0100" },
    { nameAr: "كيفان", nameEn: "Kaifan", governorate: "العاصمة", latitude: "29.3000", longitude: "47.9600" },
    { nameAr: "الخالدية", nameEn: "Khaldiya", governorate: "العاصمة", latitude: "29.3400", longitude: "47.9600" },
    { nameAr: "الروضة", nameEn: "Rawda", governorate: "العاصمة", latitude: "29.3500", longitude: "47.9800" },
    { nameAr: "القادسية", nameEn: "Qadisiya", governorate: "حولي", latitude: "29.2800", longitude: "48.0500" },
    { nameAr: "حطين", nameEn: "Hittin", governorate: "مبارك الكبير", latitude: "29.2000", longitude: "48.0800" },
    { nameAr: "العديلية الصناعية", nameEn: "Adailiya Industrial", governorate: "حولي", latitude: "29.3100", longitude: "48.0600" },
    { nameAr: "الأفنيوز", nameEn: "The Avenues", governorate: "العاصمة", latitude: "29.3036", longitude: "47.9364" },
    { nameAr: "360 مول", nameEn: "360 Mall", governorate: "العاصمة", latitude: "29.2647", longitude: "47.9961" },
    { nameAr: "الرقعي", nameEn: "Rai", governorate: "العاصمة", latitude: "29.3100", longitude: "47.9600" },
    { nameAr: "الجهراء الصناعية", nameEn: "Jahra Industrial", governorate: "الجهراء", latitude: "29.3500", longitude: "47.6300" },
    { nameAr: "الوفرة", nameEn: "Wafra", governorate: "الأحمدي", latitude: "28.5700", longitude: "48.1000" },
    { nameAr: "الزور", nameEn: "Zour", governorate: "الأحمدي", latitude: "28.5500", longitude: "48.3900" },
    { nameAr: "ميناء الأحمدي", nameEn: "Ahmadi Port", governorate: "الأحمدي", latitude: "29.0600", longitude: "48.1300" },
    { nameAr: "صباح الأحمد", nameEn: "Sabah Al-Ahmad", governorate: "الأحمدي", latitude: "28.5400", longitude: "48.1000" },
  ];

  for (const area of areas) {
    try {
      await db.insert(kuwaitAreas).values(area);
      console.log(`  ✅ Area: ${area.nameAr} (${area.governorate})`);
    } catch (e) {
      console.log(`  ⚠️ Area ${area.nameAr} may already exist`);
    }
  }

  console.log("\n✅ Seed completed!");
}

seed().catch(console.error);
