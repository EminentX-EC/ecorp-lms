"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

type Props = ComponentProps<typeof Link>;
const HOVER_INTENT_MS = 120;

function NavigationProgress() {
  const { pending } = useLinkStatus();
  return pending ? (
    <i className="portal-navigation-progress" aria-hidden="true" />
  ) : null;
}

/** Warm a destination on sustained hover or keyboard focus. */
export function PortalLink({
  children,
  href,
  prefetch,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const [intentHref, setIntentHref] = useState<Props["href"] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canWarm = prefetch === undefined && props["aria-current"] !== "page";
  function cancelWarm() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  useEffect(() => cancelWarm, [href]);

  return (
    <Link
      {...props}
      href={href}
      prefetch={prefetch ?? (canWarm && intentHref === href)}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.defaultPrevented || event.pointerType !== "mouse" || !canWarm)
          return;
        cancelWarm();
        timer.current = setTimeout(() => setIntentHref(href), HOVER_INTENT_MS);
      }}
      onPointerLeave={(event) => {
        cancelWarm();
        onPointerLeave?.(event);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (
          !event.defaultPrevented &&
          canWarm &&
          event.currentTarget.matches(":focus-visible")
        )
          setIntentHref(href);
      }}
      onBlur={(event) => {
        cancelWarm();
        onBlur?.(event);
      }}
    >
      {children}
      <NavigationProgress />
    </Link>
  );
}
