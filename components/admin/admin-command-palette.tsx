"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  Coffee,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  MessageSquareQuote,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface CommandPaletteProductSummary {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

interface CommandPaletteItem {
  id: string;
  group: "Navigasi Cepat" | "Aksi Cepat" | "Produk";
  label: string;
  subtitle?: string;
  keywords: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  href?: string;
  external?: boolean;
}

const STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000/id";

const STATIC_COMMANDS: readonly CommandPaletteItem[] = [
  {
    id: "nav-dashboard",
    group: "Navigasi Cepat",
    label: "Ringkasan Dashboard",
    subtitle: "/admin",
    keywords: "ringkasan dashboard analitik klik grafik",
    icon: LayoutDashboard,
    href: "/admin",
  },
  {
    id: "nav-products",
    group: "Navigasi Cepat",
    label: "Kelola Produk",
    subtitle: "/admin/product",
    keywords: "produk katalog harga varian gilingan",
    icon: Coffee,
    href: "/admin/product",
  },
  {
    id: "nav-reviews",
    group: "Navigasi Cepat",
    label: "Kelola Testimoni",
    subtitle: "/admin/review",
    keywords: "testimoni ulasan review rating",
    icon: MessageSquareQuote,
    href: "/admin/review",
  },
  {
    id: "nav-settings-profile",
    group: "Navigasi Cepat",
    label: "Pengaturan Toko — Profil & Kontak",
    subtitle: "/admin/settings?tab=profile",
    keywords: "pengaturan toko profil kontak email whatsapp alamat jam",
    icon: SlidersHorizontal,
    href: "/admin/settings?tab=profile",
  },
  {
    id: "nav-settings-announcement",
    group: "Navigasi Cepat",
    label: "Pengaturan Toko — Banner Pengumuman",
    subtitle: "/admin/settings?tab=announcement",
    keywords: "banner pengumuman announcement promo copper subtle",
    icon: Megaphone,
    href: "/admin/settings?tab=announcement",
  },
  {
    id: "nav-settings-media",
    group: "Navigasi Cepat",
    label: "Pengaturan Toko — Media Cloudinary",
    subtitle: "/admin/settings?tab=media",
    keywords: "media cloudinary orphan gambar foto scan",
    icon: ImageIcon,
    href: "/admin/settings?tab=media",
  },
  {
    id: "nav-security-account",
    group: "Navigasi Cepat",
    label: "Keamanan — Akun & 2FA",
    subtitle: "/admin/security?tab=account",
    keywords: "keamanan akun 2fa totp sandi password",
    icon: ShieldCheck,
    href: "/admin/security?tab=account",
  },
  {
    id: "nav-security-sessions",
    group: "Navigasi Cepat",
    label: "Keamanan — Sesi Aktif",
    subtitle: "/admin/security?tab=sessions",
    keywords: "sesi aktif perangkat logout cabut",
    icon: ShieldCheck,
    href: "/admin/security?tab=sessions",
  },
  {
    id: "nav-security-audit",
    group: "Navigasi Cepat",
    label: "Keamanan — Log Aktivitas",
    subtitle: "/admin/security?tab=audit",
    keywords: "log aktivitas audit riwayat ekspor",
    icon: ShieldCheck,
    href: "/admin/security?tab=audit",
  },
  {
    id: "act-new-product",
    group: "Aksi Cepat",
    label: "Tambah Produk Baru",
    subtitle: "Buka formulir produk",
    keywords: "tambah buat produk baru create",
    icon: Plus,
    href: "/admin/product?new=1",
  },
  {
    id: "act-new-review",
    group: "Aksi Cepat",
    label: "Tambah Testimoni Baru",
    subtitle: "Buka formulir testimoni",
    keywords: "tambah buat testimoni ulasan baru create",
    icon: Plus,
    href: "/admin/review?new=1",
  },
  {
    id: "act-scan-media",
    group: "Aksi Cepat",
    label: "Pindai Media Orphan Cloudinary",
    subtitle: "Buka tab Media Cloudinary",
    keywords: "pindai scan media orphan bersihkan cloudinary",
    icon: ImageIcon,
    href: "/admin/settings?tab=media",
  },
  {
    id: "act-open-storefront",
    group: "Aksi Cepat",
    label: "Buka Etalase Publik",
    subtitle: STOREFRONT_URL,
    keywords: "lihat toko etalase publik storefront buka",
    icon: Store,
    href: STOREFRONT_URL,
    external: true,
  },
];

interface AdminCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: CommandPaletteProductSummary[];
}

export function AdminCommandPalette({
  open,
  onOpenChange,
  products,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const listboxId = useId();

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    } else if (previousFocusRef.current) {
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      window.setTimeout(() => {
        target.focus?.();
      }, 0);
    }
  }, [open]);

  function handleDialogOpenChange(next: boolean) {
    if (!next) {
      setQuery("");
      setActiveIndex(0);
    }
    onOpenChange(next);
  }

  const items = useMemo<CommandPaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const matchedStatic = STATIC_COMMANDS.filter((item) => {
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.keywords.includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false)
      );
    });

    const matchedProducts: CommandPaletteItem[] = products
      .filter((product) => {
        if (!q) return false;
        return (
          product.name.toLowerCase().includes(q) ||
          product.slug.toLowerCase().includes(q)
        );
      })
      .slice(0, 8)
      .map((product) => ({
        id: `prod-${product.id}`,
        group: "Produk",
        label: product.name,
        subtitle: product.slug,
        keywords: `${product.name} ${product.slug}`,
        icon: Coffee,
        badge: product.isActive ? "Aktif" : "Draft",
        href: `/admin/product?edit=${encodeURIComponent(product.id)}`,
      }));

    return [...matchedStatic, ...matchedProducts];
  }, [products, query]);

  const safeActiveIndex =
    items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1);

  const groupedItems = useMemo(() => {
    const groups: Array<{
      title: CommandPaletteItem["group"];
      entries: Array<{ item: CommandPaletteItem; index: number }>;
    }> = [];

    const order: CommandPaletteItem["group"][] = [
      "Navigasi Cepat",
      "Aksi Cepat",
      "Produk",
    ];

    for (const groupTitle of order) {
      const entries = items
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.group === groupTitle);
      if (entries.length > 0) {
        groups.push({ title: groupTitle, entries });
      }
    }

    return groups;
  }, [items]);

  function executeItem(item: CommandPaletteItem) {
    onOpenChange(false);
    if (!item.href) return;
    if (item.external) {
      window.open(item.href, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(item.href);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (event.key === "Enter") {
      if (safeActiveIndex >= 0 && items[safeActiveIndex]) {
        event.preventDefault();
        executeItem(items[safeActiveIndex]);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      onOpenChange(false);
    }
  }

  const activeOptionId =
    safeActiveIndex >= 0 && items[safeActiveIndex]
      ? `${listboxId}-opt-${items[safeActiveIndex].id}`
      : undefined;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="admin-console-dark max-w-xl gap-0 overflow-hidden rounded-2xl border border-admin-border-strong bg-admin-surface p-0 text-admin-fg shadow-2xl"
      >
        <DialogTitle className="sr-only">
          Command Palette Panel Admin
        </DialogTitle>
        <DialogDescription className="sr-only">
          Cari halaman, aksi cepat, atau produk Kopi Rakyat dengan keyboard.
        </DialogDescription>

        <div className="flex items-center gap-2.5 border-b border-admin-border px-4 py-2">
          <Search
            className="size-4 shrink-0 text-admin-fg-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ketik halaman, aksi, atau nama produk..."
            className="min-h-11 flex-1 bg-transparent text-sm text-admin-fg placeholder:text-admin-placeholder focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Hapus kata kunci pencarian"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
            >
              <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-admin-border bg-admin-canvas px-2.5 font-mono text-[11px] font-medium text-admin-cream hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
          >
            Esc
          </button>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {items.length} hasil ditemukan
        </p>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Hasil Command Palette"
          className="max-h-[60vh] overflow-y-auto p-2"
        >
          {groupedItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-admin-fg-muted">
              Tidak ada halaman, aksi, atau produk yang cocok dengan{" "}
              <span className="font-semibold text-admin-fg">&ldquo;{query}&rdquo;</span>.
            </div>
          ) : (
            groupedItems.map((group) => (
              <div key={group.title} className="mb-2 last:mb-0">
                <p className="px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-admin-cream">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.entries.map(({ item, index }) => {
                    const Icon = item.icon;
                    const isActive = index === safeActiveIndex;

                    return (
                      <button
                        key={item.id}
                        id={`${listboxId}-opt-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => executeItem(item)}
                        className={cn(
                          "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                          isActive
                            ? "bg-admin-subtle text-admin-fg"
                            : "text-admin-fg-muted hover:bg-admin-subtle/60 hover:text-admin-fg",
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            isActive ? "text-admin-copper" : "text-admin-fg-muted",
                          )}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-admin-fg">
                            {item.label}
                          </span>
                          {item.subtitle ? (
                            <span className="block truncate font-mono text-[11px] text-admin-fg-muted">
                              {item.subtitle}
                            </span>
                          ) : null}
                        </span>
                        {item.badge ? (
                          <span
                            className={cn(
                              "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                              item.badge === "Aktif"
                                ? "bg-admin-success-tint text-admin-success"
                                : "bg-admin-canvas text-admin-fg-muted",
                            )}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                        {item.external ? (
                          <ExternalLink
                            className="size-3.5 shrink-0 text-admin-fg-muted"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-border bg-admin-canvas px-4 py-2.5 text-[11px] text-admin-fg-muted">
          <div className="flex items-center gap-3 font-mono">
            <span>↑↓ Pilih</span>
            <span>↵ Buka</span>
            <span>Esc Tutup</span>
          </div>
          <span className="hidden sm:inline">Kopi Rakyat Admin · Ctrl+K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
