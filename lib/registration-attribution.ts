// Limit carried values to the fields accepted by the registration API.
const CAMPAIGN = {
  utm_source: 120,
  utm_medium: 120,
  utm_campaign: 160,
  utm_content: 160,
  utm_term: 160,
} as const;
const CLICK_IDS = ["gclid", "fbclid", "msclkid", "ttclid", "gbraid", "wbraid"] as const;

function bounded(params: URLSearchParams, key: string, max: number) {
  return params.get(key)?.trim().slice(0, max) || undefined;
}

function safePath(path: string | null | undefined) {
  return path && /^\/(?!\/)/.test(path) ? path.slice(0, 300) : undefined;
}

export function registrationHref(search: string, landingPath: string) {
  const incoming = new URLSearchParams(search);
  const outgoing = new URLSearchParams();
  for (const [key, max] of Object.entries(CAMPAIGN)) {
    const value = bounded(incoming, key, max);
    if (value) outgoing.set(key, value);
  }
  for (const key of CLICK_IDS) {
    const value = bounded(incoming, key, 200);
    if (value) outgoing.set(key, value);
  }
  const path = safePath(landingPath);
  if (path) outgoing.set("landing_page", path);
  return outgoing.size ? `/register?${outgoing.toString()}` : "/register";
}

export function registrationAttribution(search: string, path: string, referrer: string) {
  const params = new URLSearchParams(search);
  const identifiers: Record<string, string> = {};
  for (const key of CLICK_IDS) {
    const value = bounded(params, key, 200);
    if (value) identifiers[key] = value;
  }
  let cleanReferrer: string | undefined;
  try {
    const url = new URL(referrer);
    if (url.protocol === "https:" || url.protocol === "http:") cleanReferrer = (url.origin + url.pathname).slice(0, 300);
  } catch { /* no usable referrer */ }
  return {
    utmSource: bounded(params, "utm_source", 120),
    utmMedium: bounded(params, "utm_medium", 120),
    utmCampaign: bounded(params, "utm_campaign", 160),
    utmContent: bounded(params, "utm_content", 160),
    utmTerm: bounded(params, "utm_term", 160),
    landingPage: safePath(params.get("landing_page")) || safePath(path),
    referrer: cleanReferrer,
    clickIdentifiers: Object.keys(identifiers).length ? identifiers : undefined,
  };
}
