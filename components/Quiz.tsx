"use client";

import { useState } from "react";
import { makeQuiz } from "@/lib/quiz";
import type { Word } from "@/lib/types";

export function Quiz({ words }: { words: Word[] }) {
  const [questions, setQuestions] = useState(() => makeQuiz(words));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [missed, setMissed] = useState<Word[]>([]);

  if (!questions.length) return <p className="empty">퀴즈를 만들려면 단어가 4개 이상 필요해요.</p>;

  if (index >= questions.length) {
    return (
      <div className="quiz">
        <h2>{questions.length}문제 중 {questions.length - missed.length}개 맞혔어요</h2>
        {missed.length > 0 && (
          <>
            <p>다시 볼 표현</p>
            <ul>{missed.map((word) => <li key={word.term}><b lang="en">{word.term}</b> {word.meaning}</li>)}</ul>
          </>
        )}
        <button className="primary" onClick={() => { setQuestions(makeQuiz(words)); setIndex(0); setPicked(null); setMissed([]); }}>새 퀴즈 풀기</button>
      </div>
    );
  }

  const { word, before, after, options } = questions[index];
  const answer = word.surface.toLowerCase();

  function pick(option: string) {
    if (picked) return;
    setPicked(option);
    if (option !== answer) setMissed([...missed, word]);
  }

  return (
    <div className="quiz">
      <p className="count">{index + 1} / {questions.length}</p>
      <p className="english" lang="en">{before}<span className="blank">{picked ? word.surface : "\u00a0"}</span>{after}</p>
      <p className="translation">{word.exampleTranslation}</p>
      <div className="options">
        {options.map((option) => (
          <button key={option} lang="en" aria-disabled={Boolean(picked)} onClick={() => pick(option)}
            className={!picked ? undefined : option === answer ? "right" : option === picked ? "wrong" : "dim"}>
            {option}
          </button>
        ))}
      </div>
      <div role="status">
        {picked && (
          <>
            <p><b>{picked === answer ? "맞았어요." : `정답은 ${answer}예요.`}</b> <span lang="en">{word.term}</span>: {word.meaning}</p>
            <button className="primary" onClick={() => { setIndex(index + 1); setPicked(null); }}>{index + 1 < questions.length ? "다음 문제" : "결과 보기"}</button>
          </>
        )}
      </div>
    </div>
  );
}
