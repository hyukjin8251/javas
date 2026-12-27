"use client";

import { useRef, useState } from "react";
import { speak } from "@/lib/client";
import type { Lesson, Word } from "@/lib/types";
import { formatTime } from "@/lib/youtube";
import { Flashcards } from "./Flashcards";
import { Quiz } from "./Quiz";

type Tab = "sentences" | "words" | "cards" | "quiz" | "transcript";

export function Highlight({ text, part }: { text: string; part: string }) {
  const at = part ? text.toLowerCase().indexOf(part.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<mark>{text.slice(at, at + part.length)}</mark>{text.slice(at + part.length)}</>;
}

export function LessonView({ lesson, onToggleKnown }: { lesson: Lesson; onToggleKnown: (term: string) => void }) {
  const [tab, setTab] = useState<Tab>("sentences");
  const [hideKorean, setHideKorean] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);

  const tabs: [Tab, string][] = [
    ["sentences", `핵심 문장 ${lesson.sentences.length}`],
    ["words", `단어 ${lesson.words.length}`],
    ["cards", "카드"],
    ["quiz", "퀴즈"],
    ["transcript", "전체 자막"],
  ];

  function seek(seconds: number) {
    const send = (func: string, args: unknown[]) =>
      player.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "https://www.youtube-nocookie.com",
      );
    send("seekTo", [seconds, true]);
    send("playVideo", []);
  }

  const time = (start: number | null) =>
    start !== null && (
      <button className="time" aria-label={`${formatTime(start)}부터 재생`} onClick={() => seek(start)}>
        ▶ {formatTime(start)}
      </button>
    );
  const listen = (text: string) => (
    <button className="quiet" aria-label={`발음 듣기: ${text}`} onClick={() => speak(text)}>듣기</button>
  );

  const wordItem = (word: Word) => {
    const known = lesson.known.includes(word.term);
    return (
      <li key={word.term} className={known ? "word known" : "word"}>
        <div className="head">
          <h3 lang="en">{word.term}</h3>
          <span className="ipa" lang="en">{word.pronunciation}</span>
          {listen(word.term)}
          <button className="check" aria-pressed={known} onClick={() => onToggleKnown(word.term)}>{known ? "✓ 외웠어요" : "외웠어요"}</button>
        </div>
        <p className="meaning"><small>{word.partOfSpeech}</small> <span className="ko">{word.meaning}</span></p>
        <p lang="en" className="example"><Highlight text={word.example} part={word.surface} /> {time(word.start)}</p>
        <p className="ko translation">{word.exampleTranslation}</p>
        <p className="note">{word.note}</p>
      </li>
    );
  };

  return (
    <main className="lesson">
      <aside>
        <div className="video">
          <iframe
            ref={player}
            title={lesson.title}
            src={`https://www.youtube-nocookie.com/embed/${lesson.videoId}?enablejsapi=1&playsinline=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <div className="about">
          <h1>{lesson.title}</h1>
          {lesson.author && <p className="author">{lesson.author}</p>}
          <p>{lesson.summary}</p>
        </div>
      </aside>

      <div>
        <nav className="tabs" aria-label="학습 메뉴">
          {tabs.map(([key, label]) => (
            <button key={key} aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)}>{label}</button>
          ))}
        </nav>

        {(tab === "sentences" || tab === "words") && (
          <label className="toggle">
            <input type="checkbox" checked={hideKorean} onChange={(e) => setHideKorean(e.target.checked)} />
            한국어 뜻 가리기 (누르거나 올려두면 보여요)
          </label>
        )}

        <div className={hideKorean ? "hide-korean" : undefined}>
          {tab === "sentences" && (
            <ol className="sentences">
              {lesson.sentences.map((sentence, i) => (
                <li key={i}>
                  <p className="english" lang="en">{sentence.text}</p>
                  <p className="ko translation" tabIndex={hideKorean ? 0 : undefined}>{sentence.translation}</p>
                  <p className="pattern" lang="en"><mark>{sentence.pattern}</mark></p>
                  <p className="note">{sentence.why}</p>
                  <div className="row">{time(sentence.start)}{listen(sentence.text)}</div>
                </li>
              ))}
            </ol>
          )}
          {tab === "words" && <ul className="words">{lesson.words.map(wordItem)}</ul>}
        </div>

        {((tab === "sentences" && !lesson.sentences.length) || (tab === "words" && !lesson.words.length)) && (
          <p className="empty">이 자막에서는 고를 만한 내용을 찾지 못했어요. 영어 자막이 맞는지 확인해 주세요.</p>
        )}

        {tab === "cards" && <Flashcards words={lesson.words} known={lesson.known} onToggleKnown={onToggleKnown} />}
        {tab === "quiz" && <Quiz words={lesson.words} />}
        {tab === "transcript" && (
          <div className="transcript">
            {lesson.segments.map((segment, i) => (
              <p key={i}>{time(segment.start)}<span lang="en">{segment.text}</span></p>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
