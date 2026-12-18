"use client";

import {
  type CSSProperties,
  Fragment,
  type PointerEvent,
  useEffect,
  useId,
  useState,
} from "react";
import { cn } from "@/lib/utils";

interface InkFeatureCopy {
  description: string;
  title: string;
}
interface InkFeatures {
  collaboration: InkFeatureCopy;
  insights: InkFeatureCopy & { values: number[]; forecastFrom: number };
  integrations: InkFeatureCopy & { tools: string[] };
  reports: InkFeatureCopy;
  tag: string;
  title: string;
}

interface InkOrbitFeaturesProps {
  brand?: string;
  className?: string;
  collaboration?: { [K in keyof InkFeatureCopy]?: InkFeatureCopy[K] };
  insights?: {
    [K in keyof InkFeatures["insights"]]?: InkFeatures["insights"][K];
  };
  integrations?: {
    [K in keyof InkFeatures["integrations"]]?: InkFeatures["integrations"][K];
  };
  reports?: { [K in keyof InkFeatureCopy]?: InkFeatureCopy[K] };
  style?: CSSProperties;
  tag?: string;
  theme?: "light" | "dark" | "auto";
  title?: string;
}

function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

function chartPaths(values: number[], w: number, h: number, pad: number) {
  const n = values.length;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map(
    (v, i) =>
      [
        pad + (n < 2 ? 0 : (i / (n - 1)) * (w - pad * 2)),
        h - pad - ((v - lo) / span) * (h - pad * 2),
      ] as [number, number]
  );
  let line = "";
  pts.forEach(([x, y], i) => {
    if (i === 0) {
      line = `M${x.toFixed(1)},${y.toFixed(1)}`;
      return;
    }
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    line += ` C${cx.toFixed(1)},${py.toFixed(1)} ${cx.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = n
    ? `${line} L${pts[n - 1][0].toFixed(1)},${h - pad} L${pts[0][0].toFixed(1)},${h - pad} Z`
    : "";
  return { line, area, points: pts };
}

function nearestIndex(xs: number[], x: number): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) {
    if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) {
      best = i;
    }
  }
  return best;
}

function parseTitle(s: string): { text: string; muted: boolean }[][] {
  return s.split(/\n|\\n/).map((line) => {
    const out: { text: string; muted: boolean }[] = [];
    line.split("*").forEach((text, i) => {
      if (text) {
        out.push({ text, muted: i % 2 === 1 });
      }
    });
    return out;
  });
}

const D_FEATURES: InkFeatures = {
  tag: "",
  title: "What it edits",
  collaboration: {
    title: "Text",
    description: "Headings, paragraphs, lists, quotes and task lists.",
  },
  reports: {
    title: "Tables",
    description: "Keep the same columns as the page.",
  },
  integrations: {
    title: "Code, images and more",
    description:
      "Code blocks keep their language and colors. Images get a description and title. File settings open as a form.",
    tools: ["Code", "Images", "File settings", "Components"],
  },
  insights: {
    title: "Components stay yours",
    description:
      "Edit the settings at the top of the file. Components and imports stay as written.",
    values: [22, 26, 24, 31, 29, 36, 34, 41, 39, 47, 52, 58],
    forecastFrom: 8,
  },
};

export default function InkOrbitFeatures({
  theme = "auto",
  brand = "Onpage",
  tag = D_FEATURES.tag,
  title = D_FEATURES.title,
  collaboration,
  reports,
  integrations,
  insights,
  className = "",
  style,
}: InkOrbitFeaturesProps) {
  const uid = `ib${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const F: InkFeatures = {
    tag,
    title,
    collaboration: { ...D_FEATURES.collaboration, ...collaboration },
    reports: { ...D_FEATURES.reports, ...reports },
    integrations: { ...D_FEATURES.integrations, ...integrations },
    insights: { ...D_FEATURES.insights, ...insights },
  };

  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener?.("change", sync);
    return () => motion.removeEventListener?.("change", sync);
  }, []);

  return (
    <div className={cn("ib-root", className)} data-theme={theme} style={style}>
      <style>{IB_CSS}</style>
      <div className="ib-shell">
        <section aria-labelledby={`${uid}feat`} className="ib-sec">
          <div className="ib-head" id={`${uid}feat`}>
            {F.tag && <span className="ib-tag">{F.tag}</span>}
            <Title text={F.title} />
          </div>
          <div className="ib-bento">
            <FlowCard brand={brand} features={F} reduced={reduced} uid={uid} />
            <IntegrationsCard copy={F.integrations} reduced={reduced} />
            <InsightsCard copy={F.insights} reduced={reduced} uid={uid} />
          </div>
        </section>
      </div>
    </div>
  );
}

function Brackets() {
  return (
    <>
      <span aria-hidden="true" className="ib-c ib-c-tl" />
      <span aria-hidden="true" className="ib-c ib-c-tr" />
      <span aria-hidden="true" className="ib-c ib-c-bl" />
      <span aria-hidden="true" className="ib-c ib-c-br" />
    </>
  );
}

function Title({
  text,
  className = "ib-h2",
  as = "h2",
}: {
  text: string;
  className?: string;
  as?: "h2" | "h3";
}) {
  const Tag = as;
  const lines = parseTitle(text).map((line, i) => (
    <span className="ib-title-line" key={i}>
      {line.map((run, j) => (
        <Fragment key={j}>
          {run.muted ? (
            <span className="ib-muted ib-inline">{run.text}</span>
          ) : (
            run.text
          )}
        </Fragment>
      ))}
    </span>
  ));
  return (
    <Tag className={className}>
      {as === "h2" ? (
        <span className="ib-tilt">
          <span className="ib-tilt-handle ib-tilt-tl" />
          <span className="ib-tilt-handle ib-tilt-tr" />
          <span className="ib-tilt-handle ib-tilt-bl" />
          <span className="ib-tilt-handle ib-tilt-br" />
          {lines}
        </span>
      ) : (
        lines
      )}
    </Tag>
  );
}

function Mark({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width={size}
    >
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
    </svg>
  );
}

function ToolGlyph({ index }: { index: number }) {
  const k = index % 6;
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.4"
    >
      {k === 0 && <path d="M-6 -4h12M-6 0h9M-6 4h7" />}
      {k === 1 && (
        <>
          <rect height="12" rx="1.5" width="12" x="-6" y="-6" />
          <path d="M-6 -2h12M-6 2h12M-1.5 -6v12" />
        </>
      )}
      {k === 2 && <path d="M-2 -5 -6 0l4 5M2 -5 6 0l-4 5" />}
      {k === 3 && (
        <>
          <rect height="11" rx="1.5" width="13" x="-6.5" y="-5.5" />
          <circle cx="-2.3" cy="-2" r="1.1" />
          <path d="M-5.5 3 -1.5 -1l3 2.5 1.8-1.5 3.2 3" />
        </>
      )}
      {k === 4 && (
        <>
          <path d="M-4.5 -6.5h6l3 3v10h-9z" />
          <path d="M-2 0h4.5M-2 3h4.5" />
        </>
      )}
      {k === 5 && (
        <>
          <path d="M-5 -4 -2 -6v12l-3 -2zM5 -4 2 -6v12l3 -2z" />
          <path d="M-0.8 -2.5 -2 0l1.2 2.5M0.8 -2.5 2 0 0.8 2.5" />
        </>
      )}
    </g>
  );
}

const RAYS = [
  "M320,110 L90.434,-12.063 L107.02,-39.13Z",
  "M320,110 L159.928,-94.883 L186.09,-112.863Z",
  "M320,110 L257.1,-142.277 L288.314,-148.062Z",
  "M320,110 L382.9,-142.277 L413.176,-132.731Z",
  "M320,110 L480.072,-94.883 L503.848,-73.848Z",
  "M320,110 L549.566,-12.063 L562.731,16.824Z",
];

function FlowCard({
  brand,
  features,
  uid,
  reduced,
}: {
  brand: string;
  features: InkFeatures;
  uid: string;
  reduced: boolean;
}) {
  const [side, setSide] = useState("" as "" | "left" | "right");
  const team = [
    { x: 58, y: 38, name: "Text" },
    { x: 104, y: 22, name: "Tables" },
    { x: 150, y: 40, name: "Code" },
    { x: 46, y: 92, name: "Images" },
    { x: 146, y: 114, name: "Front matter" },
  ];
  const L1 = "M117,67 C196,67 210,100 262,100";
  const L2 = "M117,73 C186,73 206,120 262,120";
  const R1 = "M378,100 C412,100 418,86 450,86";
  const R2 = "M378,120 C412,120 418,134 450,134";
  const wordmark = brand.toLowerCase();
  const rays = `${uid}rays`;
  const glow = `${uid}glow`;
  return (
    <div className="ib-frame ib-frame-hover ib-wide">
      <Brackets />
      <div className="ib-card ib-card-flush">
        <svg
          aria-label={`Editable blocks open through ${brand} and save to the MDX file`}
          className="ib-diagram"
          role="img"
          viewBox="0 0 640 178"
        >
          <defs>
            <radialGradient
              cx="320"
              cy="110"
              gradientUnits="userSpaceOnUse"
              id={glow}
              r="190"
            >
              <stop offset="0" stopColor="var(--ib-raise)" stopOpacity="1" />
              <stop offset="1" stopColor="var(--ib-raise)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={rays} x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0"
                stopColor="var(--ib-line-strong)"
                stopOpacity=".55"
              />
              <stop
                offset="1"
                stopColor="var(--ib-line-strong)"
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          <rect fill={`url(#${glow})`} height="178" width="640" x="0" y="0" />
          {RAYS.map((d) => (
            <path d={d} fill={`url(#${rays})`} key={d} opacity=".5" />
          ))}

          <g
            onMouseEnter={() => setSide("left")}
            onMouseLeave={() => setSide("")}
          >
            <rect fill="transparent" height="130" width="170" x="20" y="8" />
            {team.map((m, i) => (
              <line
                key={`l${i}`}
                stroke="var(--ib-line-strong)"
                strokeDasharray="2 3"
                x1={m.x}
                x2="104"
                y1={m.y}
                y2="70"
              />
            ))}
            <g transform="translate(91,57)">
              <rect className="ib-node" height="26" rx="5" width="26" />
              <g className="ib-ink" transform="translate(5,5)">
                <Mark size={16} />
              </g>
            </g>
            {team.map((m, i) => (
              <g
                aria-label={m.name}
                className="ib-av"
                key={i}
                role="img"
                tabIndex={0}
              >
                <g transform={`translate(${m.x},${m.y})`}>
                  <rect
                    className="ib-node"
                    height="22"
                    rx="5.5"
                    width="22"
                    x="-11"
                    y="-11"
                  />
                  <g className="ib-ink" transform="scale(0.85)">
                    <ToolGlyph index={i} />
                  </g>
                </g>
                <circle
                  className={i === 4 ? undefined : "ib-presence"}
                  cx={m.x + 8}
                  cy={m.y + 8}
                  fill={i === 4 ? "var(--ib-faint)" : "#22c55e"}
                  r="2.6"
                  stroke="var(--ib-paper)"
                />
                <g
                  className="ib-av-tip"
                  transform={`translate(${m.x},${m.y - 18})`}
                >
                  <rect
                    fill="var(--ib-inv)"
                    height="14"
                    rx="2"
                    width={m.name.length * 4.9 + 12}
                    x={-m.name.length * 2.45 - 6}
                    y="-9"
                  />
                  <text
                    fill="var(--ib-inv-ink)"
                    fontFamily="var(--ib-sans)"
                    fontSize="7.5"
                    textAnchor="middle"
                    x="0"
                    y="1"
                  >
                    {m.name}
                  </text>
                </g>
              </g>
            ))}
          </g>

          {[L1, L2].map((d, i) => (
            <path
              className={cn(
                "ib-flow",
                side === "left" && "ib-flow-on",
                i && "ib-dash"
              )}
              d={d}
              key={d}
            />
          ))}
          {[R1, R2].map((d, i) => (
            <path
              className={cn(
                "ib-flow",
                side === "right" && "ib-flow-on",
                i && "ib-dash"
              )}
              d={d}
              key={d}
            />
          ))}
          {!reduced &&
            [L1, L2, R1, R2].map((d, i) => (
              <circle className="ib-pkt" key={`p${i}`} r="2.2">
                <animateMotion
                  begin={`${i * 0.35}s`}
                  dur={`${2.2 + (i % 2) * 0.6}s`}
                  path={d}
                  repeatCount="indefinite"
                />
              </circle>
            ))}

          <g transform="translate(262,88)">
            <rect
              className={reduced ? undefined : "ib-glow"}
              fill="none"
              height="52"
              rx="8"
              stroke="var(--ib-line)"
              width="124"
              x="-4"
              y="-4"
            />
            <rect
              className="ib-node ib-shadow-a"
              height="44"
              rx="6"
              width="116"
            />
            <g className="ib-ink" transform="translate(23,14)">
              <Mark size={16} />
            </g>
            <text
              fill="var(--ib-ink)"
              fontFamily="var(--font-libre-baskerville), Georgia, serif"
              fontSize="13.5"
              fontStyle="italic"
              fontWeight="400"
              letterSpacing="-0.1"
              x="44"
              y="26"
            >
              {wordmark}
            </text>
            <path
              d="M101 18l4 4-4 4"
              fill="none"
              stroke="var(--ib-muted)"
              strokeWidth="1.3"
            />
          </g>

          <g
            onMouseEnter={() => setSide("right")}
            onMouseLeave={() => setSide("")}
          >
            {[2, 1, 0].map((k) => (
              <g
                key={k}
                opacity={1 - k * 0.25}
                transform={`translate(${450 + k * 12},${40 - k * 10})`}
              >
                <g className="ib-sheet">
                  <rect
                    fill="var(--ib-raise)"
                    height="102"
                    rx="3"
                    stroke="var(--ib-line-strong)"
                    width="138"
                  />
                  {k === 0 && (
                    <>
                      <text
                        fill="var(--ib-muted)"
                        fontFamily="var(--ib-mono)"
                        fontSize="7"
                        x="10"
                        y="16"
                      >
                        {"content.mdx"}
                      </text>
                      <rect
                        fill="var(--ib-ink)"
                        height="5"
                        opacity=".75"
                        rx="1"
                        width="64"
                        x="10"
                        y="24"
                      />
                      <rect
                        fill="var(--ib-line-strong)"
                        height="3"
                        rx="1"
                        width="92"
                        x="10"
                        y="33"
                      />
                      <rect
                        fill="var(--ib-line-strong)"
                        height="3"
                        rx="1"
                        width="80"
                        x="10"
                        y="39"
                      />
                      {[18, 26, 14, 30, 22, 34].map((h, j) => (
                        <rect
                          fill="var(--ib-ink)"
                          height={h}
                          key={j}
                          opacity={0.25 + j * 0.12}
                          width="8"
                          x={12 + j * 13}
                          y={92 - h}
                        />
                      ))}
                      <path
                        d="M92 64h34M92 72h28M92 80h32"
                        stroke="var(--ib-line-strong)"
                        strokeWidth="2.5"
                      />
                    </>
                  )}
                </g>
              </g>
            ))}
          </g>
        </svg>
        <div className="ib-wide-copy">
          <div>
            <h3>{features.collaboration.title}</h3>
            <p>{features.collaboration.description}</p>
          </div>
          <div>
            <h3>{features.reports.title}</h3>
            <p>{features.reports.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function IntegrationsCard({
  copy,
  reduced,
}: {
  copy: InkFeatures["integrations"];
  reduced: boolean;
}) {
  const [hover, setHover] = useState(-1);
  const [auto, setAuto] = useState(0);
  useEffect(() => {
    if (reduced || hover >= 0) {
      return;
    }
    const t = setInterval(() => setAuto((a) => (a + 1) % 4), 1700);
    return () => clearInterval(t);
  }, [reduced, hover]);
  let on = auto;
  if (hover >= 0) {
    on = hover;
  } else if (reduced) {
    on = -1;
  }
  const tiles = [
    { x: 66, y: 34 },
    { x: 66, y: 116 },
    { x: 234, y: 34 },
    { x: 234, y: 116 },
  ];
  const path = (i: number) => {
    const t = tiles[i];
    const dir = t.x < 150 ? -1 : 1;
    return `M${150 + dir * 17},75 H${150 + dir * 42} V${t.y} H${t.x - dir * 15}`;
  };
  return (
    <div className="ib-frame ib-frame-hover">
      <Brackets />
      <div className="ib-card">
        <svg
          aria-label="Block types"
          className="ib-diagram"
          role="group"
          viewBox="0 0 300 150"
        >
          {tiles.map((_, i) => (
            <path
              className={cn("ib-flow", on === i && "ib-flow-on")}
              d={path(i)}
              key={i}
            />
          ))}
          {!reduced && on >= 0 && (
            <circle className="ib-pkt" key={on} r="2.2">
              <animateMotion
                dur="1.1s"
                path={path(on)}
                repeatCount="indefinite"
              />
            </circle>
          )}
          <g transform="translate(133,58)">
            <rect
              className="ib-node ib-shadow-b"
              height="34"
              rx="7"
              width="34"
            />
            <g className="ib-ink" transform="translate(8,8)">
              <Mark size={18} />
            </g>
          </g>
          {tiles.map((t, i) => (
            <g
              aria-label={copy.tools[i] ?? "Block"}
              className={cn("ib-tool", on === i && "ib-tool-on")}
              key={i}
              onBlur={() => setHover(-1)}
              onFocus={() => setHover(i)}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(-1)}
              role="img"
              tabIndex={0}
            >
              <rect
                className="ib-node"
                height="30"
                rx="6"
                width="30"
                x={t.x - 15}
                y={t.y - 15}
              />
              <g className="ib-ink" transform={`translate(${t.x},${t.y})`}>
                <ToolGlyph index={i + 2} />
              </g>
              <text
                className="ib-fade"
                fill="var(--ib-muted)"
                fontFamily="var(--ib-sans)"
                fontSize="8"
                opacity={on === i ? 1 : 0}
                textAnchor="middle"
                x={t.x}
                y={t.y + (t.y < 75 ? -21 : 28)}
              >
                {copy.tools[i] ?? ""}
              </text>
            </g>
          ))}
          <text
            fill="var(--ib-faint)"
            fontFamily="var(--ib-mono)"
            fontSize="7"
            textAnchor="middle"
            x="150"
            y="112"
          >
            {on >= 0
              ? `open · ${(copy.tools[on] ?? "").toLowerCase()}`
              : "4 block types"}
          </text>
        </svg>
        <div className="ib-auto">
          <h3>{copy.title}</h3>
          <p>{copy.description}</p>
        </div>
      </div>
    </div>
  );
}

function InsightsCard({
  copy,
  uid,
  reduced,
}: {
  copy: InkFeatures["insights"];
  uid: string;
  reduced: boolean;
}) {
  const [hover, setHover] = useState(-1);
  const W = 300;
  const H = 130;
  const vals = copy.values.length > 1 ? copy.values : [1, 2];
  const { line, area, points } = chartPaths(vals, W, H, 14);
  const split = clamp(copy.forecastFrom, 1, vals.length - 1);
  const fill = `${uid}area`;
  const last = points.at(-1) ?? points[0];
  const i = hover >= 0 ? hover : points.length - 1;
  const p = points[i];
  const pct = Math.round(((vals[i] - vals[0]) / (vals[0] || 1)) * 100);
  const label = `${i >= split ? "mdx" : `blk ${i + 1}`} ${pct >= 0 ? "+" : ""}${pct}%`;
  const onMove = (e: PointerSvgEv) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(
      nearestIndex(
        points.map((q) => q[0]),
        ((e.clientX - r.left) / r.width) * W
      )
    );
  };
  return (
    <div className="ib-frame ib-frame-hover">
      <Brackets />
      <div className="ib-card">
        <svg
          aria-label={copy.title}
          className="ib-diagram ib-chart"
          onPointerLeave={() => setHover(-1)}
          onPointerMove={onMove}
          role="img"
          viewBox={`0 0 ${W} ${H + 6}`}
        >
          <defs>
            <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--ib-ink)" stopOpacity=".12" />
              <stop offset="1" stopColor="var(--ib-ink)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => (
            <line
              key={g}
              stroke="var(--ib-line)"
              x1="14"
              x2={W - 14}
              y1={H * g}
              y2={H * g}
            />
          ))}
          <path d={area} fill={`url(#${fill})`} />
          <path
            d={line}
            fill="none"
            opacity=".85"
            stroke="var(--ib-ink)"
            strokeWidth="1.4"
          />
          <line
            stroke="var(--ib-line-strong)"
            strokeDasharray="2 3"
            x1={points[split][0]}
            x2={points[split][0]}
            y1="10"
            y2={H - 14}
          />
          <text
            fill="var(--ib-faint)"
            fontFamily="var(--ib-mono)"
            fontSize="7"
            textAnchor="end"
            x={points[split][0] - 4}
            y={H - 18}
          >
            MDX
          </text>
          {hover >= 0 && (
            <line
              stroke="var(--ib-ink)"
              strokeOpacity=".35"
              x1={p[0]}
              x2={p[0]}
              y1="8"
              y2={H - 14}
            />
          )}
          {!reduced && hover < 0 && (
            <circle
              className="ib-glow"
              cx={last[0]}
              cy={last[1]}
              fill="var(--ib-ink)"
              opacity=".15"
              r="7"
            />
          )}
          <circle
            cx={p[0]}
            cy={p[1]}
            fill="var(--ib-raise)"
            r="3.2"
            stroke="var(--ib-ink)"
            strokeWidth="1.5"
          />
          <g
            transform={`translate(${clamp(p[0], 40, W - 40)},${p[1] < 34 ? p[1] + 22 : p[1] - 12})`}
          >
            <rect
              fill="var(--ib-inv)"
              height="15"
              rx="2"
              width="60"
              x="-30"
              y="-11"
            />
            <text
              fill="var(--ib-inv-ink)"
              fontFamily="var(--ib-mono)"
              fontSize="7.5"
              textAnchor="middle"
              x="0"
              y="-1"
            >
              {label}
            </text>
          </g>
        </svg>
        <div className="ib-auto">
          <h3>{copy.title}</h3>
          <p>{copy.description}</p>
        </div>
      </div>
    </div>
  );
}

const IB_CSS = `
.ib-root{--ib-page:#efefef;--ib-hatch:rgba(0,0,0,.06);--ib-paper:#fbfbfb;--ib-card:#f4f4f4;--ib-raise:#ffffff;--ib-ink:#151515;--ib-soft:#3d3d3d;--ib-muted:#7b7b7b;--ib-faint:#a8a8a8;--ib-line:#e2e2e2;--ib-line-strong:#cfcfcf;--ib-bracket:#c9c9c9;--ib-inv:#161616;--ib-inv-ink:#f5f5f5;--ib-shadow:0 1px 2px rgba(0,0,0,.05),0 8px 24px -12px rgba(0,0,0,.12);--ib-sans:"Manrope","Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--ib-mono:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;position:relative;width:100%;box-sizing:border-box;background-color:transparent;background-image:none;color:var(--ib-ink);font-family:var(--ib-sans);font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased;padding:0;transition:background-color .45s ease,color .45s ease}
.ib-root[data-theme="dark"],.dark .ib-root[data-theme="auto"]{--ib-page:#0b0b0b;--ib-hatch:rgba(255,255,255,.05);--ib-paper:#121212;--ib-card:#181818;--ib-raise:#1e1e1e;--ib-ink:#eeeeee;--ib-soft:#c9c9c9;--ib-muted:#8d8d8d;--ib-faint:#5d5d5d;--ib-line:#262626;--ib-line-strong:#363636;--ib-bracket:#444444;--ib-inv:#efefef;--ib-inv-ink:#121212;--ib-shadow:0 1px 2px rgba(0,0,0,.4),0 10px 30px -14px rgba(0,0,0,.7)}
.ib-root :where(*){box-sizing:border-box}
.ib-root :focus-visible{outline:2px solid var(--ib-ink);outline-offset:2px}
.ib-root :where(svg){display:block;max-width:none;flex:none}
.ib-root :where(h2,h3,p){margin:0;padding:0;font-size:inherit;font-weight:inherit}
.ib-shell{width:100%;max-width:1180px;margin:0 auto;container-type:inline-size}
.ib-sec{position:relative;background:var(--ib-paper);border:0;padding:clamp(36px,6cqw,72px) clamp(16px,4cqw,48px);transition:background-color .45s,border-color .45s}
.ib-head{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;margin-bottom:clamp(28px,4.5cqw,52px)}
.ib-tag{display:inline-block;padding:4px 10px;font-size:11.5px;letter-spacing:.02em;color:var(--ib-soft);background:var(--ib-card);border:1px solid var(--ib-line)}
.ib-h2{font-family:var(--font-libre-baskerville),Georgia,serif;font-size:clamp(2.15rem,1.1rem + 3.4vw,3.15rem);font-style:italic;font-weight:400;line-height:1.15;letter-spacing:.005em;color:var(--ib-ink);text-wrap:balance;font-synthesis:none}
.ib-h2 .ib-title-line{display:block}
.ib-tilt{position:relative;display:inline-block;padding:.02em .22em .08em;margin-inline:.06em;border:1.5px solid var(--sheet-ring);transform:rotate(-1.5deg)}
.ib-tilt-handle{position:absolute;width:6px;height:6px;background-color:var(--ib-paper);border:1.5px solid var(--sheet-ring)}
.ib-tilt-tl{top:-3.5px;left:-3.5px}
.ib-tilt-tr{top:-3.5px;right:-3.5px}
.ib-tilt-bl{bottom:-3.5px;left:-3.5px}
.ib-tilt-br{right:-3.5px;bottom:-3.5px}
.ib-muted{color:var(--ib-faint)}
.ib-frame{position:relative}
.ib-c{position:absolute;width:12px;height:12px;border-color:var(--ib-bracket);border-style:solid;border-width:0;pointer-events:none;transition:border-color .3s,transform .35s cubic-bezier(.2,.8,.2,1)}
.ib-c-tl{top:-6px;left:-6px;border-top-width:1.5px;border-left-width:1.5px}
.ib-c-tr{top:-6px;right:-6px;border-top-width:1.5px;border-right-width:1.5px}
.ib-c-bl{bottom:-6px;left:-6px;border-bottom-width:1.5px;border-left-width:1.5px}
.ib-c-br{bottom:-6px;right:-6px;border-bottom-width:1.5px;border-right-width:1.5px}
.ib-frame-hover:hover>.ib-c{border-color:var(--ib-ink)}
.ib-frame-hover:hover>.ib-c-tl{transform:translate(-3px,-3px)}
.ib-frame-hover:hover>.ib-c-tr{transform:translate(3px,-3px)}
.ib-frame-hover:hover>.ib-c-bl{transform:translate(-3px,3px)}
.ib-frame-hover:hover>.ib-c-br{transform:translate(3px,3px)}
.ib-bento{display:grid;grid-template-columns:minmax(0,1fr);gap:clamp(22px,3cqw,34px)}
@container (min-width:620px){.ib-bento{grid-template-columns:repeat(2,minmax(0,1fr))}.ib-wide{grid-column:1 / -1;width:min(100%,820px);justify-self:center}}
.ib-card{background:linear-gradient(180deg,var(--ib-raise),var(--ib-card));border:1px solid var(--ib-line);padding:clamp(14px,2cqw,22px);display:flex;flex-direction:column;gap:14px;transition:border-color .3s,box-shadow .35s,background-color .45s}
.ib-card:hover{border-color:var(--ib-line-strong);box-shadow:var(--ib-shadow)}
.ib-card h3{font-size:13.5px;font-weight:600;letter-spacing:-.005em}
.ib-card p{font-size:12.5px;line-height:1.55;color:var(--ib-muted);max-width:40ch}
.ib-diagram{width:100%;height:auto;overflow:visible}
.ib-wide-copy{display:grid;grid-template-columns:1fr;gap:16px;padding:0 22px 20px}
.ib-inline{display:inline}
.ib-card-flush{padding:0;overflow:hidden}
.ib-ink{color:var(--ib-ink)}
.ib-shadow-a{filter:drop-shadow(0 6px 10px rgba(0,0,0,.08))}
.ib-shadow-b{filter:drop-shadow(0 4px 8px rgba(0,0,0,.08))}
.ib-fade{transition:opacity .25s}
.ib-auto{margin-top:auto}
@container (min-width:560px){.ib-wide-copy{grid-template-columns:1fr 1fr}.ib-wide-copy>div:last-child{justify-self:end;text-align:left}}
.ib-flow{stroke:var(--ib-line-strong);fill:none;stroke-width:1.2;transition:stroke .3s}
.ib-flow-on{stroke:var(--ib-ink)}
.ib-dash{stroke-dasharray:3 4;animation:ib-dash 1.2s linear infinite}
.ib-pkt{fill:var(--ib-ink)}
.ib-node{fill:var(--ib-raise);stroke:var(--ib-line-strong);transition:stroke .3s,transform .3s}
.ib-av{cursor:pointer;transition:transform .35s cubic-bezier(.2,.8,.2,1);transform-box:fill-box;transform-origin:center}
.ib-av:hover,.ib-av:focus-visible{transform:scale(1.18)}
.ib-av-tip{opacity:0;transition:opacity .2s;pointer-events:none}
.ib-av:hover .ib-av-tip,.ib-av:focus .ib-av-tip{opacity:1}
.ib-presence{animation:ib-pulse 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.ib-sheet{transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .7s}
.ib-tool{cursor:pointer;transition:transform .3s cubic-bezier(.2,.8,.2,1);transform-box:fill-box;transform-origin:center}
.ib-tool:hover,.ib-tool-on{transform:translateY(-2px)}
.ib-tool rect{transition:stroke .3s}
.ib-tool-on rect.ib-node{stroke:var(--ib-ink)}
.ib-chart{cursor:crosshair}
.ib-glow{animation:ib-pulse 2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes ib-dash{to{stroke-dashoffset:-14}}
@keyframes ib-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(1.35)}}
.ib-bento>.ib-frame{display:flex;flex-direction:column}
.ib-bento>.ib-frame>.ib-card{flex:1}
@media (prefers-reduced-motion:reduce){
.ib-dash,.ib-presence,.ib-glow{animation:none}
}
`;

type PointerSvgEv = PointerEvent<SVGSVGElement>;
