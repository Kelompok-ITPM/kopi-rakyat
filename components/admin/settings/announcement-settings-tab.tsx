"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  X,
} from "lucide-react";
import { updateStoreAnnouncementAction } from "@/app/actions/store-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AnnouncementTone } from "@/generated/prisma/enums";
import type { AdminStoreSettings } from "@/lib/queries/store-settings";
import { cn } from "@/lib/utils";

interface AnnouncementSettingsTabProps {
  initialSettings: AdminStoreSettings;
}

const MAX_MESSAGE_LEN = 140;
const MAX_CTA_LEN = 40;

export function AnnouncementSettingsTab({
  initialSettings,
}: AnnouncementSettingsTabProps) {
  const router = useRouter();

  const [previewLocale, setPreviewLocale] = useState<"id" | "en">("id");
  const [enabled, setEnabled] = useState(initialSettings.announcementEnabled);
  const [tone, setTone] = useState<AnnouncementTone>(
    initialSettings.announcementTone,
  );
  const [textId, setTextId] = useState(
    initialSettings.announcementTextId ?? "",
  );
  const [textEn, setTextEn] = useState(
    initialSettings.announcementTextEn ?? "",
  );
  const [href, setHref] = useState(initialSettings.announcementHref ?? "");
  const [ctaId, setCtaId] = useState(initialSettings.announcementCtaId ?? "");
  const [ctaEn, setCtaEn] = useState(initialSettings.announcementCtaEn ?? "");

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFeedback(null);
    setFieldErrors({});

    const res = await updateStoreAnnouncementAction({
      announcementEnabled: enabled,
      announcementTone: tone,
      announcementTextId: textId.trim() || null,
      announcementTextEn: textEn.trim() || null,
      announcementHref: href.trim() || null,
      announcementCtaId: ctaId.trim() || null,
      announcementCtaEn: ctaEn.trim() || null,
    });

    setIsSaving(false);

    if (!res.ok) {
      setFeedback({ type: "error", message: res.error });
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return;
    }

    setFeedback({
      type: "success",
      message:
        "Banner pengumuman berhasil disimpan. Pengunjung baru/sesi berikutnya akan melihat versi terbaru.",
    });
    router.refresh();
  }

  const previewMessage =
    previewLocale === "id"
      ? textId.trim() || "Sangrai baru Robusta Dampit siap kirim minggu ini!"
      : textEn.trim() || "Fresh Dampit Robusta roast ready to ship this week!";
  const previewCta =
    previewLocale === "id"
      ? ctaId.trim() || "Lihat Katalog"
      : ctaEn.trim() || "View Catalog";
  const hasPreviewCta = Boolean(href.trim());

  const isCopper = tone === AnnouncementTone.COPPER;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-admin-border bg-admin-surface p-5 sm:p-6"
      noValidate
    >
      {/* Real-time Live Preview Bar */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-admin-cream">
            Pratinjau Langsung Etalase
          </p>
          <div className="inline-flex rounded-xl border border-admin-border bg-admin-subtle p-1">
            <button
              type="button"
              onClick={() => setPreviewLocale("id")}
              aria-pressed={previewLocale === "id"}
              className={cn(
                "min-h-11 rounded-lg px-3 text-xs font-semibold",
                previewLocale === "id"
                  ? "border border-admin-border-subtle bg-admin-canvas text-admin-fg"
                  : "text-admin-fg-muted hover:text-admin-fg",
              )}
            >
              Bahasa ID
            </button>
            <button
              type="button"
              onClick={() => setPreviewLocale("en")}
              aria-pressed={previewLocale === "en"}
              className={cn(
                "min-h-11 rounded-lg px-3 text-xs font-semibold",
                previewLocale === "en"
                  ? "border border-admin-border-subtle bg-admin-canvas text-admin-fg"
                  : "text-admin-fg-muted hover:text-admin-fg",
              )}
            >
              English
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-admin-border-strong">
          <div
            className={cn(
              "flex min-h-10 items-center justify-between gap-3 px-4 py-1.5 text-xs transition-colors",
              isCopper
                ? "border-b border-[#5C3A21] bg-[#DF944D] text-[#1C1613]"
                : "border-b border-[#3B302A] bg-[#261F1B] text-[#FAF7F2]",
            )}
          >
            <div className="mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-center">
              <span className="font-medium">{previewMessage}</span>
              {hasPreviewCta ? (
                <span
                  className={cn(
                    "font-semibold underline underline-offset-4",
                    isCopper
                      ? "decoration-[#1C1613]"
                      : "text-[#F6E6D4] decoration-[#DF944D]",
                  )}
                >
                  {previewCta} →
                </span>
              ) : null}
            </div>
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-7 shrink-0 items-center justify-center rounded-lg border",
                isCopper
                  ? "border-[#5C3A21]/60 text-[#1C1613]"
                  : "border-[#78685C] text-[#FAF7F2]",
              )}
            >
              <X className="size-3.5" />
            </span>
          </div>
          <div className="flex h-12 items-center justify-between bg-[#FAF7F2] px-4 text-xs text-[#63564B]">
            <span className="font-display font-semibold text-[#1C1613]">
              Kopi Rakyat
            </span>
            <span className="hidden gap-4 sm:flex">
              <span>Beranda</span>
              <span>Katalog</span>
              <span>Tentang Kami</span>
            </span>
            <span className="rounded border border-[#E4D9CB] px-2 py-0.5 text-[11px]">
              {previewLocale.toUpperCase()}
            </span>
          </div>
        </div>
      </section>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          aria-live={feedback.type === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-admin-success-border bg-admin-success-tint text-admin-success"
              : "border-admin-danger/45 bg-admin-danger-tint text-admin-danger",
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Enable Switch */}
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border border-admin-border-strong bg-admin-canvas px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-admin-fg">
            Aktifkan Banner Pengumuman di Etalase
          </p>
          <p className="text-xs text-admin-fg-muted">
            Saat aktif, banner tampil di atas navbar pada semua halaman publik
            termasuk Beranda.
          </p>
        </div>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="size-5 shrink-0 accent-[#DF944D]"
        />
      </label>

      {/* Tone Selector */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold text-admin-fg">
          Nada Warna Banner
        </legend>
        <div
          role="radiogroup"
          aria-label="Pilih nada warna banner pengumuman"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={tone === AnnouncementTone.COPPER}
            onClick={() => setTone(AnnouncementTone.COPPER)}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
              tone === AnnouncementTone.COPPER
                ? "border-admin-copper bg-admin-canvas"
                : "border-admin-border bg-admin-canvas/60 hover:border-admin-border-strong",
            )}
          >
            <span className="size-8 shrink-0 rounded-lg border border-[#5C3A21] bg-[#DF944D]" />
            <div>
              <p className="text-sm font-semibold text-admin-fg">
                Copper Highlight
              </p>
              <p className="text-xs text-admin-fg-muted">
                #DF944D · Kontras 7.23:1 AAA untuk promo/panen baru.
              </p>
            </div>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={tone === AnnouncementTone.SUBTLE}
            onClick={() => setTone(AnnouncementTone.SUBTLE)}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
              tone === AnnouncementTone.SUBTLE
                ? "border-admin-copper bg-admin-canvas"
                : "border-admin-border bg-admin-canvas/60 hover:border-admin-border-strong",
            )}
          >
            <span className="size-8 shrink-0 rounded-lg border border-[#78685C] bg-[#261F1B]" />
            <div>
              <p className="text-sm font-semibold text-admin-fg">
                Espresso Subtle
              </p>
              <p className="text-xs text-admin-fg-muted">
                #261F1B · Kontras 15.18:1 AAA untuk info jam operasional.
              </p>
            </div>
          </button>
        </div>
      </fieldset>

      {/* Bilingual Message */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="ann-text-id">Pesan Pengumuman (ID)</Label>
            <span className="font-mono text-[11px] tabular-nums text-admin-fg-muted">
              {textId.length} / {MAX_MESSAGE_LEN}
            </span>
          </div>
          <Input
            id="ann-text-id"
            maxLength={MAX_MESSAGE_LEN}
            value={textId}
            onChange={(e) => setTextId(e.target.value)}
            placeholder="Sangrai baru Dampit siap kirim!"
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
          />
          {fieldErrors.announcementTextId ? (
            <p className="text-xs text-admin-danger">
              {fieldErrors.announcementTextId[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="ann-text-en">Announcement Message (EN)</Label>
            <span className="font-mono text-[11px] tabular-nums text-admin-fg-muted">
              {textEn.length} / {MAX_MESSAGE_LEN}
            </span>
          </div>
          <Input
            id="ann-text-en"
            maxLength={MAX_MESSAGE_LEN}
            value={textEn}
            onChange={(e) => setTextEn(e.target.value)}
            placeholder="Fresh Dampit roast ready to ship!"
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
          />
          {fieldErrors.announcementTextEn ? (
            <p className="text-xs text-admin-danger">
              {fieldErrors.announcementTextEn[0]}
            </p>
          ) : null}
        </div>
      </div>

      {/* CTA URL & Labels */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="ann-href">URL Tautan CTA (Opsional)</Label>
          <Input
            id="ann-href"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            placeholder="/katalog atau https://..."
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-xs text-admin-fg"
          />
          {fieldErrors.announcementHref ? (
            <p className="text-xs text-admin-danger">
              {fieldErrors.announcementHref[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="ann-cta-id">Label CTA (ID)</Label>
            <span className="font-mono text-[11px] tabular-nums text-admin-fg-muted">
              {ctaId.length}/{MAX_CTA_LEN}
            </span>
          </div>
          <Input
            id="ann-cta-id"
            maxLength={MAX_CTA_LEN}
            value={ctaId}
            onChange={(e) => setCtaId(e.target.value)}
            placeholder="Lihat Katalog"
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
          />
          {fieldErrors.announcementCtaId ? (
            <p className="text-xs text-admin-danger">
              {fieldErrors.announcementCtaId[0]}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="ann-cta-en">CTA Label (EN)</Label>
            <span className="font-mono text-[11px] tabular-nums text-admin-fg-muted">
              {ctaEn.length}/{MAX_CTA_LEN}
            </span>
          </div>
          <Input
            id="ann-cta-en"
            maxLength={MAX_CTA_LEN}
            value={ctaEn}
            onChange={(e) => setCtaEn(e.target.value)}
            placeholder="View Catalog"
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
          />
          {fieldErrors.announcementCtaEn ? (
            <p className="text-xs text-admin-danger">
              {fieldErrors.announcementCtaEn[0]}
            </p>
          ) : null}
        </div>
      </div>

      <p className="rounded-xl border border-admin-border bg-admin-canvas px-4 py-3 text-xs leading-relaxed text-admin-fg-muted">
        Pengunjung dapat menutup banner per sesi browser (<span className="font-mono">sessionStorage</span>).
        Setiap kali Anda menyimpan perubahan banner, stempel waktu{" "}
        <span className="font-mono">updatedAt</span> diperbarui sehingga banner
        muncul kembali untuk sesi berikutnya.
      </p>

      <div className="flex justify-end border-t border-admin-border pt-4">
        <Button
          type="submit"
          disabled={isSaving}
          aria-busy={isSaving}
          className="min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Menyimpan...</span>
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden="true" />
              <span>Simpan Banner</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
