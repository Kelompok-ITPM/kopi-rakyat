export type AdminExportDownloadResult =
  | { ok: true; filename: string }
  | { ok: false; error: string };

function extractFilenameFromContentDisposition(
  headerValue: string | null,
  fallback: string,
): string {
  if (!headerValue) {
    return fallback;
  }

  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      const decoded = decodeURIComponent(utf8Match[1].trim());
      if (decoded) {
        return decoded.replace(/[\\/:*?"<>|]+/g, "-");
      }
    } catch {
      // Fallback to basic filename parameter
    }
  }

  const quotedMatch = headerValue.match(/filename="([^"]+)"/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim().replace(/[\\/:*?"<>|]+/g, "-");
  }

  const plainMatch = headerValue.match(/filename=([^;\s]+)/i);
  if (plainMatch?.[1]) {
    return plainMatch[1].trim().replace(/[\\/:*?"<>|]+/g, "-");
  }

  return fallback;
}

export async function downloadAdminExport(
  params: Record<string, string | undefined | null>,
): Promise<AdminExportDownloadResult> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string" && value.trim().length > 0) {
      search.set(key, value.trim());
    }
  }

  const resource = search.get("resource") ?? "data";
  const format = search.get("format") === "json" ? "json" : "csv";
  const fallbackFilename = `kopi-rakyat-${resource}.${format}`;

  try {
    const response = await fetch(`/api/admin/export?${search.toString()}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 401) {
        return {
          ok: false,
          error: "Sesi admin telah berakhir. Silakan masuk kembali.",
        };
      }
      if (response.status === 403) {
        return {
          ok: false,
          error: "Akses ekspor ditolak. Pastikan Anda membuka panel admin resmi.",
        };
      }
      if (response.status === 429) {
        return {
          ok: false,
          error:
            "Terlalu banyak permintaan ekspor. Tunggu beberapa saat sebelum mencoba lagi.",
        };
      }
      try {
        const body = (await response.json()) as { error?: string };
        if (body?.error) {
          return { ok: false, error: body.error };
        }
      } catch {
        // Fallback error below
      }
      return {
        ok: false,
        error: "Gagal mengekspor data. Silakan coba lagi.",
      };
    }

    const blob = await response.blob();
    const filename = extractFilenameFromContentDisposition(
      response.headers.get("content-disposition"),
      fallbackFilename,
    );

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 1500);

    return { ok: true, filename };
  } catch {
    return {
      ok: false,
      error: "Koneksi gagal saat mengunduh file ekspor. Silakan coba lagi.",
    };
  }
}
