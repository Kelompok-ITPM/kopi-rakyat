import type { ReactNode } from "react";

export default function AdminRootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="admin-console-dark min-h-screen bg-admin-canvas text-admin-fg antialiased selection:bg-admin-copper/30 selection:text-admin-fg">
      {/* Independent SVG luminance-to-alpha white knockout filter for the /admin subtree */}
      <svg
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id="kr-admin-logo-white"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.15 0 0 1.10 0"
            />
          </filter>
        </defs>
      </svg>
      {children}
    </div>
  );
}
