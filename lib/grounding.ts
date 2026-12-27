import type { Segment } from "./types.ts";

const tokens = (text: string) =>
  text.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}']+/gu) ?? [];

/**
 * 모델이 고른 문장이 실제 자막에 있는지 확인하고 시작 구간의 번호를 돌려준다.
 * 자동 자막은 문장부호가 없어 단어 단위로 비교하며, 자막에 없는 문장이면 null.
 */
export function locate(sentence: string, claimed: number, segments: Segment[]): number | null {
  const words = tokens(sentence);
  if (!words.length || !segments.length) return null;

  const scoreAt = (index: number) => {
    const nearby: string[] = [];
    for (let i = index; i < segments.length && nearby.length < words.length * 1.5 + 15; i++) {
      nearby.push(...tokens(segments[i].text));
    }
    let position = 0;
    let hits = 0;
    for (const word of words) {
      const found = nearby.indexOf(word, position);
      if (found >= 0) {
        hits++;
        position = found + 1;
      }
    }
    return hits / words.length;
  };

  const from = Math.min(Math.max(claimed, 0), segments.length - 1);
  if (scoreAt(from) >= 0.8) return from;

  let best = 0;
  let bestScore = 0;
  for (let i = 0; i < segments.length; i++) {
    const score = scoreAt(i);
    // 동점이면 뒤쪽 구간이 문장의 실제 시작에 더 가깝다.
    if (score > 0 && score >= bestScore) [best, bestScore] = [i, score];
  }
  return bestScore >= 0.8 ? best : null;
}
