type TrackingWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  gtag?: (...args: unknown[]) => void;
};

/** Reports a completed registration to whichever ad platforms are loaded. */
export function trackLead() {
  const target = window as TrackingWindow;
  target.fbq?.("track", "Lead");
  target.gtag?.("event", "generate_lead");
}
