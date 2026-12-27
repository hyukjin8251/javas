import { lessonsTable } from "@/lib/db";
import { handle } from "@/lib/server";

export function GET(request: Request) {
  return handle(request, async () => {
    const { data, error } = await lessonsTable()
      .select("id, videoId:data->>videoId, title:data->>title, level:data->>level, createdAt:data->>createdAt")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return data;
  });
}
