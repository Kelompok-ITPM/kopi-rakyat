export const LOCALES = ["id", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";

export function isValidLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const [pathOnly, query] = normalized.split("?");
  const segments = pathOnly.split("/").filter(Boolean);

  if (segments.length > 0 && isValidLocale(segments[0])) {
    segments[0] = targetLocale;
  } else {
    segments.unshift(targetLocale);
  }

  const nextPath = `/${segments.join("/")}`;
  return query ? `${nextPath}?${query}` : nextPath;
}

export function localePath(locale: Locale, path = ""): string {
  const cleanPath = path.replace(/^\/+/, "");
  return cleanPath ? `/${locale}/${cleanPath}` : `/${locale}`;
}

export interface PolicySection {
  title: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export interface Dictionary {
  meta: {
    siteName: string;
    defaultTitle: string;
    defaultDescription: string;
  };
  accessibility: {
    skipToContent: string;
  };
  nav: {
    home: string;
    catalog: string;
    about: string;
    reviews: string;
    policy: string;
    logoAriaLabel: string;
    mainNavAriaLabel: string;
    mobileNavAriaLabel: string;
    openMenuAriaLabel: string;
    mobileMenuTitle: string;
    mobileMenuDescription: string;
    languageSwitcherAriaLabel: string;
    languages: Record<
      Locale,
      {
        full: string;
        short: string;
      }
    >;
  };
  footer: {
    tagline: string;
    description: string;
    columns: {
      explore: string;
      information: string;
      contact: string;
    };
    policyLinks: {
      overview: string;
      refund: string;
      shipping: string;
    };
    contact: {
      emailAriaLabel: string;
      whatsappAriaLabel: string;
      locationLabel: string;
      address: string;
      hoursLabel: string;
      hours: string;
    };
    copyright: string;
    backToTop: string;
    backToTopAriaLabel: string;
  };
  landing: {
    metaTitle: string;
    metaDescription: string;
    chapters: {
      railAriaLabel: string;
      catalogShortcutLabel: string;
      catalogShortcutAriaLabel: string;
      items: readonly {
        id: string;
        number: string;
        label: string;
        ariaLabel: string;
      }[];
    };
    hero: {
      eyebrow: string;
      title: string;
      subtitle: string;
      cta: string;
      scrollCue: string;
      scrollCueAriaLabel: string;
      imageAlt: string;
      collectionTab: string;
      productCta: string;
      showcaseAriaLabel: string;
      variantListAriaLabel: string;
      prevSlideAriaLabel: string;
      nextSlideAriaLabel: string;
      pauseAriaLabel: string;
      playAriaLabel: string;
      productImageAltPrefix: string;
    };
    variantsStage: {
      eyebrow: string;
      heading: string;
      skipToCatalog: string;
      startingFrom: string;
      viewProduct: string;
      exploreCatalog: string;
      tablistAriaLabel: string;
      prevAriaLabel: string;
      nextAriaLabel: string;
      sizesLabel: string;
      notesLabel: string;
      roastMeterLabel: string;
      roastMeterStops: [string, string, string];
      viewCursor: string;
      photoLinkAriaPrefix: string;
    };
    storyCurtain: {
      eyebrow: string;
      introHeading: string;
      introSubtitle: string;
      actNavAriaLabel: string;
      routeAriaLabel: string;
      routeNodes: readonly [string, string, string];
      hotspotsAriaLabel: string;
      hotspotHint: string;
      hotspotPrefix: string;
      prevActAriaLabel: string;
      nextActAriaLabel: string;
      actStages: readonly [string, string, string];
      actHotspots: readonly [
        readonly [
          { number: "1"; title: string; detail: string },
          { number: "2"; title: string; detail: string },
        ],
        readonly [
          { number: "1"; title: string; detail: string },
          { number: "2"; title: string; detail: string },
        ],
        readonly [
          { number: "1"; title: string; detail: string },
          { number: "2"; title: string; detail: string },
        ],
      ];
    };
    spectrum: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      roastGroupLabel: string;
      grindGroupLabel: string;
      grindPriceNotice: string;
      roastStops: Record<
        "Medium" | "Medium-Dark" | "Dark",
        {
          label: string;
          tone: string;
          description: string;
        }
      >;
      grindStops: Record<
        "Biji Utuh" | "Kasar" | "Sedang" | "Halus",
        {
          label: string;
          brewHint: string;
        }
      >;
      resultsPrefix: string;
      resultsSuffix: string;
      startingFrom: string;
      viewProductCta: string;
      emptyTitle: string;
      emptyDescription: string;
      resetCta: string;
      browseCatalogCta: string;
    };
    latestDrop: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      viewAllCta: string;
    };
    special: {
      eyebrow: string;
      heading: string;
      intro: string;
      imageAlt: string;
      readStoryCta: string;
      tablistAriaLabel: string;
      pillars: readonly {
        number: string;
        tag: string;
        title: string;
        description: string;
        caption: string;
        imageAlt: string;
      }[];
    };
    hands: {
      heading: string;
      subtitle: string;
      roles: readonly {
        title: string;
        description: string;
        imageAlt: string;
      }[];
    };
    testimonialsPreview: {
      eyebrow: string;
      pillBadge: string;
      heading: string;
      subtitle: string;
      viewAllCta: string;
      marqueeAriaLabel: string;
    };
  };
  catalog: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    filterAll: string;
    allRoastsLabel: string;
    categoryFilterAriaLabel: string;
    roastFilterAriaLabel: string;
    sortLabel: string;
    sortAriaLabel: string;
    sortOptions: {
      default: string;
      priceAsc: string;
      priceDesc: string;
    };
    showingProductsPrefix: string;
    showingProductsSuffix: string;
    startingFrom: string;
    emptyFilterTitle: string;
    emptyFilterDescription: string;
    resetFilterCta: string;
    emptyCatalogTitle: string;
    emptyCatalogDescription: string;
    backHomeCta: string;
  };
  productDetail: {
    breadcrumbHome: string;
    breadcrumbCatalog: string;
    originLabel: string;
    roastLabel: string;
    tastingNotesLabel: string;
    sizeLabel: string;
    grindLabel: string;
    grindHelperText: string;
    brewHintLabel: string;
    shareButton: string;
    shareCopied: string;
    shareError: string;
    shareAriaLabel: string;
    jumpToProfileCta: string;
    stickyBarAriaLabel: string;
    buyOnShopee: string;
    shopeeUnavailable: string;
    buyOnTokopedia: string;
    descriptionHeading: string;
    notFoundTitle: string;
    notFoundDescription: string;
    backToCatalogCta: string;
    gallery: {
      thumbnailsAriaLabel: string;
      prevAriaLabel: string;
      nextAriaLabel: string;
      zoomCta: string;
      zoomAriaLabel: string;
      lightboxAriaLabel: string;
      closeLightboxAriaLabel: string;
    };
    roasteryProfile: {
      eyebrow: string;
      heading: string;
      roastSpectrumLabel: string;
      availableGrindsLabel: string;
      lightRoastTone: string;
      steps: {
        light: string;
        medium: string;
        mediumDark: string;
        dark: string;
      };
    };
    story: {
      eyebrow: string;
      highlights: readonly {
        title: string;
        description: string;
      }[];
    };
    productReviews: {
      eyebrow: string;
      heading: string;
      countSuffix: string;
      viewAllCta: string;
      emptyTitle: string;
      emptyDescription: string;
      emptyCta: string;
    };
    relatedProducts: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      viewCatalogCta: string;
    };
  };
  about: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    heading: string;
    lead: string;
    storyParagraphs: readonly string[];
    imageAlt: string;
    imageCaption: string;
    roasteryImageAlt: string;
    roasteryImageCaption: string;
    heritageProof: readonly {
      value: string;
      label: string;
    }[];
    journey: {
      eyebrow: string;
      heading: string;
      subtitle: string;
      yearNavAriaLabel: string;
      milestones: readonly {
        id: string;
        year: string;
        phase: string;
        title: string;
        description: string;
        icon:
          | "flame"
          | "sprout"
          | "sparkles"
          | "sliders"
          | "bag"
          | "package"
          | "coffee";
      }[];
    };
    craftEyebrow: string;
    craftHeading: string;
    craftIntro: string;
    craftImageAlt: string;
    craftImageCaption: string;
    pillars: readonly {
      number: string;
      title: string;
      description: string;
    }[];
    closingEyebrow: string;
    closingHeading: string;
    closingDescription: string;
    closingCta: string;
  };
  policy: {
    eyebrow: string;
    navAriaLabel: string;
    sidebarRoutesHeading: string;
    tocHeading: string;
    mobileTocToggle: string;
    pagination: {
      previousLabel: string;
      nextLabel: string;
      backToOverviewLabel: string;
    };
    tabs: {
      overview: string;
      refund: string;
      shipping: string;
    };
    footerContactHint: string;
    overview: {
      metaTitle: string;
      metaDescription: string;
      title: string;
      subtitle: string;
      highlights: readonly {
        title: string;
        detail: string;
      }[];
      sections: readonly PolicySection[];
      quickLinksHeading: string;
      refundCard: {
        title: string;
        description: string;
        cta: string;
      };
      shippingCard: {
        title: string;
        description: string;
        cta: string;
      };
    };
    refund: {
      metaTitle: string;
      metaDescription: string;
      title: string;
      subtitle: string;
      highlights: readonly {
        title: string;
        detail: string;
      }[];
      checklistHeading: string;
      checklistItems: readonly string[];
      flowHeading: string;
      flowSteps: readonly {
        step: string;
        title: string;
        detail: string;
      }[];
      sections: readonly PolicySection[];
    };
    shipping: {
      metaTitle: string;
      metaDescription: string;
      title: string;
      subtitle: string;
      highlights: readonly {
        title: string;
        detail: string;
      }[];
      flowHeading: string;
      flowSteps: readonly {
        step: string;
        title: string;
        detail: string;
      }[];
      sections: readonly PolicySection[];
    };
  };
  reviews: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    totalReviewsLabel: string;
    averageRatingLabel: string;
    ratingAriaPrefix: string;
    ratingAriaOutOf: string;
    filterAll: string;
    filterAriaLabel: string;
    sourceViaPrefix: string;
    sourceLabels: Record<"Shopee" | "WhatsApp" | "Google" | "Lainnya", string>;
    emptyFilterTitle: string;
    emptyFilterDescription: string;
    resetFilterCta: string;
    ctaHeading: string;
    ctaDescription: string;
    ctaButton: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
  };
}

const DICTIONARIES: Record<Locale, Dictionary> = {
  id: {
    meta: {
      siteName: "Kopi Rakyat",
      defaultTitle: "Kopi Rakyat — Cafe & Roastery Malang",
      defaultDescription:
        "Kopi Rakyat Cafe & Roastery Malang sejak 2013. Katalog resmi kopi sangrai biji utuh dan bubuk pilihan dari Dampit dalam kemasan 100gr, 500gr, dan 1000gr.",
    },
    accessibility: {
      skipToContent: "Lewati ke konten utama",
    },
    nav: {
      home: "Beranda",
      catalog: "Katalog",
      about: "Tentang Kami",
      reviews: "Testimoni",
      policy: "Kebijakan",
      logoAriaLabel: "Kopi Rakyat — Kembali ke Beranda",
      mainNavAriaLabel: "Navigasi Utama",
      mobileNavAriaLabel: "Navigasi Mobile",
      openMenuAriaLabel: "Buka menu navigasi",
      mobileMenuTitle: "Menu Navigasi",
      mobileMenuDescription: "Navigasi halaman utama Kopi Rakyat",
      languageSwitcherAriaLabel: "Pilih bahasa tampilan",
      languages: {
        id: {
          full: "Bahasa Indonesia",
          short: "Indo",
        },
        en: {
          full: "English",
          short: "Eng",
        },
      },
    },
    footer: {
      tagline: "Cafe & Roastery, Malang — Sejak 2013",
      description:
        "Menyangrai biji kopi pilihan dari lereng Dampit, Malang dalam bentuk biji utuh dan bubuk segar untuk seduhan rumahan maupun kedai kopi.",
      columns: {
        explore: "Navigasi",
        information: "Informasi",
        contact: "Kontak",
      },
      policyLinks: {
        overview: "Ringkasan Kebijakan",
        refund: "Kebijakan Pengembalian",
        shipping: "Kebijakan Pengiriman",
      },
      contact: {
        emailAriaLabel: "Kirim email ke Kopi Rakyat",
        whatsappAriaLabel: "Hubungi Kopi Rakyat melalui WhatsApp",
        locationLabel: "Lokasi Roastery",
        address: "Jl. Soekarno-Hatta No. 45, Lowokwaru, Kota Malang, Jawa Timur",
        hoursLabel: "Jam Operasional",
        hours: "Senin – Minggu, 09.00 – 21.00 WIB",
      },
      copyright: "© Kopi Rakyat Malang",
      backToTop: "Kembali ke atas",
      backToTopAriaLabel: "Gulir kembali ke bagian paling atas halaman",
    },
    landing: {
      metaTitle: "Kopi Rakyat — Cafe & Roastery Malang Sejak 2013",
      metaDescription:
        "Kopi sangrai segar dari Dampit, Malang dalam pilihan kemasan 100gr, 500gr, dan 1000gr serta empat tingkat gilingan.",
      chapters: {
        railAriaLabel: "Navigasi bab halaman beranda",
        catalogShortcutLabel: "Katalog",
        catalogShortcutAriaLabel: "Langsung buka Katalog Kopi Rakyat",
        items: [
          {
            id: "chapter-01",
            number: "01",
            label: "Pembuka",
            ariaLabel: "Bab 01: Pembuka Kopi Rakyat",
          },
          {
            id: "chapter-02",
            number: "02",
            label: "Koleksi 5 Varian",
            ariaLabel: "Bab 02: Koleksi 5 Varian Kopi Dampit",
          },
          {
            id: "chapter-03",
            number: "03",
            label: "Dari Dampit ke Cangkir",
            ariaLabel: "Bab 03: Cerita Dari Dampit ke Cangkir",
          },
          {
            id: "chapter-04",
            number: "04",
            label: "Spektrum Sangrai",
            ariaLabel: "Bab 04: Spektrum Sangrai dan Gilingan",
          },
          {
            id: "chapter-05",
            number: "05",
            label: "Rilisan Terbaru",
            ariaLabel: "Bab 05: Rilisan Terbaru",
          },
          {
            id: "chapter-06",
            number: "06",
            label: "Testimoni",
            ariaLabel: "Bab 06: Testimoni Pelanggan",
          },
        ],
      },
      hero: {
        eyebrow: "Cafe & Roastery Malang · Sejak 2013",
        title: "Kopi Dampit Sangrai Segar dari Malang",
        subtitle:
          "Kopi Rakyat menyangrai biji pilihan sejak 2013 untuk seduhan rumahan dan kedai kopi.",
        cta: "Jelajahi Katalog",
        scrollCue: "Gulir untuk Menjelajah",
        scrollCueAriaLabel: "Gulir ke Koleksi 5 Varian Kopi Dampit",
        imageAlt:
          "Koleksi lima kemasan kopi sangrai Kopi Rakyat Malang dengan latar studio gelap",
        collectionTab: "Semua Koleksi",
        productCta: "Lihat Produk",
        showcaseAriaLabel: "Etalase varian kopi Kopi Rakyat",
        variantListAriaLabel: "Pilih tampilan varian kopi",
        prevSlideAriaLabel: "Varian sebelumnya",
        nextSlideAriaLabel: "Varian berikutnya",
        pauseAriaLabel: "Jeda pergantian otomatis",
        playAriaLabel: "Putar pergantian otomatis",
        productImageAltPrefix: "Kemasan kopi sangrai",
      },
      variantsStage: {
        eyebrow: "02 / KOLEKSI SANGRAI",
        heading: "Lima Karakter Kopi Dampit",
        skipToCatalog: "Lewati ke Katalog",
        startingFrom: "Mulai",
        viewProduct: "Lihat Produk",
        exploreCatalog: "Jelajahi Katalog",
        tablistAriaLabel: "Pilih varian kopi Kopi Rakyat",
        prevAriaLabel: "Varian kopi sebelumnya",
        nextAriaLabel: "Varian kopi berikutnya",
        sizesLabel: "Kemasan",
        notesLabel: "Catatan Rasa",
        roastMeterLabel: "Tingkat Sangrai",
        roastMeterStops: ["Medium", "Medium-Dark", "Dark"],
        viewCursor: "Lihat",
        photoLinkAriaPrefix: "Lihat detail produk",
      },
      storyCurtain: {
        eyebrow: "03 / DARI DAMPIT KE CANGKIR",
        introHeading: "Dari Dampit ke Cangkir",
        introSubtitle:
          "Tiga tahap teliti dari kebun lereng Dampit dan ruang sangrai Malang hingga seduhan harianmu.",
        actNavAriaLabel: "Pilih tahap perjalanan kopi dari Dampit ke cangkir",
        routeAriaLabel:
          "Jalur perjalanan kopi dari Dampit menuju roastery Malang hingga cangkir",
        routeNodes: ["Dampit", "Malang", "Cangkir"],
        hotspotsAriaLabel: "Titik detail proses craft pada foto tahap kopi",
        hotspotHint: "Pilih angka pada foto untuk melihat catatan proses.",
        hotspotPrefix: "Catatan Craft",
        prevActAriaLabel: "Tahap cerita sebelumnya",
        nextActAriaLabel: "Tahap cerita berikutnya",
        actStages: ["Hulu · Dampit", "Sangrai · Malang", "Giling & Kemas"],
        actHotspots: [
          [
            {
              number: "1",
              title: "Petik Merah Selektif",
              detail:
                "Buah kopi matang dipetik tangan secara selektif oleh mitra petani lereng Dampit.",
            },
            {
              number: "2",
              title: "Pengeringan Terjaga",
              detail:
                "Biji dikeringkan merata di atas para-para rumah pengering agar karakter tetap bersih.",
            },
          ],
          [
            {
              number: "1",
              title: "Konsisten Sejak 2013",
              detail:
                "Profil roast terukur di roastery Malang menjaga stabilitas kualitas di setiap batch.",
            },
            {
              number: "2",
              title: "Karakter Rasa Alami",
              detail:
                "Menonjolkan nuansa cokelat, kacang, rempah, dan citrus secara seimbang.",
            },
          ],
          [
            {
              number: "1",
              title: "4 Pilihan Gilingan Segar",
              detail:
                "Tersedia Biji Utuh, Kasar, Sedang, dan Halus sesuai metode seduh pilihanmu.",
            },
            {
              number: "2",
              title: "Kemasan Segel Rapi",
              detail:
                "Tersedia dalam 100gr, 500gr, dan 1000gr yang disegel rapat siap diseduh di cangkirmu.",
            },
          ],
        ],
      },
      spectrum: {
        eyebrow: "04 / SPEKTRUM RASA & GILINGAN",
        heading: "Temukan Karakter Seduhan Anda",
        subtitle:
          "Pilih profil sangrai dan tingkat gilingan untuk mencocokkan varian Kopi Rakyat dari katalog aktif kami.",
        roastGroupLabel: "Profil Sangrai",
        grindGroupLabel: "Pilihan Gilingan",
        grindPriceNotice:
          "Pilihan gilingan hanya sebagai referensi metode seduh dan tidak mengubah harga (harga ditentukan oleh berat kemasan 100gr, 500gr, atau 1000gr).",
        roastStops: {
          Medium: {
            label: "Medium",
            tone: "Cerah · Bersih · Manis Alami",
            description:
              "Aroma bersih dengan sentuhan citrus, buah manis, dan keasaman ringan—nyaman untuk pour-over maupun seduhan harian.",
          },
          "Medium-Dark": {
            label: "Medium-Dark",
            tone: "Seimbang · Cokelat · Kacang",
            description:
              "Tubuh penuh dan seimbang dengan karakter dark chocolate, kacang panggang, dan karamel—serbaguna untuk kopi hitam maupun susu.",
          },
          Dark: {
            label: "Dark",
            tone: "Pekat · Tebal · Rempah Klasik",
            description:
              "Profil sangrai gelap berkarakter bold, kakao pekat, dan aroma rempah hangat—mantap untuk kopi tubruk tradisional maupun espresso.",
          },
        },
        grindStops: {
          "Biji Utuh": {
            label: "Biji Utuh",
            brewHint: "Giling sendiri · Aroma maksimal",
          },
          Kasar: {
            label: "Kasar",
            brewHint: "French Press · Cold Brew",
          },
          Sedang: {
            label: "Sedang",
            brewHint: "V60 · Pour-Over · Drip",
          },
          Halus: {
            label: "Halus",
            brewHint: "Kopi Tubruk · Espresso",
          },
        },
        resultsPrefix: "Menampilkan",
        resultsSuffix: "kopi cocok",
        startingFrom: "Mulai",
        viewProductCta: "Lihat Detail & Harga",
        emptyTitle: "Belum ada varian aktif untuk kombinasi ini.",
        emptyDescription:
          "Coba ubah profil sangrai atau tingkat gilingan lainnya, atau lihat seluruh koleksi kopi kami di katalog.",
        resetCta: "Reset Pilihan",
        browseCatalogCta: "Buka Katalog",
      },
      latestDrop: {
        eyebrow: "05 / RILISAN TERBARU",
        heading: "Rilisan Terbaru",
        subtitle:
          "Pilihan kopi sangrai segar Dampit dalam bentuk biji utuh dan bubuk dengan kemasan 100gr, 500gr, dan 1000gr.",
        viewAllCta: "Lihat Semua Katalog",
      },
      special: {
        eyebrow: "KEISTIMEWAAN ROASTERY",
        heading: "What Makes Kopi Rakyat So Special",
        intro:
          "Sejak 2013 di Malang, kami menjaga kesederhanaan proses sangrai agar karakter alami kopi Dampit hadir utuh di setiap cangkir.",
        imageAlt:
          "Tangan petani kopi Dampit menyortir buah kopi merah matang di atas para-para bambu",
        readStoryCta: "Baca Cerita Lengkap Kami",
        tablistAriaLabel: "Pilih pilar keunggulan Kopi Rakyat",
        pillars: [
          {
            number: "01",
            tag: "Hulu Lereng Dampit",
            title: "Biji Pilihan Dampit",
            description:
              "Berfokus pada Robusta, Arabica, Lanang, dan Excelsa pilihan dari lereng Dampit dan sekitarnya.",
            caption:
              "Sortir tangan buah kopi matang dari mitra kebun lereng Dampit sebelum proses sangrai.",
            imageAlt:
              "Tangan petani kopi Dampit menyortir buah ceri kopi merah matang di atas para-para bambu",
          },
          {
            number: "02",
            tag: "Roastery Malang · 2013",
            title: "Sangrai Segar Sejak 2013",
            description:
              "Disangrai terukur di Malang dengan profil roast yang konsisten untuk menjaga keseimbangan rasa.",
            caption:
              "Pengawasan langsung tiap batch sangrai di roastery Malang sejak 2013.",
            imageAlt:
              "Tangan penyangrai Kopi Rakyat memeriksa biji kopi sangrai segar dengan sendok sampel di Malang",
          },
          {
            number: "03",
            tag: "4 Tekstur Gilingan",
            title: "Gilingan Sesuai Seduhan",
            description:
              "Tersedia pilihan Biji Utuh, Kasar, Sedang, dan Halus dalam ukuran kemasan 100gr, 500gr, dan 1000gr.",
            caption:
              "Empat tekstur gilingan segar—Biji Utuh, Kasar, Sedang, hingga Halus—sesuai metode seduh.",
            imageAlt:
              "Meja cupping menampilkan empat tekstur gilingan kopi dari Biji Utuh, Kasar, Sedang, hingga Halus",
          },
          {
            number: "04",
            tag: "Dari Roastery ke Cangkir",
            title: "Harga & Transaksi Terbuka",
            description:
              "Informasi produk dan harga tercatat jelas di etalase dengan transaksi aman lewat toko resmi Shopee.",
            caption:
              "Seduhan hangat kopi Dampit dengan spesifikasi jujur dan transaksi aman lewat toko resmi Shopee.",
            imageAlt:
              "Secangkir kopi hitam Dampit hangat dituang dari teko tembaga di atas meja kayu roastery Malang",
          },
        ],
      },
      hands: {
        heading: "Tangan yang Membantu Kopi Rakyat",
        subtitle:
          "Kerja teliti dari kebun dataran tinggi Dampit hingga setiap kemasan kopi yang disegel rapi di Malang.",
        roles: [
          {
            title: "Petani Kopi Dampit",
            description:
              "Mitra petani di lereng Dampit, Malang yang merawat kebun, memetik buah kopi matang secara selektif, dan mengeringkan biji secara terjaga di rumah pengering.",
            imageAlt:
              "Tangan petani kopi Dampit menyortir buah ceri kopi merah matang di atas para-para bambu",
          },
          {
            title: "Penyangrai (Roaster) Malang",
            description:
              "Tim sangrai Kopi Rakyat sejak 2013 yang menjaga konsistensi profil roast agar karakter alami cokelat, kacang, rempah, dan citrus tetap seimbang di setiap batch.",
            imageAlt:
              "Tangan penyangrai Kopi Rakyat memeriksa biji kopi sangrai segar dengan sendok sampel di roastery Malang",
          },
          {
            title: "Tim Sortir, Giling & Pengemasan",
            description:
              "Tangan teliti di balik penyortiran biji akhir, penggilingan segar sesuai pilihan Biji Utuh hingga Halus, dan penyegelan kemasan 100gr, 500gr, hingga 1000gr.",
            imageAlt:
              "Tangan tim pengemasan Kopi Rakyat menyegel kemasan kopi sangrai segar bersama bubuk giling",
          },
        ],
      },
      testimonialsPreview: {
        eyebrow: "ULASAN TERKURASI",
        pillBadge: "Testimoni",
        heading: "Kata Penikmat Kopi Rakyat",
        subtitle:
          "Dipercaya penikmat kopi rumahan, peracik, hingga kedai kopi dari ulasan terkurasi di Shopee, WhatsApp, dan Google.",
        viewAllCta: "Lihat Semua Testimoni",
        marqueeAriaLabel: "Dinding ulasan pelanggan Kopi Rakyat",
      },
    },
    catalog: {
      metaTitle: "Katalog Kopi",
      metaDescription:
        "Jelajahi katalog resmi Kopi Rakyat Malang: Robusta, Arabica, Lanang, dan Excelsa dalam kemasan 100gr, 500gr, dan 1000gr.",
      eyebrow: "ETALASE KOPI",
      title: "Katalog Kopi Rakyat",
      subtitle:
        "Tersedia dalam ukuran kemasan 100gr, 500gr, dan 1000gr dengan pilihan Biji Utuh, Kasar, Sedang, dan Halus.",
      filterAll: "Semua",
      allRoastsLabel: "Semua Sangrai",
      categoryFilterAriaLabel: "Filter kategori kopi",
      roastFilterAriaLabel: "Filter tingkat sangrai",
      sortLabel: "Urutkan",
      sortAriaLabel: "Urutkan daftar produk kopi",
      sortOptions: {
        default: "Urutan Default",
        priceAsc: "Harga Terendah",
        priceDesc: "Harga Tertinggi",
      },
      showingProductsPrefix: "Menampilkan",
      showingProductsSuffix: "produk",
      startingFrom: "Mulai",
      emptyFilterTitle: "Belum ada kopi yang cocok dengan filter ini.",
      emptyFilterDescription:
        "Coba pilih kategori kopi lainnya atau tampilkan seluruh katalog kami.",
      resetFilterCta: "Reset Filter",
      emptyCatalogTitle: "Katalog produk sedang diperbarui.",
      emptyCatalogDescription:
        "Silakan kembali beberapa saat lagi untuk melihat koleksi kopi sangrai terbaru kami.",
      backHomeCta: "Kembali ke Beranda",
    },
    productDetail: {
      breadcrumbHome: "Beranda",
      breadcrumbCatalog: "Katalog",
      originLabel: "Asal Biji",
      roastLabel: "Profil Sangrai",
      tastingNotesLabel: "Catatan Rasa",
      sizeLabel: "Ukuran Kemasan",
      grindLabel: "Pilihan Gilingan",
      grindHelperText:
        "Pilihan gilingan digunakan sebagai referensi saat memesan di marketplace dan tidak mengubah harga.",
      brewHintLabel: "Cocok untuk metode seduh",
      shareButton: "Salin Tautan",
      shareCopied: "Tautan disalin",
      shareError: "Gagal menyalin tautan",
      shareAriaLabel: "Salin tautan halaman produk ini",
      jumpToProfileCta: "Lihat profil sangrai",
      stickyBarAriaLabel: "Ringkasan pembelian cepat",
      buyOnShopee: "Beli di Shopee",
      shopeeUnavailable: "Tautan Shopee belum tersedia",
      buyOnTokopedia: "Beli di Tokopedia",
      descriptionHeading: "Tentang Kopi Ini",
      notFoundTitle: "Produk tidak ditemukan",
      notFoundDescription:
        "Produk yang Anda cari mungkin sudah tidak tersedia atau tautannya telah berubah.",
      backToCatalogCta: "Kembali ke Katalog",
      gallery: {
        thumbnailsAriaLabel: "Pilihan foto produk",
        prevAriaLabel: "Foto sebelumnya",
        nextAriaLabel: "Foto berikutnya",
        zoomCta: "Perbesar",
        zoomAriaLabel: "Perbesar foto produk dalam layar penuh",
        lightboxAriaLabel: "Galeri foto layar penuh",
        closeLightboxAriaLabel: "Tutup galeri layar penuh",
      },
      roasteryProfile: {
        eyebrow: "PROFIL SANGRAI & KARAKTER",
        heading: "Karakter Kopi di Setiap Seduhan",
        roastSpectrumLabel: "Spektrum Sangrai",
        availableGrindsLabel: "Opsi Gilingan Tersedia",
        lightRoastTone: "Ringan · Aromatik · Segar",
        steps: {
          light: "Light",
          medium: "Medium",
          mediumDark: "Medium-Dark",
          dark: "Dark",
        },
      },
      story: {
        eyebrow: "CERITA & KARAKTER",
        highlights: [
          {
            title: "Malang Sejak 2013",
            description:
              "Disangrai konsisten di roastery kami di Malang sejak 2013.",
          },
          {
            title: "Sangrai Segar Small-Batch",
            description:
              "Disangrai terukur dalam batch terkendali dan digiling segar menjelang kirim.",
          },
          {
            title: "Kemasan Rapi & Tersegel",
            description:
              "Dikemas dalam kantong kopi food-grade bersegel rapat untuk menjaga aroma.",
          },
        ],
      },
      productReviews: {
        eyebrow: "ULASAN VARIAN INI",
        heading: "Kata Pembeli Varian Ini",
        countSuffix: "ulasan",
        viewAllCta: "Lihat Semua Testimoni",
        emptyTitle: "Belum ada ulasan khusus untuk varian ini.",
        emptyDescription:
          "Lihat pengalaman penikmat Kopi Rakyat lainnya dari Shopee, WhatsApp, dan Google di halaman testimoni.",
        emptyCta: "Lihat Semua Testimoni",
      },
      relatedProducts: {
        eyebrow: "EKSPLORASI LAINNYA",
        heading: "Varian Kopi Lainnya",
        subtitle:
          "Bandingkan karakter sangrai Dampit lainnya dari katalog aktif kami.",
        viewCatalogCta: "Lihat Semua Katalog",
      },
    },
    about: {
      metaTitle: "Tentang Kami",
      metaDescription:
        "Kisah Kopi Rakyat — Cafe & Roastery di Malang sejak 2013 yang menyangrai kopi pilihan dari lereng Dampit.",
      eyebrow: "TENTANG KOPI RAKYAT",
      heading: "Menyangrai Kopi Dampit di Malang Sejak 2013",
      lead:
        "Kopi Rakyat lahir di Malang sebagai Cafe & Roastery yang berfokus pada kopi sangrai jujur dalam bentuk biji utuh maupun bubuk segar.",
      storyParagraphs: [
        "Berangkat dari kedekatan kami dengan hasil bumi lereng Dampit di Kabupaten Malang, Kopi Rakyat memulai perjalanan sangrai pada tahun 2013 dengan satu tujuan sederhana: menghadirkan kopi sangrai yang konsisten, mudah dinikmati di rumah, dan dapat diandalkan untuk kebutuhan kedai.",
        "Setiap varian—mulai dari Robusta Dampit yang pekat, Arabica beraroma bersih, Biji Lanang yang padat karakter, hingga Excelsa yang khas—disiapkan dalam kemasan 100gr, 500gr, dan 1000gr serta digiling segar sesuai metode seduh Anda.",
      ],
      imageAlt:
        "Petani kopi memeriksa biji kopi yang sedang dikeringkan di para-para rumah pengering",
      imageCaption:
        "Pemilihan dan pengeringan biji kopi yang terjaga menjadi fondasi rasa sebelum proses sangrai di Malang.",
      roasteryImageAlt:
        "Suasana hangat ruang Cafe dan Roastery Kopi Rakyat di Malang dengan mesin sangrai dan meja seduh",
      roasteryImageCaption:
        "Ruang sangrai dan seduh Kopi Rakyat di Malang—tempat setiap batch Dampit dipantau sejak 2013.",
      heritageProof: [
        {
          value: "Sejak 2013",
          label: "Konsisten Menyangrai",
        },
        {
          value: "Roastery Malang",
          label: "Cafe & Sangrai Lokal",
        },
        {
          value: "4 Varietas Dampit",
          label: "Robusta · Arabica · Lanang · Excelsa",
        },
        {
          value: "4 Pilihan Gilingan",
          label: "Biji Utuh hingga Halus",
        },
      ],
      journey: {
        eyebrow: "JEJAK PERJALANAN",
        heading: "Perjalanan Kopi Rakyat dari Masa ke Masa",
        subtitle:
          "Jejak langkah sangrai kami dari ruang kecil di Malang sejak 2013 hingga etalase digital resmi hari ini.",
        yearNavAriaLabel: "Navigasi tahun perjalanan Kopi Rakyat",
        milestones: [
          {
            id: "2013",
            year: "2013",
            phase: "Fondasi · Malang",
            title: "Awal Sangrai di Malang",
            description:
              "Dimulai dari kedai sederhana dan mesin sangrai skala kecil di Malang untuk memperkenalkan kopi Dampit segar kepada penikmat lokal.",
            icon: "flame",
          },
          {
            id: "2015",
            year: "2015",
            phase: "Hulu · Dampit",
            title: "Kemitraan Petani Lereng Dampit",
            description:
              "Membangun hubungan langsung bersama mitra petani di lereng Dampit guna menjaga seleksi petik merah dan pengeringan biji Robusta serta Arabica.",
            icon: "sprout",
          },
          {
            id: "2017",
            year: "2017",
            phase: "Racikan · Profil",
            title: "Standarisasi Profil Roast & Varian",
            description:
              "Menetapkan kurva sangrai konsisten Medium, Medium Dark, dan Dark sekaligus memperkenalkan karakter khas Robusta Lanang serta Excelsa.",
            icon: "sparkles",
          },
          {
            id: "2019",
            year: "2019",
            phase: "Seduhan · Gilingan",
            title: "Pilihan Gilingan Sesuai Seduhan",
            description:
              "Menghadirkan empat opsi gilingan segar—Biji Utuh, Kasar, Sedang, dan Halus—agar praktis untuk tubruk, pour-over, maupun mesin espresso.",
            icon: "sliders",
          },
          {
            id: "2021",
            year: "2021",
            phase: "Jangkauan · Nasional",
            title: "Ekspansi ke Marketplace Resmi",
            description:
              "Membuka toko resmi Kopi Rakyat di Shopee untuk melayani pengiriman kopi sangrai segar antarkota dalam ukuran 100gr, 500gr, dan 1000gr.",
            icon: "bag",
          },
          {
            id: "2023",
            year: "2023",
            phase: "Kualitas · Kemasan",
            title: "Kemasan Bersegel & Pasokan Kedai",
            description:
              "Menyempurnakan standar kemasan food-grade bersegel rapat guna menjaga aroma dan mendukung kebutuhan rutin seduhan rumahan maupun kedai kopi.",
            icon: "package",
          },
          {
            id: "2025-2026",
            year: "2025–2026",
            phase: "Hari Ini · Digital",
            title: "Etalase Digital Resmi Kopi Rakyat",
            description:
              "Menghadirkan katalog web resmi dwibahasa yang menyajikan detail asal biji, catatan rasa, transparansi harga ukuran, dan ulasan terkurasi.",
            icon: "coffee",
          },
        ],
      },
      craftEyebrow: "KEAHLIAN & PRINSIP SANGRAI",
      craftHeading: "Tiga Pilar di Balik Setiap Kemasan",
      craftIntro:
        "Kami menjaga proses dari pemilihan bahan baku hingga informasi pembelian agar pengalaman menikmati kopi terasa lugas dan dapat dipercaya.",
      craftImageAlt:
        "Meja cupping roastery dengan empat mangkuk tekstur gilingan kopi dari Biji Utuh, Kasar, Sedang, hingga Halus",
      craftImageCaption:
        "Empat karakter gilingan segar—Biji Utuh, Kasar, Sedang, dan Halus—disiapkan sesuai metode seduh pilihan Anda.",
      pillars: [
        {
          number: "01",
          title: "Asal Biji Pilihan",
          description:
            "Berfokus pada kopi Dampit—Robusta, Arabica, Lanang, dan Excelsa—yang diseleksi untuk menjaga karakter rasa alami cokelat, kacang, rempah, dan buah yang bersih.",
        },
        {
          number: "02",
          title: "Gilingan Sesuai Seduhan",
          description:
            "Tersedia dalam empat pilihan: Biji Utuh, Kasar, Sedang, dan Halus agar cocok untuk tubruk, pour-over, French press, hingga espresso rumahan maupun kedai kopi.",
        },
        {
          number: "03",
          title: "Transparansi & Kemudahan",
          description:
            "Seluruh detail berat kemasan, profil sangrai, dan harga tersaji rapi di etalase ini, sementara transaksi tetap aman melalui toko resmi Kopi Rakyat di marketplace.",
        },
      ],
      closingEyebrow: "CAFE & ROASTERY MALANG — SEJAK 2013",
      closingHeading: "Temukan Kopi yang Pas untuk Seduhan Harian Anda",
      closingDescription:
        "Jelajahi seluruh varian biji utuh dan bubuk Kopi Rakyat dalam kemasan 100gr, 500gr, hingga 1000gr. Untuk pertanyaan langsung, silakan hubungi kami melalui ikon Email atau WhatsApp di bagian footer.",
      closingCta: "Lihat Katalog Kopi",
    },
    policy: {
      eyebrow: "INFORMASI & KEBIJAKAN",
      navAriaLabel: "Navigasi halaman kebijakan",
      sidebarRoutesHeading: "Halaman Kebijakan",
      tocHeading: "Di Halaman Ini",
      mobileTocToggle: "Daftar Isi Pasal",
      pagination: {
        previousLabel: "Sebelumnya",
        nextLabel: "Selanjutnya",
        backToOverviewLabel: "Kembali ke Ringkasan",
      },
      tabs: {
        overview: "Ringkasan Kebijakan",
        refund: "Kebijakan Pengembalian",
        shipping: "Kebijakan Pengiriman",
      },
      footerContactHint:
        "Masih ada pertanyaan mengenai produk atau pesanan Anda? Gunakan ikon Email atau WhatsApp pada kolom Kontak di bagian footer.",
      overview: {
        metaTitle: "Ringkasan Kebijakan",
        metaDescription:
          "Ringkasan peran etalase resmi Kopi Rakyat Malang dan mekanisme pembelian aman melalui marketplace resmi.",
        title: "Ringkasan Kebijakan Kopi Rakyat",
        subtitle:
          "Panduan singkat mengenai fungsi etalase resmi ini serta mekanisme pembelian, pengembalian, dan pengiriman pesanan kopi Anda.",
        highlights: [
          {
            title: "Katalog & Referensi Resmi",
            detail:
              "Info asal biji, berat 100gr–1000gr, dan harga resmi Malang.",
          },
          {
            title: "Transaksi via Shopee & Tokopedia",
            detail:
              "Checkout langsung melalui toko resmi marketplace kami.",
          },
          {
            title: "Perlindungan Escrow Marketplace",
            detail:
              "Pembayaran, promo kirim, dan komplain terlindungi aplikasi.",
          },
        ],
        sections: [
          {
            title: "Peran Website Etalase Resmi",
            paragraphs: [
              "Website Kopi Rakyat berfungsi sebagai katalog resmi untuk membantu Anda mengenal asal biji, profil sangrai, catatan rasa, pilihan ukuran kemasan (100gr, 500gr, 1000gr), opsi gilingan (Biji Utuh, Kasar, Sedang, Halus), serta referensi harga resmi dari roastery kami di Malang.",
              "Kami tidak memproses pembayaran, keranjang belanja, maupun kalkulasi ongkos kirim secara langsung di website ini agar seluruh transaksi tetap sederhana dan aman.",
            ],
          },
          {
            title: "Transaksi Melalui Marketplace Resmi",
            paragraphs: [
              "Setiap tombol pembelian pada halaman detail produk mengarahkan Anda langsung ke toko resmi Kopi Rakyat di Shopee (serta Tokopedia bila tersedia pada produk tersebut).",
            ],
            bullets: [
              "Pembayaran, promo pengiriman, dan rekening bersama dilindungi sepenuhnya oleh sistem marketplace resmi.",
              "Pilihan ukuran kemasan dan catatan tingkat gilingan dapat dikonfirmasi kembali pada halaman pesanan marketplace sebelum checkout.",
              "Segala bentuk pelacakan kurir dan pengajuan komplain pesanan mengikuti alur resmi aplikasi marketplace terkait.",
            ],
          },
        ],
        quickLinksHeading: "Detail Kebijakan Lainnya",
        refundCard: {
          title: "Kebijakan Pengembalian & Komplain",
          description:
            "Ketentuan kemasan rusak, ketidaksesuaian ukuran atau gilingan, syarat video unboxing, dan alur resolusi resmi Shopee.",
          cta: "Baca Kebijakan Pengembalian",
        },
        shippingCard: {
          title: "Kebijakan Pengiriman & Pengemasan",
          description:
            "Jadwal pemrosesan pesanan, standar pengemasan kopi sangrai segar, pilihan kurir marketplace, dan pelacakan paket.",
          cta: "Baca Kebijakan Pengiriman",
        },
      },
      refund: {
        metaTitle: "Kebijakan Pengembalian",
        metaDescription:
          "Kebijakan pengembalian barang, syarat video unboxing, dan prosedur komplain pesanan Kopi Rakyat melalui marketplace resmi.",
        title: "Kebijakan Pengembalian & Komplain",
        subtitle:
          "Kami menjaga setiap kemasan kopi sebelum dikirim. Berikut ketentuan jelas apabila terjadi kendala pada pesanan yang Anda terima.",
        highlights: [
          {
            title: "Wajib Video Unboxing Utuh",
            detail:
              "Rekaman tanpa jeda dari paket tersegel hingga isi & label terlihat.",
          },
          {
            title: "Foto Resi & Kemasan",
            detail:
              "Sertakan foto label kirim serta bagian kemasan yang berkendala.",
          },
          {
            title: "Ajukan Sebelum Pesanan Selesai",
            detail:
              "Kirim klaim selama masih dalam masa garansi marketplace.",
          },
        ],
        checklistHeading: "Checklist Bukti Unboxing",
        checklistItems: [
          "Video unboxing utuh tanpa jeda sejak paket masih tersegel rapi",
          "Foto resi pengiriman dan bagian kemasan yang rusak atau tidak sesuai",
          "Diajukan sebelum status pesanan selesai otomatis di aplikasi marketplace",
        ],
        flowHeading: "Alur 3 Langkah Resolusi Marketplace",
        flowSteps: [
          {
            step: "01",
            title: "Rekam Unboxing Utuh",
            detail:
              "Mulai rekam sebelum segel paket dibuka hingga label produk terlihat jelas.",
          },
          {
            step: "02",
            title: "Lampirkan Resi & Foto",
            detail:
              "Foto resi pengiriman serta bagian kemasan yang rusak atau keliru.",
          },
          {
            step: "03",
            title: "Ajukan di Pusat Resolusi",
            detail:
              "Kirim klaim melalui Shopee atau Tokopedia sebelum pesanan selesai.",
          },
        ],
        sections: [
          {
            title: "Kondisi yang Memenuhi Syarat Pengajuan Komplain",
            paragraphs: [
              "Pengajuan komplain atau pengembalian dana/barang dapat diproses apabila pesanan yang diterima mengalami kendala berikut:",
            ],
            bullets: [
              "Kemasan kopi robek, bocor, atau rusak berat saat diterima dari kurir.",
              "Ukuran berat kemasan (100gr, 500gr, atau 1000gr) tidak sesuai dengan pesanan yang dibayar.",
              "Tingkat gilingan (Biji Utuh, Kasar, Sedang, atau Halus) atau varian kopi yang dikirim tidak sesuai dengan pesanan pada catatan marketplace.",
            ],
          },
          {
            title: "Syarat Bukti Unboxing",
            paragraphs: [
              "Untuk mempercepat verifikasi bersama pihak marketplace dan tim pengemasan kami, harap sertakan bukti berikut saat mengajukan komplain:",
            ],
            bullets: [
              "Video unboxing utuh tanpa jeda sejak paket masih tersegel rapi hingga isi kemasan dan label produk terlihat jelas.",
              "Foto resi pengiriman serta foto bagian kemasan yang mengalami kerusakan atau ketidaksesuaian.",
              "Pengajuan dilakukan sebelum status pesanan selesai otomatis atau masih dalam masa garansi pengembalian di aplikasi marketplace.",
            ],
          },
          {
            title: "Mekanisme Resolusi Resmi di Shopee & Marketplace",
            paragraphs: [
              "Seluruh proses pengembalian barang maupun pengembalian dana mengikuti mekanisme Pusat Resolusi resmi Shopee (atau Tokopedia jika dipesan melalui Tokopedia).",
              "Website ini tidak menyediakan formulir tiket komplain otomatis. Cukup ajukan pengembalian langsung dari halaman detail pesanan Anda di aplikasi marketplace agar dana dan perlindungan pembeli tetap terjaga.",
            ],
          },
          {
            title: "Pengecualian Pengembalian",
            paragraphs: [
              "Karena kopi merupakan produk pangan sangrai segar yang sering digiling sesuai pesanan, pengembalian tidak berlaku untuk:",
            ],
            bullets: [
              "Perbedaan preferensi rasa pribadi apabila produk, berat, dan tingkat gilingan sudah sesuai pesanan.",
              "Kesalahan pemilihan varian berat atau tingkat gilingan dari pihak pembeli saat checkout.",
              "Kemasan yang telah dibuka tanpa disertai bukti video unboxing yang menunjukkan kendala sejak awal.",
            ],
          },
        ],
      },
      shipping: {
        metaTitle: "Kebijakan Pengiriman",
        metaDescription:
          "Informasi jadwal pemrosesan, pengemasan kopi sangrai segar, pilihan kurir, dan pelacakan pengiriman Kopi Rakyat Malang.",
        title: "Kebijakan Pengiriman & Pengemasan",
        subtitle:
          "Setiap pesanan kopi Kopi Rakyat disiapkan dari roastery kami di Malang dengan pengemasan rapat agar aroma dan kesegaran tetap terjaga di perjalanan.",
        highlights: [
          {
            title: "Cut-Off 14.00 WIB Hari Kerja",
            detail:
              "Pesanan lunas sebelum 14.00 diprioritaskan kirim hari yang sama.",
          },
          {
            title: "Giling Segar Menjelang Kirim",
            detail:
              "Kopi bubuk digiling segar dan dikemas food-grade bersegel.",
          },
          {
            title: "Resi Otomatis di Aplikasi Marketplace",
            detail:
              "Lacak paket langsung melalui menu Pesanan Saya.",
          },
        ],
        flowHeading: "Alur 4 Tahap Pemrosesan & Kirim",
        flowSteps: [
          {
            step: "01",
            title: "Konfirmasi < 14.00 WIB",
            detail:
              "Pesanan lunas pada hari kerja masuk antrean proses hari yang sama.",
          },
          {
            step: "02",
            title: "Sangrai / Giling Segar",
            detail:
              "Kopi bubuk digiling segar sesuai catatan Kasar, Sedang, atau Halus.",
          },
          {
            step: "03",
            title: "Kemas Food-Grade Bersegel",
            detail:
              "Disegel rapat dengan pelindung tambahan untuk pengiriman antarkota.",
          },
          {
            step: "04",
            title: "Serah Kurir & Lacak Resi",
            detail:
              "Nomor resi terbit otomatis di aplikasi Shopee atau Tokopedia.",
          },
        ],
        sections: [
          {
            title: "Jadwal Pemrosesan & Batas Waktu Pesanan",
            paragraphs: [
              "Pesanan yang terkonfirmasi lunas di toko resmi marketplace sebelum pukul 14.00 WIB pada hari kerja diprioritaskan untuk diproses dan diserahkan ke kurir pada hari yang sama.",
              "Pesanan yang masuk setelah batas waktu tersebut, pada hari Minggu, atau hari libur nasional akan diproses pada hari operasional berikutnya.",
            ],
          },
          {
            title: "Standar Pengemasan Kopi Sangrai & Bubuk",
            paragraphs: [
              "Setiap varian 100gr, 500gr, dan 1000gr dikemas dalam kantong kopi food-grade bersegel rapat untuk menjaga kualitas aroma.",
            ],
            bullets: [
              "Untuk pesanan kopi bubuk (Kasar, Sedang, atau Halus), penggilingan dilakukan segar menjelang pengemasan berdasarkan catatan pesanan Anda.",
              "Paket dilapisi pelindung tambahan agar kemasan tidak mudah tertekan atau robek selama proses pengiriman antarkota.",
            ],
          },
          {
            title: "Pilihan Kurir & Ongkos Kirim",
            paragraphs: [
              "Layanan ekspedisi (reguler, hemat, maupun kargo untuk pembelian jumlah besar) serta estimasi ongkos kirim dipilih dan dihitung langsung melalui halaman checkout Shopee atau Tokopedia.",
              "Website etalase ini tidak menyediakan kalkulator ongkos kirim mandiri agar tarif selalu akurat sesuai alamat dan promo pengiriman akun marketplace Anda.",
            ],
          },
          {
            title: "Pelacakan Status Pengiriman",
            paragraphs: [
              "Nomor resi otomatis terbit di aplikasi marketplace segera setelah paket diserahkan ke pihak kurir. Anda dapat memantau pergerakan paket secara langsung melalui menu Pesanan Saya di aplikasi Shopee atau Tokopedia.",
            ],
          },
        ],
      },
    },
    reviews: {
      metaTitle: "Testimoni Pelanggan",
      metaDescription:
        "Kumpulan ulasan terkurasi dari penikmat Kopi Rakyat Malang di Shopee, WhatsApp, dan Google.",
      eyebrow: "ULASAN TERKURASI",
      title: "Testimoni Pelanggan",
      subtitle:
        "Ulasan terkurasi dari pembeli Kopi Rakyat melalui Shopee, WhatsApp, dan Google.",
      totalReviewsLabel: "ulasan terkurasi",
      averageRatingLabel: "rata-rata rating",
      ratingAriaPrefix: "Rating",
      ratingAriaOutOf: "dari 5",
      filterAll: "Semua",
      filterAriaLabel: "Filter testimoni berdasarkan sumber ulasan",
      sourceViaPrefix: "Via",
      sourceLabels: {
        Shopee: "Shopee",
        WhatsApp: "WhatsApp",
        Google: "Google",
        Lainnya: "Lainnya",
      },
      emptyFilterTitle: "Belum ada ulasan dari sumber ini.",
      emptyFilterDescription:
        "Pilih sumber ulasan lain atau tampilkan semua testimoni pelanggan Kopi Rakyat.",
      resetFilterCta: "Tampilkan Semua Ulasan",
      ctaHeading: "Ingin mencoba seduhan Kopi Rakyat?",
      ctaDescription:
        "Jelajahi seluruh pilihan biji utuh dan bubuk sangrai segar dari Malang.",
      ctaButton: "Jelajahi Katalog",
      emptyTitle: "Belum ada testimoni yang ditampilkan saat ini.",
      emptyDescription:
        "Sambil menunggu ulasan terbaru dikurasi, Anda dapat melihat katalog kopi sangrai kami.",
      emptyCta: "Lihat Katalog Kopi",
    },
  },
  en: {
    meta: {
      siteName: "Kopi Rakyat",
      defaultTitle: "Kopi Rakyat — Cafe & Roastery Malang",
      defaultDescription:
        "Kopi Rakyat Cafe & Roastery in Malang since 2013. Official storefront catalog of freshly roasted Dampit whole-bean and ground coffee in 100gr, 500gr, and 1000gr.",
    },
    accessibility: {
      skipToContent: "Skip to main content",
    },
    nav: {
      home: "Home",
      catalog: "Catalog",
      about: "About Us",
      reviews: "Reviews",
      policy: "Policy",
      logoAriaLabel: "Kopi Rakyat — Back to Home",
      mainNavAriaLabel: "Main Navigation",
      mobileNavAriaLabel: "Mobile Navigation",
      openMenuAriaLabel: "Open navigation menu",
      mobileMenuTitle: "Navigation Menu",
      mobileMenuDescription: "Browse Kopi Rakyat public pages",
      languageSwitcherAriaLabel: "Select display language",
      languages: {
        id: {
          full: "Bahasa Indonesia",
          short: "Indo",
        },
        en: {
          full: "English",
          short: "Eng",
        },
      },
    },
    footer: {
      tagline: "Cafe & Roastery, Malang — Since 2013",
      description:
        "Roasting selected coffee beans from the slopes of Dampit, Malang in whole-bean and freshly ground bags for home brewers and coffee shops.",
      columns: {
        explore: "Explore",
        information: "Information",
        contact: "Contact",
      },
      policyLinks: {
        overview: "Policy Overview",
        refund: "Refund Policy",
        shipping: "Shipping Policy",
      },
      contact: {
        emailAriaLabel: "Send an email to Kopi Rakyat",
        whatsappAriaLabel: "Contact Kopi Rakyat on WhatsApp",
        locationLabel: "Roastery Location",
        address: "Jl. Soekarno-Hatta No. 45, Lowokwaru, Malang, East Java",
        hoursLabel: "Operating Hours",
        hours: "Mon – Sun, 09:00 – 21:00 WIB",
      },
      copyright: "© Kopi Rakyat Malang",
      backToTop: "Back to top",
      backToTopAriaLabel: "Scroll back to the top of the page",
    },
    landing: {
      metaTitle: "Kopi Rakyat — Cafe & Roastery Malang Since 2013",
      metaDescription:
        "Freshly roasted Dampit coffee from Malang in 100gr, 500gr, and 1000gr packs with four grind options.",
      chapters: {
        railAriaLabel: "Home page chapters navigation",
        catalogShortcutLabel: "Catalog",
        catalogShortcutAriaLabel: "Jump directly to Kopi Rakyat Catalog",
        items: [
          {
            id: "chapter-01",
            number: "01",
            label: "Opening",
            ariaLabel: "Chapter 01: Opening Hero",
          },
          {
            id: "chapter-02",
            number: "02",
            label: "5-Variant Stage",
            ariaLabel: "Chapter 02: Five Dampit Coffee Variants",
          },
          {
            id: "chapter-03",
            number: "03",
            label: "From Dampit to Cup",
            ariaLabel: "Chapter 03: Story From Dampit to Cup",
          },
          {
            id: "chapter-04",
            number: "04",
            label: "Roast Spectrum",
            ariaLabel: "Chapter 04: Interactive Roast & Grind Spectrum",
          },
          {
            id: "chapter-05",
            number: "05",
            label: "Latest Drop",
            ariaLabel: "Chapter 05: Latest Drop",
          },
          {
            id: "chapter-06",
            number: "06",
            label: "Testimonials",
            ariaLabel: "Chapter 06: Customer Testimonials",
          },
        ],
      },
      hero: {
        eyebrow: "Malang Cafe & Roastery · Since 2013",
        title: "Freshly Roasted Dampit Coffee from Malang",
        subtitle:
          "Kopi Rakyat has been roasting selected coffee beans since 2013 for home brewers and cafes.",
        cta: "Explore Catalog",
        scrollCue: "Scroll to Explore",
        scrollCueAriaLabel: "Scroll to the Five Dampit Coffee Variants",
        imageAlt:
          "Five Kopi Rakyat roasted coffee bags photographed against a dark studio backdrop",
        collectionTab: "All Collection",
        productCta: "View Product",
        showcaseAriaLabel: "Kopi Rakyat coffee lineup showcase",
        variantListAriaLabel: "Select coffee variant preview",
        prevSlideAriaLabel: "Previous coffee variant",
        nextSlideAriaLabel: "Next coffee variant",
        pauseAriaLabel: "Pause automatic showcase",
        playAriaLabel: "Resume automatic showcase",
        productImageAltPrefix: "Roasted coffee bag of",
      },
      variantsStage: {
        eyebrow: "02 / ROAST LINEUP",
        heading: "Five Dampit Roast Profiles",
        skipToCatalog: "Skip to Catalog",
        startingFrom: "From",
        viewProduct: "View Product",
        exploreCatalog: "Explore Catalog",
        tablistAriaLabel: "Select a Kopi Rakyat coffee variant",
        prevAriaLabel: "Previous coffee variant",
        nextAriaLabel: "Next coffee variant",
        sizesLabel: "Pack sizes",
        notesLabel: "Tasting Notes",
        roastMeterLabel: "Roast Level",
        roastMeterStops: ["Medium", "Medium-Dark", "Dark"],
        viewCursor: "View",
        photoLinkAriaPrefix: "View product details for",
      },
      storyCurtain: {
        eyebrow: "03 / FROM DAMPIT TO CUP",
        introHeading: "From Dampit to Cup",
        introSubtitle:
          "Three careful stages from the slopes of Dampit and our Malang roastery to your daily cup.",
        actNavAriaLabel: "Select a Kopi Rakyat craft stage",
        routeAriaLabel:
          "Coffee craft journey route from Dampit to the Malang roastery and cup",
        routeNodes: ["Dampit", "Malang", "Cup"],
        hotspotsAriaLabel: "Interactive craft detail points on the stage photo",
        hotspotHint: "Select a number on the photo to read craft notes.",
        hotspotPrefix: "Craft Note",
        prevActAriaLabel: "Previous craft stage",
        nextActAriaLabel: "Next craft stage",
        actStages: ["Origin · Dampit", "Roastery · Malang", "Grind & Seal"],
        actHotspots: [
          [
            {
              number: "1",
              title: "Selective Red-Cherry Harvest",
              detail:
                "Ripe coffee cherries are hand-picked selectively by partner growers on the Dampit slopes.",
            },
            {
              number: "2",
              title: "Careful Raised-Bed Drying",
              detail:
                "Beans are dried evenly on raised drying beds inside the drying house to preserve clean character.",
            },
          ],
          [
            {
              number: "1",
              title: "Consistent Since 2013",
              detail:
                "Measured roast curves at our Malang roastery keep every batch steady and balanced.",
            },
            {
              number: "2",
              title: "Natural Flavor Character",
              detail:
                "Highlights balanced chocolate, roasted nut, spice, and citrus notes in every release.",
            },
          ],
          [
            {
              number: "1",
              title: "4 Fresh Grind Options",
              detail:
                "Available in Whole Bean, Coarse, Medium, and Fine grinds matched to your brew method.",
            },
            {
              number: "2",
              title: "Tightly Sealed Packs",
              detail:
                "Freshly sealed in 100gr, 500gr, and 1000gr pouches ready to brew in your cup.",
            },
          ],
        ],
      },
      spectrum: {
        eyebrow: "04 / ROAST & GRIND SPECTRUM",
        heading: "Match Your Ideal Brew",
        subtitle:
          "Select your preferred roast profile and grind size to filter matching releases from our live coffee catalog.",
        roastGroupLabel: "Roast Profile",
        grindGroupLabel: "Grind Preference",
        grindPriceNotice:
          "Grind selection serves as your brew reference and does not change price (pricing is set by 100gr, 500gr, or 1000gr pack weight).",
        roastStops: {
          Medium: {
            label: "Medium",
            tone: "Bright · Clean · Sweet",
            description:
              "Clean aromatics with citrus, sweet fruit notes, and gentle acidity well suited for pour-over and everyday filter brews.",
          },
          "Medium-Dark": {
            label: "Medium-Dark",
            tone: "Balanced · Chocolate · Nutty",
            description:
              "Full-bodied balance with dark chocolate, roasted nut, and caramel notes—versatile for black coffee and milk-based drinks.",
          },
          Dark: {
            label: "Dark",
            tone: "Bold · Intense · Classic Spice",
            description:
              "Deep roasted profile delivering bold cocoa, warm spice, and rich body built for Indonesian tubruk or espresso.",
          },
        },
        grindStops: {
          "Biji Utuh": {
            label: "Whole Bean",
            brewHint: "Home grinder · Peak aroma",
          },
          Kasar: {
            label: "Coarse",
            brewHint: "French Press · Cold Brew",
          },
          Sedang: {
            label: "Medium",
            brewHint: "V60 · Pour-Over · Drip",
          },
          Halus: {
            label: "Fine",
            brewHint: "Tubruk · Espresso",
          },
        },
        resultsPrefix: "Showing",
        resultsSuffix: "matching coffees",
        startingFrom: "From",
        viewProductCta: "View Details & Pricing",
        emptyTitle: "No active coffees match this combination right now.",
        emptyDescription:
          "Try another roast level or grind preference, or browse our complete freshly roasted lineup in the catalog.",
        resetCta: "Reset Selection",
        browseCatalogCta: "Open Catalog",
      },
      latestDrop: {
        eyebrow: "05 / LATEST DROP",
        heading: "Latest Drop",
        subtitle:
          "Freshly roasted Dampit whole-bean and ground releases available in 100gr, 500gr, and 1000gr.",
        viewAllCta: "View Full Catalog",
      },
      special: {
        eyebrow: "ROASTERY CRAFT",
        heading: "What Makes Kopi Rakyat So Special",
        intro:
          "In Malang since 2013, we keep roasting honest and consistent so the natural character of Dampit coffee comes through in every cup.",
        imageAlt:
          "Dampit coffee farmer hands sorting ripe red coffee cherries on a woven bamboo tray",
        readStoryCta: "Read Our Full Story",
        tablistAriaLabel: "Select a Kopi Rakyat craft pillar",
        pillars: [
          {
            number: "01",
            tag: "Dampit Slopes Origin",
            title: "Selected Dampit Beans",
            description:
              "Focused on Dampit Robusta, Arabica, Peaberry (Lanang), and Excelsa sourced from East Java highlands.",
            caption:
              "Hand-sorted ripe cherries sourced from partner growers on the Dampit slopes.",
            imageAlt:
              "Dampit coffee farmer hands sorting ripe red coffee cherries on a woven bamboo drying tray",
          },
          {
            number: "02",
            tag: "Malang Roastery · 2013",
            title: "Freshly Roasted Since 2013",
            description:
              "Small-batch roasting in Malang with consistent roast profiles that keep sweetness and body balanced.",
            caption:
              "Hands-on batch monitoring at our Malang roastery since 2013.",
            imageAlt:
              "Kopi Rakyat roaster inspecting freshly roasted coffee beans with a sample trier in Malang",
          },
          {
            number: "03",
            tag: "4 Grind Textures",
            title: "Grind Matched to Your Brew",
            description:
              "Available in Whole Bean, Coarse, Medium, and Fine grinds across 100gr, 500gr, and 1000gr packs.",
            caption:
              "Four fresh grind textures—Whole Bean, Coarse, Medium, and Fine—tailored to your brew.",
            imageAlt:
              "Roastery cupping table displaying four coffee grind textures from Whole Bean to Fine",
          },
          {
            number: "04",
            tag: "From Roastery to Cup",
            title: "Transparent Pricing & Safe Checkout",
            description:
              "Clear storefront specs and pricing paired with buyer-protected checkout on our official Shopee store.",
            caption:
              "Warm Dampit brew backed by clear storefront specs and safe official Shopee checkout.",
            imageAlt:
              "Steaming cup of Dampit black coffee poured from a copper kettle on a rustic wooden table in Malang",
          },
        ],
      },
      hands: {
        heading: "The Hands Behind Kopi Rakyat",
        subtitle:
          "Dedicated craft from Dampit highland drying beds to every freshly sealed bag in Malang.",
        roles: [
          {
            title: "Dampit Coffee Farmers",
            description:
              "Partner growers on the slopes of Dampit, Malang who tend the farms, hand-pick ripe cherries selectively, and dry the beans carefully on raised beds.",
            imageAlt:
              "Dampit coffee farmer hands sorting ripe red coffee cherries on a woven bamboo drying tray",
          },
          {
            title: "Malang Roasters",
            description:
              "Our Malang roasting crew since 2013, maintaining balanced roast curves so natural chocolate, nutty, spice, and citrus notes stay consistent batch after batch.",
            imageAlt:
              "Kopi Rakyat roaster inspecting freshly roasted coffee beans with a sample trier in Malang",
          },
          {
            title: "Sorting, Grinding & Packing Crew",
            description:
              "Careful hands handling final bean sorting, fresh grinding from Whole Bean to Fine, and sealing every 100gr, 500gr, and 1000gr bag before dispatch.",
            imageAlt:
              "Kopi Rakyat packing team sealing freshly roasted coffee pouches alongside freshly ground coffee",
          },
        ],
      },
      testimonialsPreview: {
        eyebrow: "CURATED REVIEWS",
        pillBadge: "Testimonials",
        heading: "What Our Customers Say",
        subtitle:
          "Loved by home brewers, daily coffee drinkers, and cafe owners across Shopee, WhatsApp, and Google.",
        viewAllCta: "View All Reviews",
        marqueeAriaLabel: "Kopi Rakyat customer testimonials wall",
      },
    },
    catalog: {
      metaTitle: "Coffee Catalog",
      metaDescription:
        "Browse the official Kopi Rakyat Malang catalog: Robusta, Arabica, Lanang, and Excelsa in 100gr, 500gr, and 1000gr.",
      eyebrow: "COFFEE STOREFRONT",
      title: "Kopi Rakyat Catalog",
      subtitle:
        "Available in 100gr, 500gr, and 1000gr bags with Whole Bean, Coarse, Medium, and Fine grind options.",
      filterAll: "All",
      allRoastsLabel: "All Roasts",
      categoryFilterAriaLabel: "Filter by coffee category",
      roastFilterAriaLabel: "Filter by roast level",
      sortLabel: "Sort by",
      sortAriaLabel: "Sort coffee catalog",
      sortOptions: {
        default: "Default Order",
        priceAsc: "Lowest Price",
        priceDesc: "Highest Price",
      },
      showingProductsPrefix: "Showing",
      showingProductsSuffix: "products",
      startingFrom: "From",
      emptyFilterTitle: "No coffee matches this filter yet.",
      emptyFilterDescription:
        "Try selecting another coffee category or reset the filter to view the full catalog.",
      resetFilterCta: "Reset Filter",
      emptyCatalogTitle: "The coffee catalog is currently being updated.",
      emptyCatalogDescription:
        "Please check back shortly for our latest freshly roasted coffee releases.",
      backHomeCta: "Back to Home",
    },
    productDetail: {
      breadcrumbHome: "Home",
      breadcrumbCatalog: "Catalog",
      originLabel: "Origin",
      roastLabel: "Roast Level",
      tastingNotesLabel: "Tasting Notes",
      sizeLabel: "Pack Size",
      grindLabel: "Grind Option",
      grindHelperText:
        "Grind selection serves as your ordering reference on the marketplace and does not change the price.",
      brewHintLabel: "Best for brew methods",
      shareButton: "Copy Link",
      shareCopied: "Link copied",
      shareError: "Could not copy link",
      shareAriaLabel: "Copy link to this product page",
      jumpToProfileCta: "View roast profile",
      stickyBarAriaLabel: "Quick purchase summary",
      buyOnShopee: "Buy on Shopee",
      shopeeUnavailable: "Shopee link not available yet",
      buyOnTokopedia: "Buy on Tokopedia",
      descriptionHeading: "About This Coffee",
      notFoundTitle: "Product not found",
      notFoundDescription:
        "The coffee you are looking for may no longer be active or the link has changed.",
      backToCatalogCta: "Back to Catalog",
      gallery: {
        thumbnailsAriaLabel: "Product photo thumbnails",
        prevAriaLabel: "Previous photo",
        nextAriaLabel: "Next photo",
        zoomCta: "Zoom",
        zoomAriaLabel: "View product photo in fullscreen",
        lightboxAriaLabel: "Fullscreen product photo gallery",
        closeLightboxAriaLabel: "Close fullscreen gallery",
      },
      roasteryProfile: {
        eyebrow: "ROASTERY PROFILE",
        heading: "Coffee Character in Every Cup",
        roastSpectrumLabel: "Roast Spectrum",
        availableGrindsLabel: "Available Grind Options",
        lightRoastTone: "Light · Aromatic · Crisp",
        steps: {
          light: "Light",
          medium: "Medium",
          mediumDark: "Medium-Dark",
          dark: "Dark",
        },
      },
      story: {
        eyebrow: "STORY & CHARACTER",
        highlights: [
          {
            title: "Malang Since 2013",
            description:
              "Consistently roasted at our Malang roastery since 2013.",
          },
          {
            title: "Fresh Small-Batch Roast",
            description:
              "Roasted in controlled batches and ground fresh right before dispatch.",
          },
          {
            title: "Sealed Food-Grade Pouch",
            description:
              "Packed in tightly sealed food-grade pouches to preserve aroma.",
          },
        ],
      },
      productReviews: {
        eyebrow: "REVIEWS FOR THIS VARIANT",
        heading: "What Buyers Say About This Coffee",
        countSuffix: "reviews",
        viewAllCta: "View All Reviews",
        emptyTitle: "No reviews for this variant yet.",
        emptyDescription:
          "Read curated experiences from Kopi Rakyat buyers across Shopee, WhatsApp, and Google on our reviews page.",
        emptyCta: "Browse All Reviews",
      },
      relatedProducts: {
        eyebrow: "MORE FROM THE ROASTERY",
        heading: "Explore Other Variants",
        subtitle:
          "Discover other freshly roasted Dampit releases from our active catalog.",
        viewCatalogCta: "View Full Catalog",
      },
    },
    about: {
      metaTitle: "About Us",
      metaDescription:
        "The story of Kopi Rakyat — Cafe & Roastery in Malang since 2013 roasting selected Dampit coffee.",
      eyebrow: "ABOUT KOPI RAKYAT",
      heading: "Roasting Dampit Coffee in Malang Since 2013",
      lead:
        "Kopi Rakyat began in Malang as a Cafe & Roastery dedicated to honest, freshly roasted whole-bean and ground coffee.",
      storyParagraphs: [
        "Rooted in our close ties to the coffee-growing slopes of Dampit in Malang Regency, Kopi Rakyat started roasting in 2013 with a straightforward goal: to deliver dependable, freshly roasted coffee that brews cleanly at home and performs consistently behind a cafe bar.",
        "Every release—from bold Dampit Robusta and clean-cup Arabica to dense Peaberry (Lanang) and aromatic Excelsa—is offered in 100gr, 500gr, and 1000gr bags, prepared as whole beans or ground fresh to match your brew method.",
      ],
      imageAlt:
        "Coffee farmer inspecting coffee beans drying on raised drying beds inside a highland drying house",
      imageCaption:
        "Careful bean selection and drying lay the foundation before every roast batch in Malang.",
      roasteryImageAlt:
        "Warm interior of Kopi Rakyat Cafe and Roastery in Malang featuring the coffee roaster and brew bar",
      roasteryImageCaption:
        "Kopi Rakyat's Malang roasting and brew space—where every Dampit batch has been monitored since 2013.",
      heritageProof: [
        {
          value: "Since 2013",
          label: "Consistent Roasting",
        },
        {
          value: "Malang Roastery",
          label: "Local Cafe & Roastery",
        },
        {
          value: "4 Dampit Varieties",
          label: "Robusta · Arabica · Lanang · Excelsa",
        },
        {
          value: "4 Grind Options",
          label: "Whole Bean to Fine",
        },
      ],
      journey: {
        eyebrow: "OUR MILESTONES",
        heading: "The Kopi Rakyat Journey Over Time",
        subtitle:
          "Tracing our roasting milestones from a modest Malang roastery in 2013 to our official digital storefront today.",
        yearNavAriaLabel: "Jump to a Kopi Rakyat milestone year",
        milestones: [
          {
            id: "2013",
            year: "2013",
            phase: "Foundation · Malang",
            title: "First Small-Batch Roasts in Malang",
            description:
              "Started as a neighborhood cafe and small-batch roastery in Malang dedicated to serving freshly roasted Dampit coffee to local drinkers.",
            icon: "flame",
          },
          {
            id: "2015",
            year: "2015",
            phase: "Origin · Dampit",
            title: "Direct Dampit Grower Partnerships",
            description:
              "Built lasting relationships with partner growers on the Dampit slopes to ensure selective ripe cherry harvesting and clean drying.",
            icon: "sprout",
          },
          {
            id: "2017",
            year: "2017",
            phase: "Roast · Lineup",
            title: "Standardized Roast Curves & Varieties",
            description:
              "Refined repeatable Medium, Medium Dark, and Dark roast profiles while expanding our signature lineup with Peaberry Lanang and Excelsa.",
            icon: "sparkles",
          },
          {
            id: "2019",
            year: "2019",
            phase: "Brew · Grind",
            title: "Fresh Grinding Matched to Every Brew",
            description:
              "Introduced four freshly ground options—Whole Bean, Coarse, Medium, and Fine—tailored for tubruk, pour-over, and espresso bars.",
            icon: "sliders",
          },
          {
            id: "2021",
            year: "2021",
            phase: "Reach · Nationwide",
            title: "Official Marketplace Store Expansion",
            description:
              "Launched our official Shopee storefront to deliver freshly roasted 100gr, 500gr, and 1000gr coffee bags across Indonesia.",
            icon: "bag",
          },
          {
            id: "2023",
            year: "2023",
            phase: "Craft · Packaging",
            title: "Sealed Packaging & Cafe Supply",
            description:
              "Upgraded to tightly sealed food-grade coffee pouches to lock in aroma for both daily home brewers and independent coffee shops.",
            icon: "package",
          },
          {
            id: "2025-2026",
            year: "2025–2026",
            phase: "Today · Digital",
            title: "Official Kopi Rakyat Digital Storefront",
            description:
              "Launched our bilingual web catalog offering transparent pack pricing, origin & tasting specs, and curated buyer reviews in one place.",
            icon: "coffee",
          },
        ],
      },
      craftEyebrow: "ROASTING CRAFT & PRINCIPLES",
      craftHeading: "Three Pillars Behind Every Bag",
      craftIntro:
        "From sourcing beans to presenting clear product specifications, we keep every step straightforward and transparent.",
      craftImageAlt:
        "Roastery cupping table displaying four coffee grind textures from Whole Bean and Coarse to Medium and Fine",
      craftImageCaption:
        "Four freshly prepared textures—Whole Bean, Coarse, Medium, and Fine—matched to your brewing method.",
      pillars: [
        {
          number: "01",
          title: "Selected Bean Origins",
          description:
            "Focused on Dampit Robusta, Arabica, Lanang, and Excelsa selected for clean chocolate, nutty, spice, and bright fruit notes.",
        },
        {
          number: "02",
          title: "Grind Matched to Your Brew",
          description:
            "Prepared in four options—Whole Bean (Biji Utuh), Coarse (Kasar), Medium (Sedang), and Fine (Halus)—for home brewers and coffee shops alike.",
        },
        {
          number: "03",
          title: "Transparency & Convenience",
          description:
            "Pack sizes, roast levels, and prices are laid out clearly on this storefront, while checkout stays protected on our official marketplace stores.",
        },
      ],
      closingEyebrow: "MALANG CAFE & ROASTERY — SINCE 2013",
      closingHeading: "Find the Right Coffee for Your Daily Brew",
      closingDescription:
        "Explore our full range of whole-bean and freshly ground coffees in 100gr, 500gr, and 1000gr packs. For direct inquiries, reach us via the Email or WhatsApp icons in the footer.",
      closingCta: "Explore Coffee Catalog",
    },
    policy: {
      eyebrow: "INFORMATION & POLICIES",
      navAriaLabel: "Policy pages navigation",
      sidebarRoutesHeading: "Policy Pages",
      tocHeading: "On This Page",
      mobileTocToggle: "Section Contents",
      pagination: {
        previousLabel: "Previous",
        nextLabel: "Next",
        backToOverviewLabel: "Back to Overview",
      },
      tabs: {
        overview: "Policy Overview",
        refund: "Refund Policy",
        shipping: "Shipping Policy",
      },
      footerContactHint:
        "Have additional questions about a product or order? Reach us through the Email or WhatsApp icons under Contact in the footer.",
      overview: {
        metaTitle: "Policy Overview",
        metaDescription:
          "Overview of Kopi Rakyat's official storefront catalog and marketplace-protected checkout.",
        title: "Kopi Rakyat Policy Overview",
        subtitle:
          "How our official storefront catalog works alongside protected marketplace checkout, returns, and shipping.",
        highlights: [
          {
            title: "Official Catalog & Reference",
            detail:
              "Bean origin, 100gr–1000gr weights, and official Malang pricing.",
          },
          {
            title: "Checkout via Shopee & Tokopedia",
            detail:
              "Direct purchase through our official marketplace stores.",
          },
          {
            title: "Marketplace Escrow Protection",
            detail:
              "Payments, shipping promos, and claims protected in-app.",
          },
        ],
        sections: [
          {
            title: "Role of This Official Storefront",
            paragraphs: [
              "This website serves as Kopi Rakyat's official product catalog so you can browse bean origins, roast levels, tasting notes, pack weights (100gr, 500gr, 1000gr), grind options (Whole Bean, Coarse, Medium, Fine), and official pricing from our Malang roastery.",
              "We do not run on-site cart checkout, payment processing, or live courier calculators here so that every purchase remains simple and buyer-protected.",
            ],
          },
          {
            title: "Checkout Through Official Marketplace Stores",
            paragraphs: [
              "Each purchase button on our product detail pages directs you straight to Kopi Rakyat's official Shopee store (and Tokopedia when listed for that product).",
            ],
            bullets: [
              "Payments, shipping vouchers, and escrow buyer protection are handled directly by the official marketplace.",
              "You can confirm your chosen pack weight and grind note directly on the marketplace checkout page before placing an order.",
              "Parcel tracking and order claims follow the official workflows inside the marketplace app.",
            ],
          },
        ],
        quickLinksHeading: "Explore Detailed Policies",
        refundCard: {
          title: "Refund & Complaint Policy",
          description:
            "Eligible damage or mismatch cases, required unboxing video proof, and Shopee's official resolution process.",
          cta: "Read Refund Policy",
        },
        shippingCard: {
          title: "Shipping & Packaging Policy",
          description:
            "Order processing cut-off times, freshly roasted & ground packaging standards, marketplace couriers, and tracking.",
          cta: "Read Shipping Policy",
        },
      },
      refund: {
        metaTitle: "Refund Policy",
        metaDescription:
          "Return eligibility, unboxing evidence requirements, and official marketplace refund resolution for Kopi Rakyat orders.",
        title: "Refund & Complaint Policy",
        subtitle:
          "Every bag is inspected before dispatch. Here is how we handle packaging damage or order discrepancies if an issue occurs.",
        highlights: [
          {
            title: "Continuous Unboxing Video",
            detail:
              "Unedited clip from sealed parcel until bag label and contents show.",
          },
          {
            title: "Shipping Label & Bag Photos",
            detail:
              "Attach clear photos of the airway bill and damaged/mismatched pack.",
          },
          {
            title: "Submit Before Order Completes",
            detail:
              "File within the marketplace return guarantee window.",
          },
        ],
        checklistHeading: "Unboxing Evidence Checklist",
        checklistItems: [
          "One continuous, unedited unboxing video starting from the sealed parcel",
          "Clear photos of the shipping label and any damaged or mismatched bag",
          "Submitted before auto-completion inside the marketplace app",
        ],
        flowHeading: "3-Step Marketplace Resolution Flow",
        flowSteps: [
          {
            step: "01",
            title: "Record Full Unboxing",
            detail:
              "Start recording before breaking the seal until the bag label is clearly visible.",
          },
          {
            step: "02",
            title: "Attach Label & Photos",
            detail:
              "Capture the shipping label and any damaged or mismatched items.",
          },
          {
            step: "03",
            title: "File in Resolution Center",
            detail:
              "Submit your claim in Shopee or Tokopedia before order completion.",
          },
        ],
        sections: [
          {
            title: "Eligible Return & Complaint Cases",
            paragraphs: [
              "A return or refund claim is eligible when the parcel you receive falls under any of the following issues:",
            ],
            bullets: [
              "The coffee pouch arrives torn, leaking, or heavily damaged during transit.",
              "The pack weight delivered (100gr, 500gr, or 1000gr) does not match your paid order.",
              "The grind option (Whole Bean, Coarse, Medium, or Fine) or coffee variant shipped differs from your marketplace order details.",
            ],
          },
          {
            title: "Required Unboxing Evidence",
            paragraphs: [
              "To speed up verification with our packing team and the marketplace, please provide the following evidence with your claim:",
            ],
            bullets: [
              "One continuous, unedited unboxing video starting from the sealed parcel before opening until the product label and contents are clearly visible.",
              "Clear photos of the shipping label and any damaged or mismatched items.",
              "Submission made within the marketplace return guarantee window before the order is marked complete.",
            ],
          },
          {
            title: "Resolution via Shopee & Official Marketplaces",
            paragraphs: [
              "All return and refund requests are processed through Shopee's official Resolution Center (or Tokopedia if purchased on Tokopedia).",
              "This website does not host an automated refund ticket form. Submitting your request inside the marketplace app ensures full escrow protection.",
            ],
          },
          {
            title: "Non-Returnable Cases",
            paragraphs: [
              "Because coffee is a freshly roasted food product often ground to order, returns do not apply to:",
            ],
            bullets: [
              "Personal taste preference when the variant, weight, and grind level match the confirmed order.",
              "Incorrect weight or grind selection entered by the buyer during checkout.",
              "Opened bags submitted without continuous unboxing video proof showing the issue upon arrival.",
            ],
          },
        ],
      },
      shipping: {
        metaTitle: "Shipping Policy",
        metaDescription:
          "Order processing schedule, freshly roasted coffee packaging, marketplace couriers, and shipment tracking for Kopi Rakyat.",
        title: "Shipping & Packaging Policy",
        subtitle:
          "Orders are packed at our Malang roastery in sealed pouches to protect aroma and freshness throughout delivery.",
        highlights: [
          {
            title: "14:00 WIB Working-Day Cut-Off",
            detail:
              "Paid orders before 14:00 WIB are queued for same-day handover.",
          },
          {
            title: "Ground Fresh Before Dispatch",
            detail:
              "Ground packs are milled fresh and sealed in food-grade pouches.",
          },
          {
            title: "Auto Tracking in Marketplace App",
            detail:
              "Follow live courier updates under My Orders.",
          },
        ],
        flowHeading: "4-Stage Processing & Dispatch Flow",
        flowSteps: [
          {
            step: "01",
            title: "Confirmed < 14:00 WIB",
            detail:
              "Working-day paid orders queue for same-day packing.",
          },
          {
            step: "02",
            title: "Roast / Fresh Grind",
            detail:
              "Ground orders are freshly milled to Coarse, Medium, or Fine.",
          },
          {
            step: "03",
            title: "Sealed Food-Grade Pack",
            detail:
              "Tightly sealed with protective outer wrapping for transit.",
          },
          {
            step: "04",
            title: "Courier Handover & Track",
            detail:
              "Tracking numbers appear automatically in Shopee or Tokopedia.",
          },
        ],
        sections: [
          {
            title: "Order Processing Cut-Off",
            paragraphs: [
              "Paid orders confirmed on our official marketplace store before 14:00 WIB on working days are queued for same-day packing and courier handover.",
              "Orders placed after the cut-off time, on Sundays, or on public holidays are processed on the next operating day.",
            ],
          },
          {
            title: "Freshly Roasted & Ground Packaging",
            paragraphs: [
              "Every 100gr, 500gr, and 1000gr pack is sealed in a food-grade coffee bag designed to preserve aroma.",
            ],
            bullets: [
              "Ground coffee orders (Coarse, Medium, or Fine) are ground fresh right before sealing according to your order note.",
              "Parcels receive protective outer wrapping to minimize crushing or tearing during intercity transit.",
            ],
          },
          {
            title: "Courier Selection & Shipping Rates",
            paragraphs: [
              "Available courier services (regular, economy, or cargo for bulk orders) and shipping rates are selected and calculated directly at Shopee or Tokopedia checkout.",
              "This storefront does not include an on-site shipping calculator so that rates always reflect live courier pricing and your marketplace shipping vouchers.",
            ],
          },
          {
            title: "Shipment Tracking",
            paragraphs: [
              "Tracking numbers appear automatically in your marketplace app once the courier scans the parcel. Follow live delivery milestones directly under My Orders on Shopee or Tokopedia.",
            ],
          },
        ],
      },
    },
    reviews: {
      metaTitle: "Customer Reviews",
      metaDescription:
        "Curated customer testimonials from Kopi Rakyat Malang buyers on Shopee, WhatsApp, and Google.",
      eyebrow: "CURATED REVIEWS",
      title: "Customer Reviews",
      subtitle:
        "Curated testimonials from verified Kopi Rakyat buyers on Shopee, WhatsApp, and Google.",
      totalReviewsLabel: "curated reviews",
      averageRatingLabel: "average rating",
      ratingAriaPrefix: "Rated",
      ratingAriaOutOf: "out of 5",
      filterAll: "All",
      filterAriaLabel: "Filter customer reviews by source",
      sourceViaPrefix: "Via",
      sourceLabels: {
        Shopee: "Shopee",
        WhatsApp: "WhatsApp",
        Google: "Google",
        Lainnya: "Other",
      },
      emptyFilterTitle: "No reviews from this source yet.",
      emptyFilterDescription:
        "Try another review source or reset the filter to read all Kopi Rakyat testimonials.",
      resetFilterCta: "Show All Reviews",
      ctaHeading: "Ready to brew Kopi Rakyat at home?",
      ctaDescription:
        "Explore our freshly roasted whole-bean and ground coffees from Malang.",
      ctaButton: "Explore Catalog",
      emptyTitle: "No reviews are published yet.",
      emptyDescription:
        "While we curate new customer reviews, feel free to explore our roasted coffee catalog.",
      emptyCta: "Explore Coffee Catalog",
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
