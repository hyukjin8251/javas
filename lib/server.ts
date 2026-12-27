import { createHash, timingSafeEqual } from "node:crypto";

export class UserError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const digest = (value: string) => createHash("sha256").update(value).digest();

function checkAccess(request: Request) {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    // 공개 배포에서 비밀번호가 없으면 누구나 API 요금을 발생시킬 수 있으므로 막는다.
    if (process.env.VERCEL) {
      throw new UserError("서버에 APP_PASSWORD 환경변수를 설정한 뒤 다시 배포해 주세요.", 503);
    }
    return;
  }
  const given = decodeURIComponent(request.headers.get("x-app-password") ?? "");
  if (!timingSafeEqual(digest(given), digest(password))) {
    throw new UserError("비밀번호를 확인해 주세요.", 401, "password");
  }
}

/** 접근 확인과 오류 응답을 공통으로 처리한다. */
export async function handle(request: Request, run: () => Promise<unknown>): Promise<Response> {
  try {
    checkAccess(request);
    return Response.json(await run());
  } catch (error) {
    if (error instanceof UserError) {
      return Response.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error(error);
    return Response.json({ error: "서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new UserError("요청 형식이 올바르지 않아요.");
  }
}
