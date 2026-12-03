"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { UserRound } from "lucide-react";
import { fetchJson } from "@/lib/api";
import { useSession } from "./session";

export function ProfileAvatar({ src }: { src?: string | null }) {
  return <span className="profile-avatar" aria-hidden="true">
    {src ? <img src={src} alt="" /> : <UserRound size="58%" />}
  </span>;
}

async function toAvatar(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG, or WebP photo up to 5 MB.");
  }
  const image = await createImageBitmap(file).catch(() => { throw new Error("Could not read this photo."); });
  try {
    const size = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const drawing = canvas.getContext("2d", { alpha: false });
    if (!drawing) throw new Error("Could not prepare this photo.");
    drawing.fillStyle = "#ffffff";
    drawing.fillRect(0, 0, 192, 192);
    drawing.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 192, 192);
    const avatar = canvas.toDataURL("image/jpeg", 0.84);
    if (!avatar.startsWith("data:image/jpeg;base64,") || avatar.length > 60000) {
      throw new Error("Could not prepare this photo. Try a smaller image.");
    }
    return avatar;
  } finally {
    image.close();
  }
}

export function ProfilePhotoEditor() {
  const { session, updateAvatar } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(file: File | null) {
    if (!session || busy) return;
    setBusy(true);
    setError("");
    try {
      const avatar = file ? await toAvatar(file) : null;
      const result = await fetchJson<{ avatar: string | null }>("/auth/profile/photo", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ avatar }),
      });
      updateAvatar(session, result.avatar);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save your photo.");
    } finally {
      setBusy(false);
    }
  }

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void save(file);
  }

  if (session?.avatar === undefined) return <div className="profile-photo-editor"><ProfileAvatar /></div>;

  return <div className="profile-photo-editor">
    <ProfileAvatar src={session?.avatar} />
    <div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} hidden />
      <div className="profile-photo-actions">
        <button type="button" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Saving photo…" : session?.avatar ? "Change photo" : "Add profile photo"}
        </button>
        {session?.avatar && <button type="button" disabled={busy} onClick={() => void save(null)}>Remove</button>}
      </div>
      {error && <p className="profile-photo-error" role="alert">{error}</p>}
    </div>
  </div>;
}
