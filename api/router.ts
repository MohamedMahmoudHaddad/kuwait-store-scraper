import { createRouter, publicQuery } from "./middleware";
import { storeRouter, categoryRouter, areaRouter } from "./routers/storeRouter";
import { jobRouter } from "./routers/jobRouter";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),

  // Store management
  store: storeRouter,
  category: categoryRouter,
  area: areaRouter,

  // Job management
  job: jobRouter,
});

export type AppRouter = typeof appRouter;
