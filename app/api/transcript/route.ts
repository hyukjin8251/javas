import { handle, UserError } from "@/lib/server";
import { getTranscript } from "@/lib/transcript";
import { parseVideoId } from "@/lib/youtube";

export const maxDuration = 60;

export function GET(request: Request) {
  return handle(request, async () => {
    const videoId = parseVideoId(new URL(request.url).searchParams.get("v") ?? "");
    if (!videoId) throw new UserError("유튜브 주소를 확인해 주세요.");
    return getTranscript(videoId);
  });
}
