"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Save,
} from "lucide-react";
import { updateStoreProfileAction } from "@/app/actions/store-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { AdminStoreSettings } from "@/lib/queries/store-settings";
import { cn } from "@/lib/utils";

interface ProfileSettingsTabProps {
  initialSettings: AdminStoreSettings;
}

export function ProfileSettingsTab({
  initialSettings,
}: ProfileSettingsTabProps) {
  const router = useRouter();

  const [contactEmail, setContactEmail] = useState(initialSettings.contactEmail);
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings.whatsappNumber,
  );
  const [addressId, setAddressId] = useState(initialSettings.addressId);
  const [addressEn, setAddressEn] = useState(initialSettings.addressEn);
  const [hoursId, setHoursId] = useState(initialSettings.hoursId);
  const [hoursEn, setHoursEn] = useState(initialSettings.hoursEn);
  const [officialShopeeUrl, setOfficialShopeeUrl] = useState(
    initialSettings.officialShopeeUrl ?? "",
  );
  const [officialTokopediaUrl, setOfficialTokopediaUrl] = useState(
    initialSettings.officialTokopediaUrl ?? "",
  );

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const previewWaDigits = whatsappNumber.replace(/[^\d]/g, "");
  const normalizedWaPreview = previewWaDigits.startsWith("0")
    ? `62${previewWaDigits.slice(1)}`
    : previewWaDigits;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFeedback(null);
    setFieldErrors({});

    const res = await updateStoreProfileAction({
      contactEmail,
      whatsappNumber,
      addressId,
      addressEn,
      hoursId,
      hoursEn,
      officialShopeeUrl: officialShopeeUrl.trim() || null,
      officialTokopediaUrl: officialTokopediaUrl.trim() || null,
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
        "Profil & kontak toko berhasil disimpan dan langsung diperbarui di Footer storefront.",
    });
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-admin-border bg-admin-surface p-5 sm:p-6"
      noValidate
    >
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

      {/* Group 1: Kontak Resmi */}
      <section className="space-y-4">
        <div>
          <h2 className="text-[1rem] font-semibold text-admin-fg">
            Kontak Resmi
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Digunakan pada ikon kontak Email dan WhatsApp di Footer etalase.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-email">Email Kontak *</Label>
            <Input
              id="set-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="halo@kopirakyat.id"
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
            />
            {fieldErrors.contactEmail ? (
              <p className="text-xs text-admin-danger">
                {fieldErrors.contactEmail[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-wa">Nomor WhatsApp (Format 628...) *</Label>
            <Input
              id="set-wa"
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="6281234567890"
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-sm text-admin-fg"
            />
            {normalizedWaPreview.length >= 8 ? (
              <a
                href={`https://wa.me/${normalizedWaPreview}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-admin-copper-hover hover:underline"
              >
                <span>https://wa.me/{normalizedWaPreview}</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            ) : null}
            {fieldErrors.whatsappNumber ? (
              <p className="text-xs text-admin-danger">
                {fieldErrors.whatsappNumber[0]}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="border-t border-admin-border" />

      {/* Group 2: Alamat & Jam Operasional */}
      <section className="space-y-4">
        <div>
          <h2 className="text-[1rem] font-semibold text-admin-fg">
            Alamat &amp; Jam Operasional (Dwibahasa)
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Ditampilkan sesuai bahasa aktif pengunjung (/id dan /en).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-addr-id">Alamat (ID) *</Label>
            <Textarea
              id="set-addr-id"
              rows={2}
              value={addressId}
              onChange={(e) => setAddressId(e.target.value)}
              className="rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
            />
            {fieldErrors.addressId ? (
              <p className="text-xs text-admin-danger">{fieldErrors.addressId[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-addr-en">Address (EN) *</Label>
            <Textarea
              id="set-addr-en"
              rows={2}
              value={addressEn}
              onChange={(e) => setAddressEn(e.target.value)}
              className="rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
            />
            {fieldErrors.addressEn ? (
              <p className="text-xs text-admin-danger">{fieldErrors.addressEn[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-hours-id">Jam Operasional (ID) *</Label>
            <Input
              id="set-hours-id"
              value={hoursId}
              onChange={(e) => setHoursId(e.target.value)}
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
            />
            {fieldErrors.hoursId ? (
              <p className="text-xs text-admin-danger">{fieldErrors.hoursId[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-hours-en">Operating Hours (EN) *</Label>
            <Input
              id="set-hours-en"
              value={hoursEn}
              onChange={(e) => setHoursEn(e.target.value)}
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
            />
            {fieldErrors.hoursEn ? (
              <p className="text-xs text-admin-danger">{fieldErrors.hoursEn[0]}</p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="border-t border-admin-border" />

      {/* Group 3: Toko Resmi Marketplace */}
      <section className="space-y-4">
        <div>
          <h2 className="text-[1rem] font-semibold text-admin-fg">
            Toko Resmi Marketplace (Opsional)
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Wajib menggunakan tautan HTTPS resmi Shopee atau Tokopedia.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-shopee">URL Toko Resmi Shopee</Label>
            <Input
              id="set-shopee"
              type="url"
              value={officialShopeeUrl}
              onChange={(e) => setOfficialShopeeUrl(e.target.value)}
              placeholder="https://shopee.co.id/kopirakyatmalang"
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-xs text-admin-fg"
            />
            {fieldErrors.officialShopeeUrl ? (
              <p className="text-xs text-admin-danger">
                {fieldErrors.officialShopeeUrl[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-tokopedia">URL Toko Resmi Tokopedia</Label>
            <Input
              id="set-tokopedia"
              type="url"
              value={officialTokopediaUrl}
              onChange={(e) => setOfficialTokopediaUrl(e.target.value)}
              placeholder="https://www.tokopedia.com/kopirakyatmalang"
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-xs text-admin-fg"
            />
            {fieldErrors.officialTokopediaUrl ? (
              <p className="text-xs text-admin-danger">
                {fieldErrors.officialTokopediaUrl[0]}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-admin-border pt-4">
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
              <span>Simpan Pengaturan</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
