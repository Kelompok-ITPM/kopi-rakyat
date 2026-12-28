"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { BarChart3, Table2 } from "lucide-react";
import type {
  OutboundClickDailyPoint,
  OutboundClickTotals,
} from "@/lib/queries/analytics";
import { cn } from "@/lib/utils";

interface AnalyticsClickChartProps {
  rangeDays: 7 | 30 | 90;
  totals: OutboundClickTotals;
  dailySeries: OutboundClickDailyPoint[];
}

type SeriesKey = "shopeePdp" | "tokopediaPdp" | "whatsappFooter" | "emailFooter";

interface SeriesConfig {
  key: SeriesKey;
  label: string;
  shortLabel: string;
  color: string;
  dashArray?: string;
  shape: "circle" | "square" | "triangle" | "diamond";
}

const SERIES_CONFIG: readonly SeriesConfig[] = [
  {
    key: "shopeePdp",
    label: "Shopee",
    shortLabel: "S",
    color: "#E59B56",
    shape: "circle",
  },
  {
    key: "tokopediaPdp",
    label: "Tokopedia",
    shortLabel: "T",
    color: "#64D194",
    dashArray: "6 3",
    shape: "square",
  },
  {
    key: "whatsappFooter",
    label: "WhatsApp",
    shortLabel: "WA",
    color: "#82BCEB",
    dashArray: "2 3",
    shape: "triangle",
  },
  {
    key: "emailFooter",
    label: "Email",
    shortLabel: "E",
    color: "#D6A8E8",
    dashArray: "8 3 2 3",
    shape: "diamond",
  },
] as const;

const RANGE_OPTIONS: readonly { days: 7 | 30 | 90; label: string }[] = [
  { days: 7, label: "7 Hari" },
  { days: 30, label: "30 Hari" },
  { days: 90, label: "90 Hari" },
];

const SHORT_DATE_FMT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

function formatDateKeyLabel(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateKey;
  }
  return SHORT_DATE_FMT.format(parsed);
}

function SeriesMarkerSvg({
  shape,
  cx,
  cy,
  color,
  size = 4,
}: {
  shape: SeriesConfig["shape"];
  cx: number;
  cy: number;
  color: string;
  size?: number;
}) {
  if (shape === "square") {
    return (
      <rect
        x={cx - size}
        y={cy - size}
        width={size * 2}
        height={size * 2}
        fill={color}
        stroke="#261F1B"
        strokeWidth={1.2}
      />
    );
  }
  if (shape === "triangle") {
    const r = size + 1;
    return (
      <polygon
        points={`${cx},${cy - r} ${cx + r},${cy + r - 1} ${cx - r},${cy + r - 1}`}
        fill={color}
        stroke="#261F1B"
        strokeWidth={1.2}
      />
    );
  }
  if (shape === "diamond") {
    const r = size + 1;
    return (
      <polygon
        points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
        fill={color}
        stroke="#261F1B"
        strokeWidth={1.2}
      />
    );
  }
  return (
    <circle
      cx={cx}
      cy={cy}
      r={size}
      fill={color}
      stroke="#261F1B"
      strokeWidth={1.2}
    />
  );
}

function LegendGlyph({ shape, color }: { shape: SeriesConfig["shape"]; color: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden="true"
      className="shrink-0"
    >
      <SeriesMarkerSvg shape={shape} cx={6} cy={6} color={color} size={3.6} />
    </svg>
  );
}

export function AnalyticsClickChart({
  rangeDays,
  totals,
  dailySeries,
}: AnalyticsClickChartProps) {
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const [hiddenSeries, setHiddenSeries] = useState<Set<SeriesKey>>(new Set());
  const [activeIndex, setActiveIndex] = useState<number>(
    Math.max(0, dailySeries.length - 1),
  );

  const titleId = useId();
  const descId = useId();

  const visibleSeries = useMemo(
    () => SERIES_CONFIG.filter((s) => !hiddenSeries.has(s.key)),
    [hiddenSeries],
  );

  const hasAnyClicks = totals.all > 0;

  // Chart geometry
  const width = 720;
  const height = 260;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxValue = useMemo(() => {
    let max = 0;
    for (const point of dailySeries) {
      for (const s of visibleSeries) {
        if (point[s.key] > max) {
          max = point[s.key];
        }
      }
    }
    return Math.max(4, Math.ceil(max * 1.15));
  }, [dailySeries, visibleSeries]);

  const yTicks = useMemo(() => {
    const step = Math.max(1, Math.ceil(maxValue / 4));
    return [0, step, step * 2, step * 3, step * 4];
  }, [maxValue]);

  const effectiveMax = yTicks[yTicks.length - 1] ?? 4;

  const getX = (index: number) => {
    if (dailySeries.length <= 1) {
      return padLeft + plotW / 2;
    }
    return padLeft + (index / (dailySeries.length - 1)) * plotW;
  };

  const getY = (value: number) => {
    const ratio = Math.min(1, Math.max(0, value / effectiveMax));
    return padTop + plotH - ratio * plotH;
  };

  const xTickIndices = useMemo(() => {
    const len = dailySeries.length;
    if (len <= 1) return [0];
    if (len <= 7) return Array.from({ length: len }, (_, i) => i);
    const desired = 5;
    const indices = new Set<number>();
    for (let i = 0; i < desired; i += 1) {
      indices.add(Math.round((i / (desired - 1)) * (len - 1)));
    }
    return Array.from(indices).sort((a, b) => a - b);
  }, [dailySeries.length]);

  const safeActiveIndex =
    dailySeries.length === 0
      ? 0
      : Math.min(activeIndex, dailySeries.length - 1);
  const activePoint = dailySeries[safeActiveIndex];

  function toggleSeries(key: SeriesKey) {
    setHiddenSeries((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else if (next.size < SERIES_CONFIG.length - 1) {
        next.add(key);
      }
      return next;
    });
  }

  function handleChartKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (dailySeries.length === 0) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setActiveIndex((prev) => Math.min(dailySeries.length - 1, prev + 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(dailySeries.length - 1);
    }
  }

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col rounded-2xl border border-admin-border bg-admin-surface p-5"
    >
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id={titleId}
            className="text-[1rem] font-semibold text-admin-fg"
          >
            Tren Klik Outbound Etalase
          </h2>
          <p id={descId} className="mt-0.5 text-xs text-admin-fg-muted">
            Total {totals.all.toLocaleString("id-ID")} klik tercatat dalam{" "}
            {rangeDays} hari terakhir (WIB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Switcher */}
          <nav
            aria-label="Rentang waktu analitik"
            className="inline-flex rounded-xl border border-admin-border bg-admin-subtle p-1"
          >
            {RANGE_OPTIONS.map((opt) => {
              const isActive = opt.days === rangeDays;
              return (
                <Link
                  key={opt.days}
                  href={`/admin?range=${opt.days}`}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                    isActive
                      ? "border border-admin-border-subtle bg-admin-canvas text-admin-fg"
                      : "text-admin-fg-muted hover:text-admin-fg",
                  )}
                >
                  {opt.label}
                </Link>
              );
            })}
          </nav>

          {/* Chart / Table Toggle */}
          <button
            type="button"
            aria-pressed={viewMode === "table"}
            onClick={() =>
              setViewMode((prev) => (prev === "chart" ? "table" : "chart"))
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-admin-border-strong bg-admin-canvas px-3 text-xs font-semibold text-admin-fg transition-colors hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
          >
            {viewMode === "chart" ? (
              <>
                <Table2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Lihat sebagai Tabel</span>
              </>
            ) : (
              <>
                <BarChart3
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Lihat Grafik</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Legend / Channel Summary */}
      <div className="mt-4 flex flex-wrap gap-2">
        {SERIES_CONFIG.map((s) => {
          const isHidden = hiddenSeries.has(s.key);
          const count = totals[s.key];
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={!isHidden}
              onClick={() => toggleSeries(s.key)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                isHidden
                  ? "border-admin-border bg-admin-canvas/50 text-admin-fg-muted opacity-60"
                  : "border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle",
              )}
            >
              <LegendGlyph shape={s.shape} color={s.color} />
              <span className="font-medium">{s.label}</span>
              <span className="font-mono font-semibold tabular-nums text-admin-cream">
                {count.toLocaleString("id-ID")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Point Live Readout */}
      {viewMode === "chart" && hasAnyClicks && activePoint ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-admin-border bg-admin-canvas px-3.5 py-2 text-xs"
        >
          <span className="font-mono font-semibold text-admin-cream">
            {formatDateKeyLabel(activePoint.dateKey)}
          </span>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-admin-fg-muted">
            <span>
              Shopee:{" "}
              <strong className="text-[#E59B56]">
                {activePoint.shopeePdp}
              </strong>
            </span>
            <span>
              Tokped:{" "}
              <strong className="text-[#64D194]">
                {activePoint.tokopediaPdp}
              </strong>
            </span>
            <span>
              WA:{" "}
              <strong className="text-[#82BCEB]">
                {activePoint.whatsappFooter}
              </strong>
            </span>
            <span>
              Email:{" "}
              <strong className="text-[#D6A8E8]">
                {activePoint.emailFooter}
              </strong>
            </span>
            <span className="text-admin-fg">
              Total: <strong>{activePoint.total}</strong>
            </span>
          </div>
        </div>
      ) : null}

      {/* Main Content: Pure SVG Chart OR Accessible Table */}
      <div className="mt-4">
        {!hasAnyClicks ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-admin-border-strong bg-admin-canvas px-6 py-12 text-center">
            <BarChart3
              className="size-8 text-admin-fg-muted"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-admin-fg">
              Belum ada klik outbound tercatat dalam {rangeDays} hari terakhir.
            </p>
            <p className="mt-1 max-w-sm text-xs text-admin-fg-muted">
              Data akan muncul otomatis saat pengunjung mengklik tombol Shopee,
              Tokopedia, WhatsApp, atau Email di etalase publik.
            </p>
          </div>
        ) : viewMode === "table" ? (
          <div className="max-h-72 overflow-auto rounded-xl border border-admin-border bg-admin-canvas">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="sticky top-0 bg-admin-subtle text-admin-fg-muted">
                <tr>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Tanggal (WIB)
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold"
                  >
                    Shopee
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold"
                  >
                    Tokopedia
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold"
                  >
                    WhatsApp
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold"
                  >
                    Email
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold text-admin-fg"
                  >
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border font-mono tabular-nums">
                {[...dailySeries].reverse().map((row) => (
                  <tr key={row.dateKey} className="hover:bg-admin-subtle/40">
                    <td className="px-3.5 py-2 text-admin-cream">
                      {formatDateKeyLabel(row.dateKey)}
                    </td>
                    <td className="px-3.5 py-2 text-right text-[#E59B56]">
                      {row.shopeePdp}
                    </td>
                    <td className="px-3.5 py-2 text-right text-[#64D194]">
                      {row.tokopediaPdp}
                    </td>
                    <td className="px-3.5 py-2 text-right text-[#82BCEB]">
                      {row.whatsappFooter}
                    </td>
                    <td className="px-3.5 py-2 text-right text-[#D6A8E8]">
                      {row.emailFooter}
                    </td>
                    <td className="px-3.5 py-2 text-right font-semibold text-admin-fg">
                      {row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-admin-border bg-admin-canvas p-2 sm:p-3">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-labelledby={titleId}
              aria-describedby={descId}
              tabIndex={0}
              onKeyDown={handleChartKeyDown}
              className="h-auto w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper rounded-lg"
            >
              {/* Horizontal Grid Lines & Y Labels */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#3B302A"
                      strokeWidth={1}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#C4B7AA"
                      className="font-mono text-[11px]"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* X Labels */}
              {xTickIndices.map((idx) => {
                const point = dailySeries[idx];
                if (!point) return null;
                return (
                  <text
                    key={point.dateKey}
                    x={getX(idx)}
                    y={height - 12}
                    textAnchor="middle"
                    fill="#C4B7AA"
                    className="font-mono text-[11px]"
                  >
                    {formatDateKeyLabel(point.dateKey)}
                  </text>
                );
              })}

              {/* Active Vertical Guide Line */}
              {activePoint ? (
                <line
                  x1={getX(safeActiveIndex)}
                  y1={padTop}
                  x2={getX(safeActiveIndex)}
                  y2={padTop + plotH}
                  stroke="#78685C"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              ) : null}

              {/* Series Paths */}
              {visibleSeries.map((s) => {
                const pathD = dailySeries
                  .map((pt, idx) => {
                    const cmd = idx === 0 ? "M" : "L";
                    return `${cmd} ${getX(idx).toFixed(1)} ${getY(pt[s.key]).toFixed(1)}`;
                  })
                  .join(" ");

                return (
                  <path
                    key={s.key}
                    d={pathD}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeDasharray={s.dashArray}
                  />
                );
              })}

              {/* Active Markers */}
              {activePoint
                ? visibleSeries.map((s) => (
                    <SeriesMarkerSvg
                      key={`active-${s.key}`}
                      shape={s.shape}
                      cx={getX(safeActiveIndex)}
                      cy={getY(activePoint[s.key])}
                      color={s.color}
                      size={4.5}
                    />
                  ))
                : null}

              {/* Invisible Hover Columns */}
              {dailySeries.map((pt, idx) => {
                const colWidth =
                  dailySeries.length > 1 ? plotW / (dailySeries.length - 1) : plotW;
                const x = getX(idx) - colWidth / 2;
                return (
                  <rect
                    key={`hit-${pt.dateKey}`}
                    x={Math.max(padLeft, x)}
                    y={padTop}
                    width={Math.min(colWidth, width - padRight - Math.max(padLeft, x))}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                  />
                );
              })}
            </svg>
            <p className="mt-2 px-1 text-[11px] text-admin-fg-muted">
              Tips aksesibilitas: fokus pada grafik lalu gunakan panah kiri /
              kanan untuk menelusuri data harian.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
