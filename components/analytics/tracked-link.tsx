"use client";

import Link, { type LinkProps } from "next/link";
import type { MouseEvent, ReactNode } from "react";

import { type FunnelEventName } from "@/lib/analytics/events";
import { trackFunnelEvent } from "@/lib/analytics/client";

type TrackedLinkProps = LinkProps & {
  className?: string;
  children: ReactNode;
  eventName: FunnelEventName;
  eventProperties?: Record<string, unknown>;
  source?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export function TrackedLink({
  className,
  children,
  eventName,
  eventProperties,
  source,
  onClick,
  ...linkProps
}: TrackedLinkProps) {
  return (
    <Link
      {...linkProps}
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;

        trackFunnelEvent({
          eventName,
          source,
          properties: eventProperties,
        });
      }}
    >
      {children}
    </Link>
  );
}
