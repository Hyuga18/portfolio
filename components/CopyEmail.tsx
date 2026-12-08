"use client";

import { useEffect, useRef, useState } from "react";

type CopyEmailProps = {
  email: string;
};

export function CopyEmail({ email }: CopyEmailProps) {
  const emailRef = useRef<HTMLAnchorElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptRef = useRef(0);
  const [status, setStatus] = useState("");

  useEffect(() => {
    return () => {
      attemptRef.current = -1;
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function selectEmailText() {
    const node = emailRef.current;
    if (!node) {
      return;
    }
    const selection = window.getSelection();
    if (!selection) {
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  async function handleCopy() {
    const attempt = ++attemptRef.current;

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    try {
      const writeText =
        typeof navigator !== "undefined"
          ? navigator.clipboard?.writeText
          : undefined;
      if (writeText) {
        await writeText.call(navigator.clipboard, email);
        if (attemptRef.current !== attempt) {
          return;
        }
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current);
        }
        setStatus("Copied");
        timerRef.current = setTimeout(() => {
          setStatus("");
          timerRef.current = null;
        }, 2000);
        return;
      }
    } catch {
      if (attemptRef.current !== attempt) {
        return;
      }
    }

    selectEmailText();
    setStatus("Press Ctrl+C / ⌘C to copy");
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <a
        ref={emailRef}
        href={`mailto:${email}`}
        className="type-subhead inline-block max-w-full break-words py-2.5 leading-[1.1] text-ink underline decoration-2 underline-offset-[0.14em] transition-colors duration-150 hover:text-muted motion-reduce:transition-none"
      >
        {email}
      </a>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={handleCopy} className="btn-primary">
          Copy email
        </button>

        <span
          role="status"
          aria-live="polite"
          className="min-h-6 text-base font-semibold text-ink"
        >
          {status}
        </span>
      </div>
    </div>
  );
}
