"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Megaphone, SlidersHorizontal } from "lucide-react";
import { AnnouncementSettingsTab } from "@/components/admin/settings/announcement-settings-tab";
import { MediaCloudinaryTab } from "@/components/admin/settings/media-cloudinary-tab";
import { ProfileSettingsTab } from "@/components/admin/settings/profile-settings-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AdminStoreSettings } from "@/lib/queries/store-settings";

export type SettingsTabKey = "profile" | "announcement" | "media";

interface SettingsHubProps {
  initialTab: SettingsTabKey;
  initialSettings: AdminStoreSettings;
}

export function SettingsHub({ initialTab, initialSettings }: SettingsHubProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimisticTab, setOptimisticTab] =
    useOptimistic<SettingsTabKey>(initialTab);

  function handleTabChange(value: string) {
    const nextTab: SettingsTabKey =
      value === "announcement" || value === "media" ? value : "profile";
    startTransition(() => {
      setOptimisticTab(nextTab);
      router.replace(`/admin/settings?tab=${nextTab}`, { scroll: false });
    });
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-admin-fg sm:text-[1.75rem]">
          Pengaturan Toko
        </h1>
        <p className="mt-1 text-sm text-admin-fg-muted">
          Kelola kontak resmi, banner pengumuman etalase, dan kebersihan media
          Cloudinary. Perubahan profil &amp; banner langsung tersinkronisasi ke
          storefront publik.
        </p>
      </section>

      <Tabs
        value={optimisticTab}
        onValueChange={handleTabChange}
        className="space-y-5"
      >
        <TabsList className="no-scrollbar flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-admin-border bg-admin-subtle p-1.5 sm:w-fit">
          <TabsTrigger
            value="profile"
            className="min-h-11 shrink-0 gap-2 rounded-xl px-4 text-xs font-semibold text-admin-fg-muted data-[state=active]:border data-[state=active]:border-admin-border-subtle data-[state=active]:bg-admin-canvas data-[state=active]:text-admin-fg"
          >
            <SlidersHorizontal
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Profil &amp; Kontak</span>
          </TabsTrigger>
          <TabsTrigger
            value="announcement"
            className="min-h-11 shrink-0 gap-2 rounded-xl px-4 text-xs font-semibold text-admin-fg-muted data-[state=active]:border data-[state=active]:border-admin-border-subtle data-[state=active]:bg-admin-canvas data-[state=active]:text-admin-fg"
          >
            <Megaphone className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Banner Pengumuman</span>
          </TabsTrigger>
          <TabsTrigger
            value="media"
            className="min-h-11 shrink-0 gap-2 rounded-xl px-4 text-xs font-semibold text-admin-fg-muted data-[state=active]:border data-[state=active]:border-admin-border-subtle data-[state=active]:bg-admin-canvas data-[state=active]:text-admin-fg"
          >
            <ImageIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Media Cloudinary</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-0">
          <ProfileSettingsTab initialSettings={initialSettings} />
        </TabsContent>

        <TabsContent value="announcement" className="mt-0">
          <AnnouncementSettingsTab initialSettings={initialSettings} />
        </TabsContent>

        <TabsContent value="media" className="mt-0">
          <MediaCloudinaryTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
