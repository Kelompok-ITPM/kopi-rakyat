import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnnouncementBar } from "@/components/storefront/announcement-bar";
import { StorefrontMotionProvider } from "@/components/storefront/motion-primitives";
import { PublicFooter } from "@/components/storefront/public-footer";
import { PublicNavbar } from "@/components/storefront/public-navbar";
import {
  DEFAULT_LOCALE,
  LOCALES,
  getDictionary,
  isValidLocale,
} from "@/lib/i18n";
import { getPublicStoreSettings } from "@/lib/queries/store-settings";

interface PublicLocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: {
      default: dict.meta.defaultTitle,
      template: `%s | ${dict.meta.siteName}`,
    },
    description: dict.meta.defaultDescription,
  };
}

function NavbarFallback() {
  return (
    <header className="sticky top-[var(--kr-announcement-h,0px)] z-40 h-16 border-b border-surface-border bg-base/98 md:h-20 md:bg-base/95 md:backdrop-blur-sm">
      <div className="flex h-full w-full items-center justify-between px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="h-10 w-20 rounded-lg bg-surface-muted md:h-12 md:w-24 lg:h-14 lg:w-28" />
        <div className="hidden h-5 w-80 rounded-lg bg-surface-muted md:block" />
        <div className="h-9 w-24 rounded-xl bg-surface-muted" />
      </div>
    </header>
  );
}

export default async function PublicLocaleLayout({
  children,
  params,
}: PublicLocaleLayoutProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const [dict, storeSettings] = await Promise.all([
    Promise.resolve(getDictionary(locale)),
    getPublicStoreSettings(),
  ]);

  return (
    <div
      lang={locale}
      className="flex min-h-screen flex-col bg-base text-copy-primary"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-brand focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-brand-foreground focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-base"
      >
        {dict.accessibility.skipToContent}
      </a>

      <StorefrontMotionProvider>
        <Suspense fallback={null}>
          <AnnouncementBar
            locale={locale}
            enabled={storeSettings.announcementEnabled}
            tone={storeSettings.announcementTone}
            textId={storeSettings.announcementTextId}
            textEn={storeSettings.announcementTextEn}
            href={storeSettings.announcementHref}
            ctaId={storeSettings.announcementCtaId}
            ctaEn={storeSettings.announcementCtaEn}
            updatedAt={storeSettings.updatedAt}
          />
        </Suspense>

        <Suspense fallback={<NavbarFallback />}>
          <PublicNavbar locale={locale} nav={dict.nav} />
        </Suspense>

        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>

        <PublicFooter
          locale={locale}
          nav={dict.nav}
          footer={dict.footer}
          storeSettings={storeSettings}
        />
      </StorefrontMotionProvider>
    </div>
  );
}
