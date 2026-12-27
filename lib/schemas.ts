import { z } from "zod";

const segment = z.object({ start: z.number().min(0).nullable(), text: z.string().max(5_000) });
const level = z.enum(["beginner", "intermediate", "advanced"]);
const videoId = z.string().regex(/^[\w-]{11}$/);

export const AnalyzeRequest = z.object({
  title: z.string().max(500),
  level,
  segments: z.array(segment).min(1).max(20_000),
});

export const LessonSchema = z.object({
  id: z.uuid(),
  videoId,
  title: z.string(),
  author: z.string(),
  level,
  createdAt: z.iso.datetime(),
  segments: z.array(segment),
  summary: z.string(),
  sentences: z.array(
    z.object({
      text: z.string(),
      translation: z.string(),
      why: z.string(),
      pattern: z.string(),
      start: z.number().nullable(),
    }),
  ),
  words: z.array(
    z.object({
      term: z.string(),
      surface: z.string(),
      pronunciation: z.string(),
      partOfSpeech: z.string(),
      meaning: z.string(),
      note: z.string(),
      example: z.string(),
      exampleTranslation: z.string(),
      start: z.number().nullable(),
    }),
  ),
  known: z.array(z.string()),
});
