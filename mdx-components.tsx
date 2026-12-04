import type { MDXComponents } from "mdx/types";
import Image from "next/image";
import Link from "next/link";
import {
  isValidElement,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

const linkClassName =
  "font-semibold text-ink underline decoration-2 underline-offset-4 transition-colors duration-150 hover:text-accent motion-reduce:transition-none";
const h2ClassName = "type-subhead mt-14 mb-4 text-ink first:mt-0";

const INTERNAL_ORIGIN = "https://internal.invalid";
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

function isSafeExternalUrl(href: string): boolean {
  if (CONTROL_CHAR_RE.test(href)) {
    return false;
  }

  try {
    const parsed = new URL(href);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeInternalPath(href: string): boolean {
  if (!href.startsWith("/") || CONTROL_CHAR_RE.test(href) || href.includes("\\")) {
    return false;
  }

  try {
    return new URL(href, INTERNAL_ORIGIN).origin === INTERNAL_ORIGIN;
  } catch {
    return false;
  }
}

function parsePositiveDimension(
  value: string | number | undefined,
  fallback: number,
): number {
  if (value === undefined || value === "") {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
}

function extractHeadingText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractHeadingText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractHeadingText(node.props.children);
  }
  return "";
}

function slugifyHeading(node: ReactNode): string | undefined {
  const slug = extractHeadingText(node)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || undefined;
}

function createHeading2(idPrefix?: string) {
  return function Heading2({ children, id }: ComponentPropsWithoutRef<"h2">) {
    const slug = id?.trim() || slugifyHeading(children);
    const resolvedId = slug
      ? idPrefix && !slug.startsWith(`${idPrefix}-`)
        ? `${idPrefix}-${slug}`
        : slug
      : undefined;

    return (
      <h2 id={resolvedId} className={h2ClassName}>
        {children}
      </h2>
    );
  };
}

const baseComponents: MDXComponents = {
  h2: createHeading2(),
  h3: ({ children }) => (
    <h3 className="mt-8 mb-3 text-lg font-semibold text-ink">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="mt-5 max-w-[62ch] text-lg leading-[1.55] text-ink first:mt-0 has-[img]:max-w-none">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="mt-5 max-w-[62ch] list-disc space-y-2.5 pl-6 text-lg leading-[1.55] text-ink">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-5 max-w-[62ch] list-decimal space-y-2.5 pl-6 text-lg leading-[1.55] text-ink">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="surface-band mt-6 max-w-[62ch] p-6 text-lg leading-[1.55] text-ink">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="surface-band mt-6 max-w-full overflow-x-auto p-5 font-mono text-base leading-[1.55] text-ink [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="surface-band px-1.5 py-0.5 font-mono text-base text-ink">
      {children}
    </code>
  ),
  a: ({ href, children }: ComponentPropsWithoutRef<"a">) => {
    if (!href) {
      return <span className="text-ink">{children}</span>;
    }

    if (isSafeExternalUrl(href)) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClassName}
        >
          {children}
        </a>
      );
    }

    if (isSafeInternalPath(href)) {
      return (
        <Link href={href} className={linkClassName}>
          {children}
        </Link>
      );
    }

    if (
      !CONTROL_CHAR_RE.test(href) &&
      (href.startsWith("#") || href.startsWith("mailto:"))
    ) {
      return (
        <a href={href} className={linkClassName}>
          {children}
        </a>
      );
    }

    return <span className="text-ink">{children}</span>;
  },
  img: ({ src, alt = "", width, height }: ComponentPropsWithoutRef<"img">) => {
    if (!src || typeof src !== "string" || !isSafeInternalPath(src)) {
      return null;
    }

    const parsedWidth = parsePositiveDimension(width, 1440);
    const parsedHeight = parsePositiveDimension(height, 900);

    return (
      <span className="surface-band my-10 block overflow-hidden">
        <Image
          src={src}
          alt={alt}
          width={parsedWidth}
          height={parsedHeight}
          sizes="(min-width: 1440px) 980px, (min-width: 1024px) 72vw, 100vw"
          className="h-auto w-full [[data-theme=dark]_&]:brightness-[0.94]"
        />
      </span>
    );
  },
};

export function createMDXComponents(idPrefix?: string): MDXComponents {
  if (!idPrefix) {
    return baseComponents;
  }

  return {
    ...baseComponents,
    h2: createHeading2(idPrefix),
  };
}

export function useMDXComponents(): MDXComponents {
  return baseComponents;
}
