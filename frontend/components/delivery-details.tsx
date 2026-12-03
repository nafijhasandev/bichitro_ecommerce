"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError, fetchJson, type DeliveryProfile } from "@/lib/api";

const fields = {
  contact: [
    { name: "customer_name", label: "Full name", autoComplete: "name", minLength: 2, maxLength: 100, placeholder: "Your full name", full: true },
    { name: "email", label: "Email address", type: "email", autoComplete: "email", maxLength: 150, placeholder: "you@example.com" },
    { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel", minLength: 11, maxLength: 14, pattern: "(?:\\+?88)?01[3-9][0-9]{8}", placeholder: "01XXXXXXXXX" },
  ],
  address: [
    { name: "address", label: "Street address", autoComplete: "street-address", minLength: 5, maxLength: 255, placeholder: "House, road, area", full: true },
    { name: "city", label: "City", autoComplete: "address-level2", minLength: 2, maxLength: 100, placeholder: "Dhaka" },
    { name: "postcode", label: "Postcode", autoComplete: "postal-code", pattern: "[0-9]{4}", minLength: 4, maxLength: 4, placeholder: "1205" },
  ],
} as const;

type DeliveryGroup = keyof typeof fields;
const profileGroups = [
  { id: "contact", title: "Contact details" },
  { id: "address", title: "Delivery address" },
] as const;

export function DeliveryFields({ group, details, showSaved = false, required = false, focusField }: {
  group: DeliveryGroup; details: Partial<DeliveryProfile> | null; showSaved?: boolean; required?: boolean;
  focusField?: keyof DeliveryProfile;
}) {
  return <div className="form-grid">
    {fields[group].filter(({ name }) => showSaved || !details?.[name]).map(({ name, label, ...field }) =>
      <label key={name} className={"full" in field ? "full" : undefined}>{label}
        <input name={name} defaultValue={details?.[name] ?? undefined} required={required} autoFocus={name === focusField}
          type={"type" in field ? field.type : undefined} pattern={"pattern" in field ? field.pattern : undefined}
          autoComplete={field.autoComplete} placeholder={field.placeholder}
          minLength={"minLength" in field ? field.minLength : undefined} maxLength={field.maxLength} />
      </label>
    )}
  </div>;
}

export function DeliveryProfileEditor() {
  const [details, setDetails] = useState<DeliveryProfile | null>();
  const [editing, setEditing] = useState<DeliveryGroup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    fetchJson<DeliveryProfile>("/auth/profile/delivery", { signal: request.signal })
      .then((details) => { if (!request.signal.aborted) setDetails(details); })
      .catch((error) => {
        if (request.signal.aborted) return;
        setDetails(null);
        if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true" || !(error instanceof ApiError) || error.status !== 404) {
          setError("Could not load your delivery details.");
        }
      });
    return () => request.abort();
  }, [attempt]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !editing) return;
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const updated = await fetchJson<DeliveryProfile>("/auth/profile/delivery", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
      });
      setDetails(updated);
      setEditing(null);
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save your delivery details.");
    } finally {
      setBusy(false);
    }
  }

  function edit(group: DeliveryGroup | null) {
    setEditing(group);
    setError("");
    setSaved(false);
  }

  if (details === null && !error) return null;
  return <section className="admin-section delivery-profile" aria-labelledby="delivery-profile-title">
    <h2 id="delivery-profile-title">Contact &amp; delivery details</h2>
    <p>Checkout automatically uses your saved details.</p>
    {details === undefined ? <p role="status">Loading your details…</p> : details ? <div className="delivery-profile-grid">
      {profileGroups.map(({ id, title }) => {
        const isEditing = editing === id;
        const firstMissingField = fields[id].find(({ name }) => !details[name])?.name;
        const hasAddress = Boolean(details.address || details.city || details.postcode);
        const action = id === "contact" ? details.phone ? "Edit contact details" : "Add phone number" : hasAddress ? "Edit address" : "Add address";
        return <section className="delivery-profile-card" key={id} aria-labelledby={`profile-${id}-title`}>
          <div className="delivery-profile-card-heading">
            <h3 id={`profile-${id}-title`}>{title}</h3>
            {!isEditing && <button type="button" className="button button-outline" disabled={editing !== null} onClick={() => edit(id)}>{action}</button>}
          </div>
          {isEditing ? <form onSubmit={save} aria-label={title}>
            <fieldset disabled={busy}><DeliveryFields group={id} details={details} showSaved focusField={firstMissingField ?? fields[id][0].name} /></fieldset>
            <div className="delivery-profile-actions">
              <button type="submit" className="button button-dark" disabled={busy}>{busy ? "Saving…" : "Save details"}</button>
              <button type="button" className="button button-outline" disabled={busy} onClick={() => edit(null)}>Cancel</button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
          </form> : id === "address" && !hasAddress ? <p className="delivery-profile-empty">Add a street address, city, and postcode to use at checkout.</p> :
            <dl className="delivery-profile-summary">
              {fields[id].map(({ name, label }) => <div key={name}>
                <dt>{label}</dt><dd>{details[name] ?? "Not added"}</dd>
              </div>)}
            </dl>}
        </section>;
      })}
    </div> : <>
      <p className="form-error" role="alert">{error}</p>
      <button className="button button-outline" type="button" onClick={() => { setDetails(undefined); setError(""); setAttempt((value) => value + 1); }}>Try again</button>
    </>}
    {saved && <p className="delivery-saved" role="status">Saved for checkout</p>}
  </section>;
}
