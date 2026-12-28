"use client";

import { useMemo } from "react";
import { encode } from "uqr";

interface TotpQrCodeProps {
  value: string;
  sizePx?: number;
}

interface QrRectSegment {
  x: number;
  y: number;
  width: number;
}

/**
 * Pure React `<svg><rect .../></svg>` QR code renderer backed by `uqr`.
 * Renders declarative SVG primitives without raw HTML injection or external QR APIs.
 */
export function TotpQrCode({ value, sizePx = 208 }: TotpQrCodeProps) {
  const { matrixSize, rects } = useMemo(() => {
    const encoded = encode(value, { ecc: "M", border: 2 });
    const segments: QrRectSegment[] = [];

    for (let y = 0; y < encoded.size; y += 1) {
      const row = encoded.data[y];
      if (!row) {
        continue;
      }

      let x = 0;
      while (x < encoded.size) {
        if (!row[x]) {
          x += 1;
          continue;
        }
        const startX = x;
        while (x < encoded.size && row[x]) {
          x += 1;
        }
        segments.push({
          x: startX,
          y,
          width: x - startX,
        });
      }
    }

    return {
      matrixSize: encoded.size,
      rects: segments,
    };
  }, [value]);

  return (
    <div className="inline-flex items-center justify-center rounded-2xl border border-admin-border-strong bg-[#FFFFFF] p-3.5 shadow-xs">
      <svg
        width={sizePx}
        height={sizePx}
        viewBox={`0 0 ${matrixSize} ${matrixSize}`}
        role="img"
        aria-label="Kode QR autentikasi dua faktor Kopi Rakyat"
        shapeRendering="crispEdges"
        className="block rounded-lg"
      >
        <rect width={matrixSize} height={matrixSize} fill="#FFFFFF" />
        {rects.map((segment) => (
          <rect
            key={`${segment.y}-${segment.x}`}
            x={segment.x}
            y={segment.y}
            width={segment.width}
            height={1}
            fill="#1C1613"
          />
        ))}
      </svg>
    </div>
  );
}
