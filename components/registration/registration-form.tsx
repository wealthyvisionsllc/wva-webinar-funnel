"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { consent } from "@/config/app";
import { trackLead } from "@/lib/analytics/pixels";
import { registrationAttribution } from "@/lib/registration-attribution";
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
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        attribution: registrationAttribution(window.location.search, window.location.pathname, document.referrer),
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
      <label className="check">
        <input
          type="checkbox"
          aria-required="true"
          aria-invalid={form.formState.errors.emailMarketingConsent ? true : undefined}
          aria-describedby={form.formState.errors.emailMarketingConsent ? "email-consent-error" : undefined}
          {...form.register("emailMarketingConsent")}
        />
        <span>{consent.emailText} (Required)</span>
      </label>
      {form.formState.errors.emailMarketingConsent ? (
        <p className="error" id="email-consent-error" role="alert">
          {form.formState.errors.emailMarketingConsent.message}
        </p>
      ) : null}
      <label className="check">
        <input type="checkbox" {...form.register("smsMarketingConsent")} />
        <span>{consent.smsText} (Optional)</span>
      </label>
      <button className="cta big" type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving your seat..." : "Confirm My Free Seat"}
      </button>
      <p className="muted">You&apos;ll receive your confirmation and reminder emails for this session.</p>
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
