import { existsSync } from "node:fs";
import path from "node:path";

// shortcut: guards missing public assets until Tasks 5 and 9 generate them; delete once committed.
export function publicAssetExists(publicSrc: string): boolean {
  const relative = publicSrc.replace(/^\/+/, "");
  return existsSync(path.join(process.cwd(), "public", relative));
}
