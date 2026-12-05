import { forwardRef, type AnchorHTMLAttributes } from "react";
import { pathToHash } from "./hash-path";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; scroll?: boolean; replace?: boolean };

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _p, scroll: _s, replace: _r, ...rest }, ref) {
  const target = href.startsWith("/") ? pathToHash(href) : href;
  return <a ref={ref} href={target} {...rest} />;
});

export default Link;
