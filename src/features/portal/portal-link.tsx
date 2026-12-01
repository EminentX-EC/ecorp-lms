"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";

function NavigationProgress() {
  const { pending } = useLinkStatus();
  return pending ? <i className="portal-navigation-progress" aria-hidden="true" /> : null;
}

/** Keep the shell mounted; avoid eagerly fetching every class/card in view. */
export function PortalLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link prefetch={false} {...props}>
      {children}
      <NavigationProgress />
    </Link>
  );
}
