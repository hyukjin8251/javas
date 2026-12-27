import { ProxyAgent, fetch as proxiedFetch } from "undici";
import {
  fetchTranscript,
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptNotAvailableError,
  YoutubeTranscriptNotAvailableLanguageError,
  type FetchParams,
  type TranscriptConfig,
} from "youtube-transcript-plus";
import { cleanText } from "./captions.ts";
import { UserError } from "./server.ts";
import type { Transcript } from "./types.ts";

function proxyConfig(): TranscriptConfig {
  const proxy = process.env.YT_PROXY_URL;
  if (!proxy) return {};
  const dispatcher = new ProxyAgent(proxy);
  const viaProxy = async ({ url, method, body, headers, lang, userAgent, signal }: FetchParams) =>
    (await proxiedFetch(url, {
      dispatcher,
      method,
      body,
      signal,
      headers: {
        ...(lang && { "Accept-Language": lang }),
        ...(userAgent && { "User-Agent": userAgent }),
        ...headers,
      },
    })) as unknown as Response;
  return { videoFetch: viaProxy, playerFetch: viaProxy, transcriptFetch: viaProxy };
}

export async function getTranscript(videoId: string): Promise<Transcript> {
  const config = { ...proxyConfig(), retries: 1, signal: AbortSignal.timeout(30_000) };
  const load = (lang: string) => fetchTranscript(videoId, { ...config, lang, videoDetails: true });

  try {
    const result = await load("en").catch((error) => {
      // "en"은 없지만 en-US, en-GB 자막이 있는 영상이 많다.
      const variant =
        error instanceof YoutubeTranscriptNotAvailableLanguageError &&
        error.availableLangs.find((lang) => /^en\b/i.test(lang));
      if (variant) return load(variant);
      throw error;
    });
    const segments = result.segments
      .map((segment) => ({ start: segment.offset, text: cleanText(segment.text) }))
      .filter((segment) => segment.text);
    if (!segments.length) throw new Error("YouTube returned an empty transcript");
    return {
      videoId,
      title: result.videoDetails.title || videoId,
      author: result.videoDetails.author || "",
      segments,
    };
  } catch (error) {
    if (error instanceof YoutubeTranscriptNotAvailableLanguageError) {
      throw new UserError("이 영상에는 영어 자막이 없어요. 영어 자막이 있는 영상을 골라 주세요.", 404, "paste");
    }
    if (
      error instanceof YoutubeTranscriptDisabledError ||
      error instanceof YoutubeTranscriptNotAvailableError
    ) {
      throw new UserError(
        "자막을 찾지 못했어요. 유튜브에서 자막이 보인다면 아래에 직접 붙여넣어 주세요.",
        404,
        "paste",
      );
    }
    console.error("transcript fetch failed", error);
    throw new UserError(
      "유튜브가 자막 요청을 막았어요. 아래에 자막을 직접 붙여넣으면 계속할 수 있어요.",
      502,
      "paste",
    );
  }
}
