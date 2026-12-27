import type { Word } from "./types.ts";

export type Question = { word: Word; before: string; after: string; options: string[] };

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 예문에서 표현을 비우고 네 개의 보기를 붙인다. 보기를 만들 단어가 부족하면 빈 목록. */
export function makeQuiz(words: Word[]): Question[] {
  const questions = words.flatMap((word) => {
    const at = word.surface ? word.example.toLowerCase().indexOf(word.surface.toLowerCase()) : -1;
    if (at < 0) return [];
    const answer = word.surface.toLowerCase();
    const others = [...new Set(words.map((other) => other.surface.toLowerCase()))].filter(
      (surface) => surface && surface !== answer,
    );
    if (others.length < 3) return [];
    return {
      word,
      before: word.example.slice(0, at),
      after: word.example.slice(at + word.surface.length),
      options: shuffle([answer, ...shuffle(others).slice(0, 3)]),
    };
  });
  return shuffle(questions).slice(0, 10);
}
