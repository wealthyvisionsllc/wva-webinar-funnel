"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { application } from "@/config/application";
import { applicationSchema, type ApplicationFields } from "@/lib/application/schema";
import { registrationAttribution } from "@/lib/registration-attribution";

export function ApplicationForm() {
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState(false);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const form = useForm<ApplicationFields>({ resolver: zodResolver(applicationSchema) as never });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (!done) return;
    doneHeading.current?.focus({ preventScroll: true });
    doneHeading.current?.scrollIntoView({ block: "center" });
  }, [done]);

  async function onSubmit(values: ApplicationFields) {
    setServerError("");
    try {
      const response = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          attribution: registrationAttribution(window.location.search, window.location.pathname, document.referrer),
        }),
      });
      const data = await response.json();
      if (response.ok) setDone(true);
      else setServerError(data.error || "Your application could not be saved. Please try again.");
    } catch {
      setServerError("We could not reach the site. Check your connection and try again.");
    }
  }

  if (done) {
    return (
      <div role="status">
        <h2 ref={doneHeading} tabIndex={-1}>
          {application.doneTitle}
        </h2>
        <p>{application.doneBody}</p>
      </div>
    );
  }

  function field(name: keyof ApplicationFields, label: string, control: ReactNode) {
    const message = errors[name]?.message;
    return (
      <label className="field">
        {label}
        {control}
        {message ? (
          <span className="error" id={`${name}-error`}>
            {String(message)}
          </span>
        ) : null}
      </label>
    );
  }

  function props(name: keyof ApplicationFields) {
    return {
      ...form.register(name),
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  function choices(name: keyof ApplicationFields, options: readonly string[]) {
    return (
      <select defaultValue="" {...props(name)}>
        <option value="" disabled>
          Choose one
        </option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div className="hp" aria-hidden>
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </label>
      </div>
      <div className="apply-pair">
        {field("firstName", "First name", <input type="text" autoComplete="given-name" {...props("firstName")} />)}
        {field("lastName", "Last name", <input type="text" autoComplete="family-name" {...props("lastName")} />)}
      </div>
      {field("email", "Email address", <input type="email" autoComplete="email" {...props("email")} />)}
      {field("phone", "Phone number", <input type="tel" autoComplete="tel" {...props("phone")} />)}
      {field("experience", "How long have you been trading?", choices("experience", application.experience))}
      {field("challenge", "Where are you stuck right now?", <textarea rows={4} {...props("challenge")} />)}
      {field("goal", "What do you want to work toward over the next six months?", <textarea rows={4} {...props("goal")} />)}
      {field("weeklyTime", "How much time can you give this each week?", choices("weeklyTime", application.weeklyTime))}
      {field("timing", "When would you like to start?", choices("timing", application.timing))}
      {field(
        "callTimes",
        "Best days and times for a call, with your time zone (optional)",
        <input type="text" {...props("callTimes")} />,
      )}
      <button className="cta big" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending..." : application.submit}
      </button>
      {serverError ? (
        <p className="error" role="alert">
          {serverError}
        </p>
      ) : null}
      <p className="muted">
        {application.contactNote} Read our <a href="/privacy">Privacy Policy</a>.
      </p>
    </form>
  );
}
