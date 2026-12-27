import type { Lesson, LessonMeta } from "./types.ts";

const PASSWORD_KEY = "tube-english:password";
const LESSONS_KEY = "tube-english:lessons";

export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export const savePassword = (password: string) => localStorage.setItem(PASSWORD_KEY, password);

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "x-app-password": encodeURIComponent(localStorage.getItem(PASSWORD_KEY) ?? ""),
      },
    });
  } catch {
    throw new ApiError("서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const fallback = response.status === 504 ? "분석 시간이 초과됐어요. 더 짧은 영상으로 시도해 주세요." : "요청을 처리하지 못했어요.";
    throw new ApiError(body?.error ?? fallback, body?.code);
  }
  return body as T;
}

export type Store = {
  list(): Promise<LessonMeta[]>;
  get(id: string): Promise<Lesson>;
  save(lesson: Lesson): Promise<void>;
  remove(id: string): Promise<void>;
};

const cloudStore: Store = {
  list: () => api("/api/lessons"),
  get: (id) => api(`/api/lessons/${id}`),
  save: async (lesson) => {
    await api(`/api/lessons/${lesson.id}`, { method: "PUT", body: JSON.stringify(lesson) });
  },
  remove: async (id) => {
    await api(`/api/lessons/${id}`, { method: "DELETE" });
  },
};

const readLocal = (): Lesson[] => {
  try {
    return JSON.parse(localStorage.getItem(LESSONS_KEY) ?? "[]");
  } catch {
    return [];
  }
};
const writeLocal = (lessons: Lesson[]) => {
  try {
    localStorage.setItem(LESSONS_KEY, JSON.stringify(lessons));
  } catch {
    throw new ApiError("브라우저 저장 공간이 부족해요. 지난 학습을 지운 뒤 다시 시도해 주세요.");
  }
};

const localStore: Store = {
  list: async () => readLocal(),
  get: async (id) => {
    const lesson = readLocal().find((item) => item.id === id);
    if (!lesson) throw new ApiError("학습 기록을 찾을 수 없어요.");
    return lesson;
  },
  save: async (lesson) => {
    const lessons = readLocal();
    const at = lessons.findIndex((item) => item.id === lesson.id);
    if (at >= 0) lessons[at] = lesson;
    else lessons.unshift(lesson);
    writeLocal(lessons);
  },
  remove: async (id) => writeLocal(readLocal().filter((item) => item.id !== id)),
};

export const getStore = (cloud: boolean) => (cloud ? cloudStore : localStore);

export function speak(text: string) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  speechSynthesis.speak(utterance);
}
