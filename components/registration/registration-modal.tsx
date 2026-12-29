"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { consent } from "@/config/app";
import { registrationSchema, type RegistrationInput } from "@/lib/validation";
import { useRegistration } from "@/components/registration/registration-context";
import { useUpcomingSession } from "@/components/webinar/countdown";

export function RegistrationModal() {
  const { open, closeRegistration } = useRegistration();
  const router = useRouter();
  const session = useUpcomingSession();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [serverError, setServerError] = useState("");
  const [started, setStarted] = useState(false);
  const form = useForm<RegistrationInput>({
    resolver: zodResolver(registrationSchema) as never,
    defaultValues: {
      firstName: "",
      email: "",
      phone: "",
      emailMarketingConsent: false,
      smsMarketingConsent: false,
      website: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = dialogRef.current;
    node?.querySelector<HTMLElement>('input[name="firstName"]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRegistration();
      if (event.key !== "Tab" || !node) return;
      const focusable = [...node.querySelectorAll<HTMLElement>("button, input, a")].filter(
        (el) => !el.hasAttribute("disabled"),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open, closeRegistration]);

  if (!open) return null;

  async function onSubmit(values: RegistrationInput) {
    setServerError("");
    const params = new URLSearchParams(window.location.search);
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        attribution: {
          utmSource: params.get("utm_source") || undefined,
          utmMedium: params.get("utm_medium") || undefined,
          utmCampaign: params.get("utm_campaign") || undefined,
          utmContent: params.get("utm_content") || undefined,
          utmTerm: params.get("utm_term") || undefined,
          landingPage: window.location.pathname,
          referrer: document.referrer || undefined,
        },
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setServerError(data.error || "Registration could not be saved.");
      return;
    }
    router.push(data.redirect || "/special-offer");
  }

  return (
    <div className="modal-backdrop" onClick={closeRegistration}>
      <div
        className="panel modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h2 id={titleId} style={{ marginTop: 0 }}>
              Reserve Your Free Seat
            </h2>
          </div>
          <button type="button" className="ghost" onClick={closeRegistration} aria-label="Close registration">
            <X size={18} />
          </button>
        </div>
        <p>
          {session ? `${session.displayDate} · 8 PM Eastern · Free` : "Every Sunday at 8 PM Eastern · Free"}
        </p>
        <p className="muted">
          Market, Mind, and Money. Free Sunday masterclass.
        </p>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          onFocus={() => {
            if (!started) {
              setStarted(true);
              void fetch("/api/analytics", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ eventName: "registration_form_started" }),
              });
            }
          }}
        >
          <div className="hp" aria-hidden>
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" {...form.register("website")} />
            </label>
          </div>
          <label className="field">
            First name
            <input type="text" autoComplete="given-name" {...form.register("firstName")} />
            {form.formState.errors.firstName && <span className="error">{form.formState.errors.firstName.message}</span>}
          </label>
          <label className="field">
            Email address
            <input type="email" autoComplete="email" {...form.register("email")} />
            {form.formState.errors.email && <span className="error">{form.formState.errors.email.message}</span>}
          </label>
          <label className="field">
            Phone number <span className="muted">(optional)</span>
            <input type="tel" autoComplete="tel" {...form.register("phone")} />
            {form.formState.errors.phone && <span className="error">{form.formState.errors.phone.message}</span>}
          </label>
          <label className="check">
            <input type="checkbox" {...form.register("emailMarketingConsent")} />
            <span>{consent.emailText}</span>
          </label>
          <label className="check">
            <input type="checkbox" {...form.register("smsMarketingConsent")} />
            <span>{consent.smsText}</span>
          </label>
          <p className="muted">
            Read our <a href="/privacy">Privacy Policy</a>.
          </p>
          {serverError && (
            <p className="error" role="alert">
              {serverError}
            </p>
          )}
          <button className="cta" type="submit" disabled={form.formState.isSubmitting} style={{ width: "100%" }}>
            {form.formState.isSubmitting ? "Saving your seat..." : "Confirm My Free Seat"}
          </button>
        </form>
      </div>
    </div>
  );
}
