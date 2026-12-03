export type ThemeChoice = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_KEY = "theme";

const THEME_CYCLE: Record<ThemeChoice, ThemeChoice> = {
  system: "light",
  light: "dark",
  dark: "system",
};

export function isThemeChoice(value: string | null): value is ThemeChoice {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveTheme(
  choice: ThemeChoice,
  systemDark: boolean,
): ResolvedTheme {
  if (choice === "light" || choice === "dark") {
    return choice;
  }
  return systemDark ? "dark" : "light";
}

export function readStoredTheme(
  storage: Pick<Storage, "getItem"> | null,
): ThemeChoice {
  if (!storage) {
    return "system";
  }
  try {
    const raw = storage.getItem(THEME_KEY);
    return isThemeChoice(raw) ? raw : "system";
  } catch {
    return "system";
  }
}

export function writeStoredTheme(
  choice: ThemeChoice,
  storage: Pick<Storage, "setItem" | "removeItem"> | null,
): boolean {
  if (!storage) {
    return false;
  }
  try {
    if (choice === "system") {
      storage.removeItem(THEME_KEY);
    } else {
      storage.setItem(THEME_KEY, choice);
    }
    return true;
  } catch {
    return false;
  }
}

export function nextThemeChoice(choice: ThemeChoice): ThemeChoice {
  return THEME_CYCLE[choice];
}

export function getSystemDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

export const themeInitScript = `(function(){var r=document.documentElement;r.classList.add("js");var c="system";try{var v=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(v==="light"||v==="dark"||v==="system")c=v;}catch(e){}var d=false;try{d=!!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);}catch(e){}r.dataset.theme=c==="system"?(d?"dark":"light"):c;var op=false;try{op=sessionStorage.getItem("opening")==="1";}catch(e){}if(!op){var ev=["pointerdown","keydown","wheel","touchstart"];function s(){r.dataset.openingSkipped="1";try{sessionStorage.setItem("opening","1");}catch(e){}for(var i=0;i<ev.length;i++)window.removeEventListener(ev[i],s,true);}for(var i=0;i<ev.length;i++)window.addEventListener(ev[i],s,{passive:true,capture:true});}})();`;
