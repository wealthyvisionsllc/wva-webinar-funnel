import type { Metadata } from "next";

export function pageCanonical(path: string): Pick<Metadata, "alternates"> {
  return { alternates: { canonical: path === "/" ? "/" : path } };
}
