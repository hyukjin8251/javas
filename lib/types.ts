export const LEVELS = { beginner: "초급", intermediate: "중급", advanced: "고급" } as const;
export type Level = keyof typeof LEVELS;

/** start는 초 단위. 시간 정보 없이 붙여넣은 자막은 null. */
export type Segment = { start: number | null; text: string };

export type Transcript = { videoId: string; title: string; author: string; segments: Segment[] };

export type KeySentence = {
  text: string;
  translation: string;
  why: string;
  pattern: string;
  start: number | null;
};

export type Word = {
  term: string;
  surface: string;
  pronunciation: string;
  partOfSpeech: string;
  meaning: string;
  note: string;
  example: string;
  exampleTranslation: string;
  start: number | null;
};

export type Analysis = { summary: string; sentences: KeySentence[]; words: Word[] };

export type Lesson = Transcript &
  Analysis & { id: string; level: Level; createdAt: string; known: string[] };

export type LessonMeta = Pick<Lesson, "id" | "videoId" | "title" | "level" | "createdAt">;
