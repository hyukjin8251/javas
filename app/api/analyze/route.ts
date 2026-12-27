import { analyze } from "@/lib/analyze";
import { AnalyzeRequest } from "@/lib/schemas";
import { handle, readJson, UserError } from "@/lib/server";

export const maxDuration = 300;

export function POST(request: Request) {
  return handle(request, async () => {
    const body = AnalyzeRequest.safeParse(await readJson(request));
    if (!body.success) throw new UserError("자막 형식이 올바르지 않아요.");
    return analyze(body.data.title, body.data.segments, body.data.level);
  });
}
