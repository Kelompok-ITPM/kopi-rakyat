export type OutboundClickEventInput =
  | {
      target: "SHOPEE_PDP" | "TOKOPEDIA_PDP";
      productId: string;
    }
  | {
      target: "WHATSAPP_FOOTER" | "EMAIL_FOOTER";
    };

const CLICK_ENDPOINT = "/api/events/click";

/**
 * Mengirim sinyal klik outbound secara non-blocking dan fire-and-forget.
 * Tidak pernah melempar error atau memperlambat navigasi pengguna.
 */
export function trackOutboundClick(input: OutboundClickEventInput): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const payload =
      input.target === "SHOPEE_PDP" || input.target === "TOKOPEDIA_PDP"
        ? JSON.stringify({
            target: input.target,
            productId: input.productId,
          })
        : JSON.stringify({
            target: input.target,
          });

    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      const queued = navigator.sendBeacon(CLICK_ENDPOINT, blob);
      if (queued) {
        return;
      }
    }

    if (typeof fetch === "function") {
      void fetch(CLICK_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        credentials: "omit",
      }).catch(() => {});
    }
  } catch {
    // Silent fail agar tidak mengganggu navigasi eksternal
  }
}
