"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  DueReviewItem,
  ReviewRating,
  SpacedReviewSummary,
} from "@/types/review";
import type { LearningMap, Bibble } from "@/types/map";
import { sampleMaps } from "@/data/sample-maps";
import { discoverReviews } from "@/lib/reviews/discovery";
import {
  notifyReviewChange,
  REVIEW_CHANGE_EVENT,
  submitReviewIdempotent,
} from "@/lib/reviews/storage";
import { useMapSession, useMapStorage } from "@/components/auth/map-session-provider";
import { getUserScopedKey } from "@/lib/maps/sync";
import { getStoredMaps } from "@/lib/maps/local-storage";

export function useReviewQueue() {
  const userId = useMapSession();
  const [deletedMapIds] = useMapStorage<string[]>("bibble-deleted-maps", []);
  const [ready, setReady] = useState(false);
  const [analytics, setAnalytics] = useState<{
    totalReviews: number;
    retention: number | null;
    nextDueAt: string | null;
  }>({ totalReviews: 0, retention: null, nextDueAt: null });
  const [dueItems, setDueItems] = useState<DueReviewItem[]>([]);
  const [summary, setSummary] = useState<SpacedReviewSummary>({
    dueCount: 0,
    overdueCount: 0,
    totalTrackedNodes: 0,
    nextDueAt: null,
  });
  const [activeMaps, setActiveMaps] = useState<LearningMap[]>([]);

  const loadData = useCallback(() => {
    if (typeof window === "undefined") return;

    // Load active maps: sample maps + local storage maps
    const storedMaps = getStoredMaps(getUserScopedKey("bibble-maps", userId));
    const mapMap = new Map<string, LearningMap>();
    for (const sample of sampleMaps) mapMap.set(sample.id, sample);
    for (const stored of storedMaps) mapMap.set(stored.id, stored);
    const maps = Array.from(mapMap.values()).filter(map => !deletedMapIds.includes(map.id));
    setActiveMaps(maps);

    const result = discoverReviews(window.localStorage, userId, maps);
    setAnalytics(result.analytics);
    setDueItems(result.items);
    setSummary(result.summary);
    setReady(true);
  }, [userId, deletedMapIds]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData();
    }, 0);

    const handleReviewChange = () => loadData();
    window.addEventListener(REVIEW_CHANGE_EVENT, handleReviewChange);
    window.addEventListener("storage", handleReviewChange);
    window.addEventListener("bibble-storage-change", handleReviewChange);
    window.addEventListener("bibble-map-saved", handleReviewChange);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(REVIEW_CHANGE_EVENT, handleReviewChange);
      window.removeEventListener("storage", handleReviewChange);
      window.removeEventListener("bibble-storage-change", handleReviewChange);
      window.removeEventListener("bibble-map-saved", handleReviewChange);
    };
  }, [loadData]);

  const submitCardReview = useCallback(
    (item: DueReviewItem, rating: ReviewRating) => {
      if (typeof window === "undefined") return;
      submitReviewIdempotent(window.localStorage, userId, {
        mapId: item.mapId,
        nodeId: item.nodeId,
        nodeTitle: item.nodeTitle,
        mapTitle: item.mapTitle,
        rating,
        idempotencyKey: crypto.randomUUID(),
      });
      notifyReviewChange();
    },
    [userId],
  );

  const getBibbleDetails = useCallback(
    (mapId: string, nodeId: string): Bibble | null => {
      const targetMap = activeMaps.find((m) => m.id === mapId);
      if (!targetMap) return null;
      return targetMap.bibbles.find((b) => b.id === nodeId) ?? null;
    },
    [activeMaps],
  );

  return {
    analytics,
    ready,
    dueItems,
    summary,
    activeMaps,
    refresh: loadData,
    submitCardReview,
    getBibbleDetails,
  };
}
