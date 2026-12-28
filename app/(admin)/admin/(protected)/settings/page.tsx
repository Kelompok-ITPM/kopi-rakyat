import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import AdminSettingsLoading from "@/app/(admin)/admin/(protected)/settings/loading";
import {
  SettingsHub,
  type SettingsTabKey,
} from "@/components/admin/settings/settings-hub";
import { requireAdmin } from "@/lib/auth";
import { getAdminStoreSettings } from "@/lib/queries/store-settings";

export const metadata: Metadata = {
  title: "Pengaturan Toko",
};

interface AdminSettingsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

async function AdminSettingsLoader({ searchParams }: AdminSettingsPageProps) {
  await connection();
  await requireAdmin();
  const [settings, resolved] = await Promise.all([
    getAdminStoreSettings(),
    searchParams,
  ]);

  const initialTab: SettingsTabKey =
    resolved.tab === "announcement" || resolved.tab === "media"
      ? resolved.tab
      : "profile";

  return <SettingsHub initialTab={initialTab} initialSettings={settings} />;
}

export default function AdminSettingsPage({
  searchParams,
}: AdminSettingsPageProps) {
  return (
    <Suspense fallback={<AdminSettingsLoading />}>
      <AdminSettingsLoader searchParams={searchParams} />
    </Suspense>
  );
}
