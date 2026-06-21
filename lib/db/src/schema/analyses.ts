import { pgTable, text, serial, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const analysesTable = pgTable("analyses", {
  id: serial("id").primaryKey(),
  artistName: text("artist_name").notNull(),
  trackTitle: text("track_title").notNull(),
  status: text("status").notNull().default("pending"),
  lyricsSource: text("lyrics_source"),
  musixmatchTrackId: text("musixmatch_track_id"),
  songstatsSource: text("songstats_source"),
  songstatsData: jsonb("songstats_data"),
  spotifyTrackId: text("spotify_track_id"),
  cyaniteSource: text("cyanite_source"),
  cyaniteData: jsonb("cyanite_data"),
  lyrics: text("lyrics"),
  lyricalProfile: jsonb("lyrical_profile"),
  atlasResult: jsonb("atlas_result"),
  alignedResult: jsonb("aligned_result"),
  supernovaResult: jsonb("supernova_result"),
  strategyResult: jsonb("strategy_result"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAnalysisSchema = createInsertSchema(analysesTable).omit({
  id: true,
  createdAt: true,
  status: true,
  lyricsSource: true,
  musixmatchTrackId: true,
  songstatsSource: true,
  songstatsData: true,
  spotifyTrackId: true,
  cyaniteSource: true,
  cyaniteData: true,
  lyrics: true,
  lyricalProfile: true,
  atlasResult: true,
  alignedResult: true,
  supernovaResult: true,
  strategyResult: true,
});

export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analysesTable.$inferSelect;
