import { Fragment, type ReactNode } from "react";

/** Plus Jakarta's heavy full-stop has wide side-bearings; pull it in for display type. */
export function tight(text: string): ReactNode {
  const parts = text.split(/([.,])(?=\s|$)/);
  return parts.map((p, i) =>
    p === "." || p === "," ? (
      <span key={i} className="-ml-[0.12em]">{p}</span>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    )
  );
}
