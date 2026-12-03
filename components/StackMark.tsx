import type { StackLayer } from "@/content/projects";

type StackMarkProps = {
  layers: readonly StackLayer[];
  size?: number;
  className?: string;
};

function layerStyle(active: boolean, fillOpacity: number, strokeWidth: number) {
  return {
    fill: active ? "var(--accent)" : "none",
    fillOpacity: active ? fillOpacity : undefined,
    stroke: active ? "var(--accent)" : "var(--muted)",
    strokeWidth,
    strokeOpacity: active ? 1 : 0.45,
    strokeDasharray: active ? undefined : "2.5 2.5",
  } as const;
}

export function StackMark({ layers, size = 44, className }: StackMarkProps) {
  const hasInterface = layers.includes("interface");
  const hasApi = layers.includes("api");
  const hasData = layers.includes("data");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <g data-layer="data" data-active={String(hasData)}>
        <path
          d="M11 35.5v3.5c0 2.76 5.82 5 13 5s13-2.24 13-5v-3.5"
          strokeLinejoin="round"
          {...layerStyle(hasData, 0.72, 1.6)}
        />
        <ellipse
          cx="24"
          cy="35.5"
          rx="13"
          ry="4.8"
          {...layerStyle(hasData, 0.24, 1.6)}
        />
      </g>

      <g data-layer="api" data-active={String(hasApi)}>
        <path
          d="M9 24.5v3.2L24 33.7l15-6v-3.2L24 30.5 9 24.5Z"
          strokeLinejoin="round"
          {...layerStyle(hasApi, 0.8, 1.4)}
        />
        <path
          d="M24 18.5 39 24.5 24 30.5 9 24.5 24 18.5Z"
          strokeLinejoin="round"
          {...layerStyle(hasApi, 0.24, 1.6)}
        />
      </g>

      <g data-layer="interface" data-active={String(hasInterface)}>
        <path
          d="M9 12.2v2L24 20.2l15-6v-2L24 18.2 9 12.2Z"
          strokeLinejoin="round"
          {...layerStyle(hasInterface, 0.85, 1.3)}
        />
        <path
          d="M24 6.2 39 12.2 24 18.2 9 12.2 24 6.2Z"
          strokeLinejoin="round"
          {...layerStyle(hasInterface, 0.28, 1.6)}
        />
      </g>
    </svg>
  );
}
