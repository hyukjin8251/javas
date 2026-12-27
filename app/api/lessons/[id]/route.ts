import { lessonsTable } from "@/lib/db";
import { LessonSchema } from "@/lib/schemas";
import { handle, readJson, UserError } from "@/lib/server";

type Context = { params: Promise<{ id: string }> };

const lessonId = async ({ params }: Context) => {
  const id = LessonSchema.shape.id.safeParse((await params).id);
  if (!id.success) throw new UserError("학습 기록을 찾을 수 없어요.", 404);
  return id.data;
};

export function GET(request: Request, context: Context) {
  return handle(request, async () => {
    const { data, error } = await lessonsTable().select("data").eq("id", await lessonId(context)).maybeSingle();
    if (error) throw error;
    if (!data) throw new UserError("학습 기록을 찾을 수 없어요.", 404);
    return data.data;
  });
}

export function PUT(request: Request, context: Context) {
  return handle(request, async () => {
    const id = await lessonId(context);
    const body = LessonSchema.safeParse(await readJson(request));
    if (!body.success || body.data.id !== id) throw new UserError("학습 기록 형식이 올바르지 않아요.");
    const { error } = await lessonsTable().upsert({ id, data: body.data, created_at: body.data.createdAt });
    if (error) throw error;
    return { ok: true };
  });
}

export function DELETE(request: Request, context: Context) {
  return handle(request, async () => {
    const { error } = await lessonsTable().delete().eq("id", await lessonId(context));
    if (error) throw error;
    return { ok: true };
  });
}
