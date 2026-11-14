"use client";

import Link, { LinkProps } from "next/link";
import { useRouter } from "next/navigation";
import { MouseEvent, ReactNode } from "react";

interface ViewTransitionLinkProps extends LinkProps {
  children: ReactNode;
  className?: string;
}

export function ViewTransitionLink({
  href,
  children,
  className,
  ...rest
}: ViewTransitionLinkProps) {
  const router = useRouter();

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (!doc.startViewTransition || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    const targetUrl = typeof href === "string" ? href : href.pathname || "/";
    doc.startViewTransition(() => {
      router.push(targetUrl);
    });
  }

  return (
    <Link href={href} onClick={handleClick} className={className} {...rest}>
      {children}
    </Link>
  );
}
