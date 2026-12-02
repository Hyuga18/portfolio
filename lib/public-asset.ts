import { existsSync } from "node:fs";
import path from "node:path";

// shortcut: guards missing portrait in About until Task 5 generates public/me.png; delete once committed.
export function publicAssetExists(publicSrc: string): boolean {
  const relative = publicSrc.replace(/^\/+/, "");
  return existsSync(path.join(process.cwd(), "public", relative));
}
