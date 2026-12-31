"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { application, applicationChoices, applicationSections } from "@/config/application";
import { applicationSchema, type ApplicationFields } from "@/lib/application/schema";
import { registrationAttribution } from "@/lib/registration-attribution";

export function ApplicationForm() {
  const [serverError, setServerError] = useState("");
  const [next, setNext] = useState("");
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const form = useForm<ApplicationFields>({ resolver: zodResolver(applicationSchema) as never });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (!next) return;
    doneHeading.current?.focus({ preventScroll: true });
    doneHeading.current?.scrollIntoView({ block: "center" });
    window.location.assign(next);
  }, [next]);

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
      if (response.ok) setNext(data.next);
      else setServerError(data.error || "Your application could not be saved. Please try again.");
    } catch {
      setServerError("We could not reach the site. Check your connection and try again.");
    }
  }

  if (next) {
    return (
      <div role="status">
        <h2 ref={doneHeading} tabIndex={-1}>
          {application.doneTitle}
        </h2>
        <p>{application.doneBody}</p>
        <a className="cta" href={next}>
          {application.doneLink}
        </a>
      </div>
    );
  }

  function field(name: keyof ApplicationFields, label: string, control: ReactNode, help?: string) {
    const message = errors[name]?.message;
    return (
      <label className="field">
        {label}
        {help ? <span className="apply-help">{help}</span> : null}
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
          Select an option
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
      {applicationSections.map((section) => (
        <fieldset className="apply-section" key={section.title}>
          <legend>{section.title}</legend>
          {section.questions.map(({ name, label, help }) => (
            <Fragment key={name}>{field(name, label, choices(name, applicationChoices[name]), help)}</Fragment>
          ))}
        </fieldset>
      ))}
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
