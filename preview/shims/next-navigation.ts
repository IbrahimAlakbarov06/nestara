import { useSyncExternalStore } from "react";
import { hashToPath, pathToHash } from "./hash-path";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getPath = () => hashToPath(window.location.hash);

export function usePathname() {
  return useSyncExternalStore(subscribe, getPath, () => "/");
}

export function useRouter() {
  return {
    push: (href: string) => {
      window.location.hash = pathToHash(href);
    },
    replace: (href: string) => {
      window.location.replace(pathToHash(href));
    },
    back: () => {
      if (window.history.length > 1) window.history.back();
      else window.location.hash = "#home";
    },
    forward: () => window.history.forward(),
    refresh: () => {},
    prefetch: () => {},
  };
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function notFound(): never {
  throw new Error("not found");
}
