"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { parsePastedTranscript } from "@/lib/captions";
import { api, ApiError, getStore, savePassword } from "@/lib/client";
import { LEVELS, type Analysis, type Lesson, type LessonMeta, type Level, type Transcript } from "@/lib/types";
import { parseVideoId } from "@/lib/youtube";
import { LessonView } from "./LessonView";

type Step = "idle" | "captions" | "analysis";

export function App({ cloud }: { cloud: boolean }) {
  const store = useMemo(() => getStore(cloud), [cloud]);
  const [url, setUrl] = useState("");
  const [level, setLevel] = useState<Level>("intermediate");
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState("");
  const [lessons, setLessons] = useState<LessonMeta[]>([]);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  // 분석이 실패해 다시 시도할 때 자막을 새로 받지 않도록 기억한다.
  const fetched = useRef<Transcript | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());

  const fail = useCallback((reason: unknown) => {
    const known = reason instanceof ApiError;
    if (!known) console.error(reason);
    if (known && reason.code === "password") setLocked(true);
    if (known && reason.code === "paste") setPasting(true);
    setError(known ? reason.message : "문제가 생겼어요. 다시 시도해 주세요.");
  }, []);

  const refresh = useCallback(async () => {
    try {
      setLessons(await store.list());
    } catch (reason) {
      fail(reason);
    }
  }, [store, fail]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function start(event: FormEvent) {
    event.preventDefault();
    setError("");
    const videoId = parseVideoId(url);
    if (!videoId) return setError("유튜브 영상 주소를 확인해 주세요. 예: https://youtu.be/…");

    try {
      let transcript: Transcript;
      if (pasting && pasted.trim()) {
        const segments = parsePastedTranscript(pasted);
        if (!segments.length) return setError("붙여넣은 내용에서 자막을 찾지 못했어요.");
        transcript = { videoId, title: `유튜브 영상 ${videoId}`, author: "", segments };
      } else {
        setStep("captions");
        if (fetched.current?.videoId !== videoId) {
          fetched.current = await api<Transcript>(`/api/transcript?v=${videoId}`);
        }
        transcript = fetched.current;
      }

      setStep("analysis");
      const analysis = await api<Analysis>("/api/analyze", {
        method: "POST",
        body: JSON.stringify({ title: transcript.title, level, segments: transcript.segments }),
      });
      const created: Lesson = {
        ...transcript,
        ...analysis,
        id: crypto.randomUUID(),
        level,
        createdAt: new Date().toISOString(),
        known: [],
      };
      // 저장에 실패해도 방금 만든 학습 자료는 보여준다.
      setLesson(created);
      window.scrollTo(0, 0);
      setUrl("");
      setPasted("");
      setPasting(false);
      await store.save(created);
      await refresh();
    } catch (reason) {
      fail(reason);
    } finally {
      setStep("idle");
    }
  }

  async function open(id: string) {
    setError("");
    try {
      setLesson(await store.get(id));
      window.scrollTo(0, 0);
    } catch (reason) {
      fail(reason);
    }
  }

  async function remove(item: LessonMeta) {
    if (!confirm(`"${item.title}" 학습을 지울까요?`)) return;
    try {
      await store.remove(item.id);
      await refresh();
    } catch (reason) {
      fail(reason);
    }
  }

  function toggleKnown(term: string) {
    if (!lesson) return;
    const known = lesson.known.includes(term)
      ? lesson.known.filter((item) => item !== term)
      : [...lesson.known, term];
    const next = { ...lesson, known };
    setLesson(next);
    // 순서대로 저장해 빠르게 눌러도 마지막 상태가 남게 한다.
    saving.current = saving.current.then(() => store.save(next)).catch(fail);
  }

  function unlock(event: FormEvent) {
    event.preventDefault();
    savePassword(password);
    setPassword("");
    setLocked(false);
    setError("");
    void refresh();
  }

  const busy = step !== "idle";

  return (
    <div className="shell">
      <header className="top">
        <button className="brand" onClick={() => { setLesson(null); setError(""); }}>
          튜브 <mark>잉글리시</mark>
        </button>
        {lesson && <button className="quiet" onClick={() => { setLesson(null); setError(""); }}>다른 영상 공부하기</button>}
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      {locked && (
        <form className="unlock" onSubmit={unlock}>
          <label htmlFor="password">접속 비밀번호</label>
          <div className="row">
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="primary">확인</button>
          </div>
        </form>
      )}

      {lesson ? (
        <LessonView key={lesson.id} lesson={lesson} onToggleKnown={toggleKnown} />
      ) : (
        <main>
          <h1>보고 싶은 영상으로<br />영어를 공부하세요</h1>
          <form className="start" onSubmit={start}>
            <label htmlFor="url">유튜브 영상 주소</label>
            <input id="url" inputMode="url" autoComplete="off" placeholder="https://www.youtube.com/watch?v=…" required value={url} disabled={busy} onChange={(e) => setUrl(e.target.value)} />

            <fieldset disabled={busy}>
              <legend>내 영어 수준</legend>
              {(Object.keys(LEVELS) as Level[]).map((key) => (
                <label key={key} className="choice">
                  <input type="radio" name="level" checked={level === key} onChange={() => setLevel(key)} />
                  <span>{LEVELS[key]}</span>
                </label>
              ))}
            </fieldset>

            {pasting && (
              <div className="paste">
                <label htmlFor="captions">자막 붙여넣기</label>
                <p>유튜브 영상 설명에서 ‘스크립트 표시’를 누르고, 나온 내용을 모두 복사해 붙여넣으세요. SRT, VTT 파일 내용도 됩니다.</p>
                <textarea id="captions" rows={8} value={pasted} disabled={busy} onChange={(e) => setPasted(e.target.value)} />
              </div>
            )}

            <div className="row">
              <button className="primary" disabled={busy}>{busy ? "만드는 중…" : "학습 자료 만들기"}</button>
              <button type="button" className="quiet" disabled={busy} onClick={() => setPasting(!pasting)}>
                {pasting ? "자막 자동으로 가져오기" : "자막 직접 붙여넣기"}
              </button>
            </div>
            <p className="status" role="status">
              {step === "captions" && "영어 자막을 가져오고 있어요."}
              {step === "analysis" && "중요한 문장과 단어를 고르고 있어요. 긴 영상은 몇 분 걸릴 수 있으니 창을 닫지 마세요."}
            </p>
          </form>

          {lessons.length > 0 && (
            <section className="history">
              <h2>지난 학습</h2>
              <ul>
                {lessons.map((item) => (
                  <li key={item.id}>
                    <button className="open" onClick={() => open(item.id)}>
                      <img src={`https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`} alt="" width={112} height={63} loading="lazy" />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{LEVELS[item.level]} · {new Date(item.createdAt).toLocaleDateString("ko-KR")}</small>
                      </span>
                    </button>
                    <button className="quiet" aria-label={`${item.title} 삭제`} onClick={() => remove(item)}>삭제</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      )}
    </div>
  );
}
