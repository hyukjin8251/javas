import { App } from "@/components/App";
import { hasDatabase } from "@/lib/db";

// 환경변수를 빌드 시점이 아니라 요청 시점에 읽는다.
export const dynamic = "force-dynamic";

export default function Page() {
  return <App cloud={hasDatabase()} />;
}
