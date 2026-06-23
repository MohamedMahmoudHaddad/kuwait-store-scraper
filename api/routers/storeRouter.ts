import { z } from "zod";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { stores, categories, kuwaitAreas } from "@db/schema";
import { eq, like, and, or, desc, count, sql, isNotNull } from "drizzle-orm";

export const storeRouter = createRouter({
  // ====== LIST STORES (with filters & pagination) ======
  list: publicQuery
    .input(
      z.object({
        page: z.number().default(1),
        limit: z.number().default(25),
        search: z.string().optional(),
        category: z.string().optional(),
        area: z.string().optional(),
        status: z.string().optional(),
        source: z.string().optional(),
        hasInstagram: z.boolean().optional(),
        sortBy: z.enum(["name", "followers_count", "scraped_at", "area"]).default("scraped_at"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
      }).optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const {
        page = 1,
        limit = 25,
        search,
        category,
        area,
        status,
        source,
        hasInstagram,
        sortBy = "scraped_at",
        sortOrder = "desc",
      } = input || {};

      const conditions = [];

      if (search) {
        conditions.push(
          or(
            like(stores.name, `%${search}%`),
            like(stores.instagramUsername, `%${search}%`),
            like(stores.bio, `%${search}%`),
            like(stores.address, `%${search}%`)
          )
        );
      }
      if (category) conditions.push(like(stores.category, `%${category}%`));
      if (area) conditions.push(eq(stores.area, area));
      if (status) conditions.push(eq(stores.status, status as any));
      if (source) conditions.push(eq(stores.source, source as any));
      if (hasInstagram) conditions.push(isNotNull(stores.instagramUsername));

      const offset = (page - 1) * limit;

      const orderCol =
        sortBy === "followers_count"
          ? stores.followersCount
          : sortBy === "area"
          ? stores.area
          : sortBy === "name"
          ? stores.name
          : stores.scrapedAt;

      const orderFn = sortOrder === "asc" ? sql`${orderCol} asc` : sql`${orderCol} desc`;

      const [data, totalResult] = await Promise.all([
        db
          .select()
          .from(stores)
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(orderFn)
          .limit(limit)
          .offset(offset),
        db
          .select({ count: count() })
          .from(stores)
          .where(conditions.length > 0 ? and(...conditions) : undefined),
      ]);

      return {
        data,
        total: totalResult[0].count,
        page,
        limit,
        totalPages: Math.ceil(totalResult[0].count / limit),
      };
    }),

  // ====== GET SINGLE STORE ======
  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(stores)
        .where(eq(stores.id, input.id))
        .limit(1);
      return result[0] || null;
    }),

  // ====== CREATE STORE ======
  create: publicQuery
    .input(
      z.object({
        name: z.string().min(1),
        username: z.string().optional(),
        instagramUsername: z.string().optional(),
        instagramUrl: z.string().optional(),
        category: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        website: z.string().optional(),
        address: z.string().optional(),
        area: z.string().optional(),
        bio: z.string().optional(),
        source: z.enum(["google_maps", "instagram_api", "website_crawl", "manual_entry", "import"]).default("manual_entry"),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(stores).values(input);
      return { id: Number(result[0].insertId), ...input };
    }),

  // ====== UPDATE STORE ======
  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        instagramUsername: z.string().optional(),
        instagramUrl: z.string().optional(),
        category: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
        website: z.string().optional(),
        address: z.string().optional(),
        area: z.string().optional(),
        bio: z.string().optional(),
        followersCount: z.number().optional(),
        status: z.enum(["active", "inactive", "pending", "duplicate", "error"]).optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;
      await db.update(stores).set(data).where(eq(stores.id, id));
      return { id, ...data };
    }),

  // ====== DELETE STORE ======
  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(stores).where(eq(stores.id, input.id));
      return { success: true };
    }),

  // ====== STATS DASHBOARD ======
  stats: publicQuery.query(async () => {
    const db = getDb();

    const [
      totalStores,
      activeStores,
      withInstagram,
      withPhone,
      byCategory,
      byArea,
      bySource,
      recentStores,
    ] = await Promise.all([
      db.select({ count: count() }).from(stores),
      db.select({ count: count() }).from(stores).where(eq(stores.status, "active" as any)),
      db.select({ count: count() }).from(stores).where(isNotNull(stores.instagramUsername)),
      db.select({ count: count() }).from(stores).where(isNotNull(stores.phone)),
      db
        .select({ category: stores.category, count: count() })
        .from(stores)
        .groupBy(stores.category)
        .orderBy(desc(count())),
      db
        .select({ area: stores.area, count: count() })
        .from(stores)
        .groupBy(stores.area)
        .orderBy(desc(count())),
      db
        .select({ source: stores.source, count: count() })
        .from(stores)
        .groupBy(stores.source),
      db
        .select()
        .from(stores)
        .orderBy(desc(stores.scrapedAt))
        .limit(5),
    ]);

    return {
      totalStores: totalStores[0].count,
      activeStores: activeStores[0].count,
      withInstagram: withInstagram[0].count,
      withPhone: withPhone[0].count,
      byCategory,
      byArea,
      bySource,
      recentStores,
    };
  }),
});

export const categoryRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(categories).orderBy(categories.nameAr);
  }),

  create: publicQuery
    .input(z.object({
      nameAr: z.string(),
      nameEn: z.string(),
      slug: z.string(),
      description: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(categories).values(input);
      return { id: Number(result[0].insertId), ...input };
    }),
});

export const areaRouter = createRouter({
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(kuwaitAreas).orderBy(kuwaitAreas.nameAr);
  }),

  create: publicQuery
    .input(z.object({
      nameAr: z.string(),
      nameEn: z.string(),
      governorate: z.string(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(kuwaitAreas).values(input);
      return { id: Number(result[0].insertId), ...input };
    }),
});
