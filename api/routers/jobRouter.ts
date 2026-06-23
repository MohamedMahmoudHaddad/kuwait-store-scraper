import { z } from "zod";
import { createRouter, publicQuery } from "../middleware";
import { getDb } from "../queries/connection";
import { scrapeJobs } from "@db/schema";
import { eq, desc, count, and } from "drizzle-orm";

export const jobRouter = createRouter({
  // ====== LIST JOBS ======
  list: publicQuery
    .input(
      z.object({
        status: z.string().optional(),
        jobType: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(10),
      }).optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const { status, jobType, page = 1, limit = 10 } = input || {};

      const conditions = [];
      if (status) conditions.push(eq(scrapeJobs.status, status as any));
      if (jobType) conditions.push(eq(scrapeJobs.jobType, jobType as any));

      const offset = (page - 1) * limit;

      const [data, totalResult] = await Promise.all([
        db
          .select()
          .from(scrapeJobs)
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(desc(scrapeJobs.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: count() })
          .from(scrapeJobs)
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

  // ====== GET SINGLE JOB ======
  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(scrapeJobs)
        .where(eq(scrapeJobs.id, input.id))
        .limit(1);
      return result[0] || null;
    }),

  // ====== CREATE JOB ======
  create: publicQuery
    .input(
      z.object({
        name: z.string().min(1),
        jobType: z.enum(["google_maps", "instagram_profile", "website_extract", "batch_process", "data_enrichment"]),
        query: z.string().optional(),
        area: z.string().optional(),
        category: z.string().optional(),
        config: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const insertData = {
        ...input,
        status: "pending" as const,
        totalItems: 0,
        processedItems: 0,
        successCount: 0,
        errorCount: 0,
      };
      const result = await db.insert(scrapeJobs).values(insertData);
      return { id: Number(result[0].insertId), ...input, status: "pending" as const };
    }),

  // ====== UPDATE JOB STATUS ======
  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "running", "paused", "completed", "failed", "cancelled"]),
        processedItems: z.number().optional(),
        successCount: z.number().optional(),
        errorCount: z.number().optional(),
        resultsSummary: z.record(z.string(), z.any()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;

      const updateData: Record<string, any> = {};
      if (data.status !== undefined) updateData.status = data.status;
      if (data.processedItems !== undefined) updateData.processedItems = data.processedItems;
      if (data.successCount !== undefined) updateData.successCount = data.successCount;
      if (data.errorCount !== undefined) updateData.errorCount = data.errorCount;
      if (data.resultsSummary !== undefined) updateData.resultsSummary = data.resultsSummary;

      if (data.status === "running" && !data.processedItems) {
        updateData.startedAt = new Date();
      }
      if (["completed", "failed"].includes(data.status)) {
        updateData.completedAt = new Date();
      }

      await db.update(scrapeJobs).set(updateData).where(eq(scrapeJobs.id, id));
      return { id, ...updateData };
    }),

  // ====== DELETE JOB ======
  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(scrapeJobs).where(eq(scrapeJobs.id, input.id));
      return { success: true };
    }),

  // ====== JOB STATS ======
  stats: publicQuery.query(async () => {
    const db = getDb();

    const [
      totalJobs,
      runningJobs,
      completedJobs,
      failedJobs,
      byType,
    ] = await Promise.all([
      db.select({ count: count() }).from(scrapeJobs),
      db.select({ count: count() }).from(scrapeJobs).where(eq(scrapeJobs.status, "running" as any)),
      db.select({ count: count() }).from(scrapeJobs).where(eq(scrapeJobs.status, "completed" as any)),
      db.select({ count: count() }).from(scrapeJobs).where(eq(scrapeJobs.status, "failed" as any)),
      db
        .select({ jobType: scrapeJobs.jobType, count: count() })
        .from(scrapeJobs)
        .groupBy(scrapeJobs.jobType),
    ]);

    return {
      totalJobs: totalJobs[0].count,
      runningJobs: runningJobs[0].count,
      completedJobs: completedJobs[0].count,
      failedJobs: failedJobs[0].count,
      byType,
    };
  }),
});
