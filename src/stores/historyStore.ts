"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MediaItem, WatchProgress } from "@/providers/core/types";

export interface ContinueWatchingItem extends MediaItem {
  progress: WatchProgress;
}

function getProgressKey(mediaId: string, episodeId?: string): string {
  return `${mediaId}::${episodeId || "movie"}`;
}

interface HistoryState {
  items: ContinueWatchingItem[];
  episodeProgress: Record<string, WatchProgress>;
  saveProgress: (media: MediaItem, progress: WatchProgress) => void;
  removeProgress: (mediaId: string) => void;
  clearHistory: () => void;
  getProgress: (mediaId: string, episodeId?: string) => WatchProgress | undefined;
  getResumeUrl: (item: ContinueWatchingItem | { id: string; progress?: WatchProgress }) => string;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      items: [],
      episodeProgress: {},
      saveProgress: (media, progress) =>
        set((state) => {
          const epKey = getProgressKey(media.id, progress.episodeId);
          const nextEpisodeProgress = { ...state.episodeProgress };

          // Remove completed entries (> 95%) from per-episode resume map
          if (progress.percentage >= 95) {
            delete nextEpisodeProgress[epKey];
          } else {
            nextEpisodeProgress[epKey] = progress;
          }

          const filtered = state.items.filter((i) => i.id !== media.id);
          if (progress.percentage >= 95) {
            return {
              items: filtered,
              episodeProgress: nextEpisodeProgress,
            };
          }

          const updatedItem: ContinueWatchingItem = {
            ...media,
            progress,
          };

          return {
            items: [updatedItem, ...filtered].slice(0, 25),
            episodeProgress: nextEpisodeProgress,
          };
        }),
      removeProgress: (mediaId) =>
        set((state) => {
          const nextEpisodeProgress: Record<string, WatchProgress> = {};
          for (const [k, v] of Object.entries(state.episodeProgress || {})) {
            if (!k.startsWith(`${mediaId}::`)) {
              nextEpisodeProgress[k] = v;
            }
          }
          return {
            items: state.items.filter((i) => i.id !== mediaId),
            episodeProgress: nextEpisodeProgress,
          };
        }),
      clearHistory: () => set({ items: [], episodeProgress: {} }),
      getProgress: (mediaId, episodeId) => {
        const state = get();
        if (episodeId) {
          const exact = state.episodeProgress?.[getProgressKey(mediaId, episodeId)];
          if (exact) return exact;
          const legacy = state.items.find(
            (i) => i.id === mediaId && i.progress.episodeId === episodeId
          );
          return legacy?.progress;
        }

        const movieExact = state.episodeProgress?.[getProgressKey(mediaId)];
        if (movieExact) return movieExact;

        const found = state.items.find((i) => i.id === mediaId);
        return found?.progress;
      },
      getResumeUrl: (item) => {
        const progress = "progress" in item ? item.progress : undefined;
        if (!progress) return `/watch/${item.id}`;
        const params = new URLSearchParams();
        if (progress.episodeId) {
          params.set("episode", progress.episodeId);
        }
        if (progress.position > 0) {
          params.set("t", Math.floor(progress.position).toString());
        }
        if (progress.provider) {
          params.set("server", progress.provider);
        }
        const query = params.toString();
        return query ? `/watch/${item.id}?${query}` : `/watch/${item.id}`;
      },
    }),
    {
      name: "revara-user-watch-history",
    }
  )
);
