"use client";

import Link, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";

type Props = ComponentProps<typeof Link>;
function NavigationProgress() {
  const { pending } = useLinkStatus();
  return pending ? (
    <i className="portal-navigation-progress" aria-hidden="true" />
  ) : null;
}

/** Only warm a full destination after intent, never every card in the viewport. */
export function PortalLink({
  children,
  href,
  prefetch,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Props) {
  const [intentHref, setIntentHref] = useState<Props["href"] | null>(null);
  return (
    <Link
      {...props}
      href={href}
      prefetch={prefetch === undefined ? intentHref === href : prefetch}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        if (!event.defaultPrevented && prefetch === undefined)
          setIntentHref(href);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (!event.defaultPrevented && prefetch === undefined)
          setIntentHref(href);
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        if (!event.defaultPrevented && prefetch === undefined)
          setIntentHref(href);
      }}
    >
      {children}
      <NavigationProgress />
    </Link>
  );
}
