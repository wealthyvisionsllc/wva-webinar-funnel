"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { consent } from "@/config/app";
import { trackLead } from "@/lib/analytics/pixels";
import { registrationSchema, type RegistrationInput } from "@/lib/validation";

export function RegistrationForm() {
  const router = useRouter();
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
    trackLead();
    router.push(data.redirect || "/special-offer");
  }

  return (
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
        {form.formState.errors.firstName ? <span className="error">{form.formState.errors.firstName.message}</span> : null}
      </label>
      <label className="field">
        Email address
        <input type="email" autoComplete="email" {...form.register("email")} />
        {form.formState.errors.email ? <span className="error">{form.formState.errors.email.message}</span> : null}
      </label>
      <label className="field">
        Phone number
        <input type="tel" autoComplete="tel" required {...form.register("phone")} />
        {form.formState.errors.phone ? <span className="error">{form.formState.errors.phone.message}</span> : null}
      </label>
      <button className="cta big" type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving your seat..." : "Confirm My Free Seat"}
      </button>
      <label className="check">
        <input type="checkbox" {...form.register("emailMarketingConsent")} />
        <span>{consent.emailText}</span>
      </label>
      <label className="check">
        <input type="checkbox" {...form.register("smsMarketingConsent")} />
        <span>{consent.smsText}</span>
      </label>
      <p className="muted">
        Read our <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms and Conditions</a>.
      </p>
      {serverError ? (
        <p className="error" role="alert">
          {serverError}
        </p>
      ) : null}
    </form>
  );
}
