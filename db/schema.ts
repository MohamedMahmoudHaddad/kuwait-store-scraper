import {
  mysqlTable,
  serial,
  varchar,
  text,
  timestamp,
  bigint,
  int,
  json,
  index,
  uniqueIndex,
  boolean,
  mysqlEnum,
} from "drizzle-orm/mysql-core";

// ==================== STORES TABLE ====================
export const stores = mysqlTable(
  "stores",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    username: varchar("username", { length: 100 }),
    instagramUrl: varchar("instagram_url", { length: 500 }),
    instagramUsername: varchar("instagram_username", { length: 100 }),

    // Categorization
    category: varchar("category", { length: 100 }),
    subcategory: varchar("subcategory", { length: 100 }),

    // Instagram Stats
    followersCount: int("followers_count"),
    followingCount: int("following_count"),
    postsCount: int("posts_count"),
    bio: text("bio"),
    isBusinessAccount: boolean("is_business_account").default(false),
    isVerified: boolean("is_verified").default(false),
    businessCategory: varchar("business_category", { length: 100 }),
    profilePicUrl: varchar("profile_pic_url", { length: 500 }),
    externalUrl: varchar("external_url", { length: 500 }),

    // Contact Info
    phone: varchar("phone", { length: 50 }),
    email: varchar("email", { length: 255 }),
    website: varchar("website", { length: 500 }),
    whatsappLink: varchar("whatsapp_link", { length: 500 }),
    socialLinks: json("social_links").$type<{
      facebook?: string;
      tiktok?: string;
      snapchat?: string;
      twitter?: string;
      youtube?: string;
    }>(),

    // Location
    address: varchar("address", { length: 500 }),
    area: varchar("area", { length: 100 }),
    governorate: varchar("governorate", { length: 100 }),
    country: varchar("country", { length: 100 }).default("Kuwait"),
    latitude: varchar("latitude", { length: 50 }),
    longitude: varchar("longitude", { length: 50 }),

    // Google Maps
    googleMapsUrl: varchar("google_maps_url", { length: 500 }),
    googleMapsPlaceId: varchar("google_maps_place_id", { length: 255 }),
    googleMapsRating: varchar("google_maps_rating", { length: 10 }),
    googleMapsReviewCount: int("google_maps_review_count"),
    googleMapsHours: json("google_maps_hours").$type<string[]>(),

    // Data Source Tracking
    source: mysqlEnum("source", [
      "google_maps",
      "instagram_api",
      "website_crawl",
      "manual_entry",
      "import",
    ]).notNull(),
    sourceUrl: varchar("source_url", { length: 500 }),

    // Status
    status: mysqlEnum("status", [
      "active",
      "inactive",
      "pending",
      "duplicate",
      "error",
    ])
      .notNull()
      .default("pending"),

    // Metadata
    tags: json("tags").$type<string[]>(),
    notes: text("notes"),
    scrapedAt: timestamp("scraped_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
    lastScraped: timestamp("last_scraped"),
  },
  (table) => [
    index("idx_stores_category").on(table.category),
    index("idx_stores_area").on(table.area),
    index("idx_stores_status").on(table.status),
    index("idx_stores_source").on(table.source),
    uniqueIndex("idx_stores_insta_uniq").on(table.instagramUsername),
    index("idx_stores_name").on(table.name),
    index("idx_stores_governorate").on(table.governorate),
  ]
);

// ==================== SCRAPE JOBS TABLE ====================
export const scrapeJobs = mysqlTable(
  "scrape_jobs",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    jobType: mysqlEnum("job_type", [
      "google_maps",
      "instagram_profile",
      "website_extract",
      "batch_process",
      "data_enrichment",
    ]).notNull(),

    // Configuration
    query: varchar("query", { length: 500 }),
    area: varchar("area", { length: 100 }),
    category: varchar("category", { length: 100 }),
    config: json("config").$type<Record<string, any>>(),

    // Progress
    totalItems: int("total_items").default(0),
    processedItems: int("processed_items").default(0),
    successCount: int("success_count").default(0),
    errorCount: int("error_count").default(0),

    // Status
    status: mysqlEnum("status", [
      "pending",
      "running",
      "paused",
      "completed",
      "failed",
      "cancelled",
    ])
      .notNull()
      .default("pending"),

    // Results
    resultsSummary: json("results_summary").$type<{
      storesFound?: number;
      instagramFound?: number;
      errors?: string[];
    }>(),

    // Timestamps
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index("idx_jobs_status").on(table.status),
    index("idx_jobs_type").on(table.jobType),
  ]
);

// ==================== RAW DATA QUEUE TABLE ====================
export const rawDataQueue = mysqlTable(
  "raw_data_queue",
  {
    id: serial("id").primaryKey(),
    jobId: bigint("job_id", { mode: "number", unsigned: true }),

    // Raw data
    rawType: mysqlEnum("raw_type", [
      "google_maps_place",
      "instagram_profile",
      "website_data",
    ]).notNull(),
    rawData: json("raw_data").notNull(),

    // Processing
    status: mysqlEnum("status", ["pending", "processing", "merged", "error"])
      .notNull()
      .default("pending"),
    storeId: bigint("store_id", { mode: "number", unsigned: true }),
    errorMessage: text("error_message"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    processedAt: timestamp("processed_at"),
  },
  (table) => [
    index("idx_queue_status").on(table.status),
    index("idx_queue_job").on(table.jobId),
    index("idx_queue_type").on(table.rawType),
  ]
);

// ==================== CATEGORIES TABLE ====================
export const categories = mysqlTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    nameAr: varchar("name_ar", { length: 100 }).notNull(),
    nameEn: varchar("name_en", { length: 100 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull(),
    parentId: bigint("parent_id", { mode: "number", unsigned: true }),
    description: text("description"),
    storeCount: int("store_count").default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("idx_cat_slug").on(table.slug),
    index("idx_cat_parent").on(table.parentId),
  ]
);

// ==================== KUWAIT AREAS TABLE ====================
export const kuwaitAreas = mysqlTable(
  "kuwait_areas",
  {
    id: serial("id").primaryKey(),
    nameAr: varchar("name_ar", { length: 100 }).notNull(),
    nameEn: varchar("name_en", { length: 100 }).notNull(),
    governorate: varchar("governorate", { length: 100 }).notNull(),
    latitude: varchar("latitude", { length: 50 }),
    longitude: varchar("longitude", { length: 50 }),
    storeCount: int("store_count").default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_area_gov").on(table.governorate),
  ]
);

export type Store = typeof stores.$inferSelect;
export type NewStore = typeof stores.$inferInsert;
export type ScrapeJob = typeof scrapeJobs.$inferSelect;
export type RawDataQueue = typeof rawDataQueue.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type KuwaitArea = typeof kuwaitAreas.$inferSelect;
