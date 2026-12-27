"use client";

import { useState } from "react";
import { speak } from "@/lib/client";
import type { Word } from "@/lib/types";
import { Highlight } from "./LessonView";

type Props = { words: Word[]; known: string[]; onToggleKnown: (term: string) => void };

export function Flashcards({ words, known, onToggleKnown }: Props) {
  const [queue, setQueue] = useState(() => words.filter((word) => !known.includes(word.term)));
  const [flipped, setFlipped] = useState(false);
  const word = queue[0];

  if (!word) {
    return (
      <div className="empty">
        <p>{words.length ? "모든 단어를 외웠어요." : "카드로 만들 단어가 없어요."}</p>
        {words.length > 0 && <button className="primary" onClick={() => setQueue(words)}>전체 다시 보기</button>}
      </div>
    );
  }

  function next(remembered: boolean) {
    if (remembered !== known.includes(word.term)) onToggleKnown(word.term);
    setQueue(remembered ? queue.slice(1) : [...queue.slice(1), word]);
    setFlipped(false);
  }

  return (
    <div className="cards">
      <p className="count">남은 카드 {queue.length}장</p>
      <button className="card" aria-live="polite" onClick={() => setFlipped(!flipped)}>
        <strong lang="en">{word.term}</strong>
        <span className="ipa" lang="en">{word.pronunciation}</span>
        {flipped ? (
          <>
            <span className="answer">{word.meaning}</span>
            <span lang="en"><Highlight text={word.example} part={word.surface} /></span>
            <span className="translation">{word.exampleTranslation}</span>
          </>
        ) : (
          <small>눌러서 뜻 보기</small>
        )}
      </button>
      <div className="row">
        <button onClick={() => next(false)}>다시 볼래요</button>
        <button className="primary" onClick={() => next(true)}>외웠어요</button>
        <button className="quiet" onClick={() => speak(word.term)}>듣기</button>
      </div>
    </div>
  );
}
