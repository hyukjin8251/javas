import type { Segment } from "./types.ts";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function cleanText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (whole, name: string) => {
      if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? whole;
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function toSeconds(stamp: string): number {
  return stamp.replace(",", ".").split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

const CUE = /^((?:\d+:)?\d{1,2}:\d{2}[.,]\d{3})\s*-->/;
const STAMP = /^((?:\d+:)?\d{1,2}:\d{2})(?=\s|$)\s*(.*)$/;
// 유튜브 스크립트 패널에서 복사하면 "1 minute, 5 seconds" 같은 접근성 문구가 섞일 수 있다.
const SPOKEN_STAMP = /^(?:\d+ (?:hours?|minutes?|seconds?)(?:, )?)+$/i;

function parseCues(text: string): Segment[] {
  const segments: Segment[] = [];
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split("\n").map((line) => line.trim());
    const at = lines.findIndex((line) => CUE.test(line));
    if (at < 0) continue;
    const start = toSeconds(lines[at].match(CUE)![1]);
    // 자동 자막 VTT는 앞 큐의 줄을 다음 큐에서 반복하므로 같은 줄은 건너뛴다.
    for (const line of lines.slice(at + 1).map(cleanText)) {
      if (line && line !== segments.at(-1)?.text) segments.push({ start, text: line });
    }
  }
  return segments;
}

function parseStamped(lines: string[]): Segment[] {
  const segments: Segment[] = [];
  let current: Segment | null = null;
  for (const line of lines) {
    const match = line.match(STAMP);
    if (match) {
      current = { start: toSeconds(match[1]), text: match[2] };
      segments.push(current);
    } else if (current && !SPOKEN_STAMP.test(line)) {
      current.text += ` ${line}`;
    }
  }
  return segments
    .map((segment) => ({ ...segment, text: cleanText(segment.text) }))
    .filter((segment) => segment.text);
}

/** 붙여넣은 자막(SRT, VTT, 유튜브 스크립트 패널, 일반 텍스트)을 구간 목록으로 바꾼다. */
export function parsePastedTranscript(raw: string): Segment[] {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!text) return [];
  if (/-->/.test(text)) return parseCues(text);

  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.filter((line) => STAMP.test(line)).length >= 2) return parseStamped(lines);

  return cleanText(text)
    .split(/(?<=[.!?]["']?)\s+/)
    .map((sentence) => ({ start: null, text: sentence }));
}
