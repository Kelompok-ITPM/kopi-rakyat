"use client";

import { Mail, MessageCircle } from "lucide-react";
import { trackOutboundClick } from "@/lib/track-outbound-click";

interface FooterContactLinksProps {
  emailHref: string;
  whatsappHref: string;
  emailAriaLabel: string;
  whatsappAriaLabel: string;
}

const ICON_BTN_CLASS =
  "inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 ease-out hover:border-accent-dim hover:bg-accent-dim hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio";

export function FooterContactLinks({
  emailHref,
  whatsappHref,
  emailAriaLabel,
  whatsappAriaLabel,
}: FooterContactLinksProps) {
  return (
    <div className="flex items-center gap-2.5">
      <a
        href={emailHref}
        onClick={() => trackOutboundClick({ target: "EMAIL_FOOTER" })}
        aria-label={emailAriaLabel}
        title={emailAriaLabel}
        className={ICON_BTN_CLASS}
      >
        <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </a>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackOutboundClick({ target: "WHATSAPP_FOOTER" })}
        aria-label={whatsappAriaLabel}
        title={whatsappAriaLabel}
        className={ICON_BTN_CLASS}
      >
        <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </a>
    </div>
  );
}
