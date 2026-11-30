import type { LearningMap } from "@/types/map";
import type { DueReviewItem } from "@/types/review";
import { getDueReviews } from "./queue";
import { loadAllReviews } from "./storage";
import { SM2_ALGORITHM_VERSION } from "./scheduler";
export function discoverReviews(
  storage: Storage,
  userId: string | null,
  maps: LearningMap[],
  now = new Date(),
) {
  const records = loadAllReviews(storage, userId).filter((r) =>
    maps.some(
      (m) =>
        m.id === r.mapId &&
        m.bibbles.some(
          (n) =>
            n.id === r.nodeId &&
            (n.status === "completed" || n.progress >= 100),
        ),
    ),
  );
  const known = new Set(
    records.map((r) => JSON.stringify([r.mapId, r.nodeId])),
  );
  const result = getDueReviews(storage, userId, maps, { now, limit: 50 });
  const fresh: DueReviewItem[] = [];
  for (const map of maps)
    for (const node of map.bibbles) {
      if (
        (node.status !== "completed" && node.progress < 100) ||
        known.has(JSON.stringify([map.id, node.id]))
      )
        continue;
      fresh.push({
        id: `${map.id}:${node.id}`,
        userId,
        mapId: map.id,
        nodeId: node.id,
        nodeTitle: node.title,
        mapTitle: map.title,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lastReviewedAt: "",
        nextReviewAt: now.toISOString(),
        lastRating: "again",
        algorithmVersion: SM2_ALGORITHM_VERSION,
        history: [],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        isOverdue: false,
        overdueDays: 0,
      });
    }
  const history = records.flatMap((r) =>
    Array.isArray(r.history) ? r.history : [],
  );
  return {
    ...result,
    items: [...result.items, ...fresh].slice(0, 50),
    summary: {
      ...result.summary,
      dueCount: result.total + fresh.length,
      totalTrackedNodes: result.summary.totalTrackedNodes + fresh.length,
    },
    analytics: {
      totalReviews: history.length,
      retention: history.length
        ? Math.round(
            (100 * history.filter((h) => h.rating !== "again").length) /
              history.length,
          )
        : null,
      nextDueAt: result.summary.nextDueAt,
    },
  };
}
