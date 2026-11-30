import { it, expect } from "vitest";
import { discoverReviews } from "./discovery";
import type { LearningMap } from "@/types/map";
const map: LearningMap = {
  id: "m",
  title: "Map",
  description: "",
  category: "CS",
  accent: "lavender",
  bibbles: [
    {
      id: "n",
      title: "Node",
      status: "completed",
      progress: 100,
      position: { x: 0, y: 0 },
    },
  ],
  edges: [],
};
const storage = {
  length: 0,
  key: () => null,
  getItem: () => null,
} as unknown as Storage;
it("makes unreviewed completed concepts discoverable without fabricating review history", () => {
  const result = discoverReviews(storage, null, [map]);
  expect(result.items).toHaveLength(1);
  expect(result.items[0].history).toEqual([]);
  expect(result.analytics.totalReviews).toBe(0);
  expect(result.summary.dueCount).toBe(1);
});
it("does not schedule uncompleted concepts or deleted maps", () => {
  expect(discoverReviews(storage, null, []).items).toHaveLength(0);
  expect(
    discoverReviews(storage, null, [
      {
        ...map,
        bibbles: [{ ...map.bibbles[0], status: "learning", progress: 50 }],
      },
    ]).items,
  ).toHaveLength(0);
});
