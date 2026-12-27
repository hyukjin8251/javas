import { createClient } from "@supabase/supabase-js";
import { UserError } from "./server.ts";

export const hasDatabase = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

export function lessonsTable() {
  if (!hasDatabase()) throw new UserError("Supabase가 설정되지 않았어요.", 501);
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  }).from("lessons");
}
