"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import {
  Camera,
  Check,
  Code2,
  LogOut,
  Mail,
  Pencil,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";

const DEV_PROFILE = {
  name: "Samad",
  role: "Full-Stack Developer · KrikBuzz Live",
  avatar: "/dev-avatar.jpg",
  description:
    "Built KrikBuzz Live to deliver sub-second cricket score updates, gap-free WebSocket ball replay, live over predictions, moderated fan chat, and strictly grounded AI match Q&A.",
  stack: [
    "Next.js 16",
    "React 19",
    "Express 5",
    "WebSockets",
    "MongoDB",
    "Gemini AI",
  ],
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function resizeImageToDataUrl(file, maxSize = 192) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function ProfileAvatar({ src, name }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={`${name || "User"} profile photo`}
        onError={() => setFailedSrc(src)}
        className="h-14 w-14 rounded-full object-cover ring-2 ring-rose-100 shadow-2xs"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-base font-semibold text-white shadow-2xs"
    >
      {getInitials(name)}
    </span>
  );
}

export default function MeetDev({ user, onRequireAuth, onLogout, onUpdateProfile }) {
  const fileInputRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [photoInput, setPhotoInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  if (user) {
    const startEdit = () => {
      setNameInput(user.name || "");
      setPhotoInput(
        user.profilePhoto && !user.profilePhoto.startsWith("data:")
          ? user.profilePhoto
          : ""
      );
      setErrorMsg("");
      setStatusMsg("");
      setEditing((prev) => !prev);
    };

    const handleFileChange = async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || !onUpdateProfile) return;

      if (!file.type.startsWith("image/")) {
        setErrorMsg("Please select an image file (JPG, PNG, or WebP).");
        return;
      }

      setSaving(true);
      setErrorMsg("");
      setStatusMsg("");
      try {
        const dataUrl = await resizeImageToDataUrl(file);
        await onUpdateProfile({ profilePhoto: dataUrl });
        setStatusMsg("Profile photo updated.");
      } catch (err) {
        setErrorMsg(err?.message || "Failed to update profile photo.");
      } finally {
        setSaving(false);
      }
    };

    const handleSaveProfile = async (e) => {
      e.preventDefault();
      if (!onUpdateProfile || saving) return;

      const trimmedName = nameInput.trim();
      if (!trimmedName) {
        setErrorMsg("Display name cannot be empty.");
        return;
      }

      const payload = { name: trimmedName };
      const trimmedPhoto = photoInput.trim();
      if (trimmedPhoto || !user.profilePhoto?.startsWith("data:")) {
        payload.profilePhoto = trimmedPhoto;
      }

      setSaving(true);
      setErrorMsg("");
      setStatusMsg("");
      try {
        await onUpdateProfile(payload);
        setEditing(false);
        setStatusMsg("Profile updated.");
      } catch (err) {
        setErrorMsg(err?.message || "Could not save profile changes.");
      } finally {
        setSaving(false);
      }
    };

    const handleRemovePhoto = async () => {
      if (!onUpdateProfile || saving) return;
      setSaving(true);
      setErrorMsg("");
      setStatusMsg("");
      try {
        await onUpdateProfile({ profilePhoto: "" });
        setPhotoInput("");
        setStatusMsg("Profile photo removed.");
      } catch (err) {
        setErrorMsg(err?.message || "Failed to remove profile photo.");
      } finally {
        setSaving(false);
      }
    };

    return (
      <section
        aria-labelledby="user-profile-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative shrink-0">
              <ProfileAvatar src={user.profilePhoto} name={user.name} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={saving}
                aria-label="Upload profile photo"
                title="Change profile photo"
                className="absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full border border-white bg-zinc-900 text-white shadow-xs transition-colors hover:bg-red-600 disabled:opacity-50"
              >
                <Camera className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="user-profile-heading"
                  className="truncate text-base font-semibold tracking-tight text-zinc-900"
                >
                  {user.name}
                </h2>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-medium capitalize text-red-700">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                  {user.role || "fan"}
                </span>
              </div>
              {user.email && (
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-normal text-zinc-600">
                  <Mail
                    className="h-3.5 w-3.5 shrink-0 text-zinc-500"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span className="truncate">{user.email}</span>
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                  className="text-[11px] font-medium text-red-700 hover:underline disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Change photo"}
                </button>
                <span className="text-zinc-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 hover:text-zinc-900"
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.9} aria-hidden="true" />
                  <span>{editing ? "Close edit" : "Edit profile"}</span>
                </button>
              </div>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Log out</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {errorMsg}
          </p>
        )}

        {statusMsg && !errorMsg && (
          <p role="status" className="mt-3 flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>{statusMsg}</span>
          </p>
        )}

        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-4 space-y-3 rounded-xl border border-zinc-200/90 bg-zinc-50/70 p-3.5"
          >
            <div>
              <label htmlFor="profile-name-input" className="block text-[11px] font-medium text-zinc-700">
                Display Name
              </label>
              <input
                id="profile-name-input"
                type="text"
                maxLength={60}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profile-photo-url-input" className="block text-[11px] font-medium text-zinc-700">
                Photo URL (or use the camera button to upload from device)
              </label>
              <input
                id="profile-photo-url-input"
                type="url"
                placeholder="https://example.com/avatar.jpg"
                value={photoInput}
                onChange={(e) => setPhotoInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {user.profilePhoto ? (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-200 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                  <span>Remove photo</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-zinc-100 pt-4">
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5">
            <span className="block text-[11px] font-normal text-zinc-600">Account Role</span>
            <span className="mt-0.5 block text-sm font-medium capitalize text-zinc-900">
              {user.role || "fan"}
            </span>
          </div>
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2.5">
            <span className="block text-[11px] font-normal text-zinc-600">Session</span>
            <span className="mt-0.5 block text-sm font-medium text-red-700">
              Signed in
            </span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="meet-dev-heading"
        className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs"
      >
        <div className="bg-gradient-to-br from-[#680910] via-[#991b1b] to-[#dc2626] p-5 text-white">
          <div className="flex items-center gap-4">
            <Image
              src={DEV_PROFILE.avatar}
              alt={`${DEV_PROFILE.name} portrait`}
              width={160}
              height={160}
              className="h-20 w-20 shrink-0 rounded-2xl object-cover object-top ring-2 ring-white/80 shadow-md"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-100">
                <Code2 className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                <span>Meet Dev</span>
              </div>
              <h2
                id="meet-dev-heading"
                className="mt-1.5 truncate text-lg font-semibold tracking-tight text-white"
              >
                {DEV_PROFILE.name}
              </h2>
              <p className="text-xs font-normal text-rose-100">
                {DEV_PROFILE.role}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm leading-relaxed font-normal text-zinc-700">
            {DEV_PROFILE.description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {DEV_PROFILE.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-red-700"
              >
                {tech}
              </span>
            ))}
          </div>

          {onRequireAuth && (
            <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-4">
              <div className="flex items-center gap-2 text-xs font-normal text-zinc-600">
                <User className="h-4 w-4 shrink-0 text-red-600" strokeWidth={2} aria-hidden="true" />
                <span>Sign in to view your personal profile here.</span>
              </div>
              <button
                type="button"
                onClick={onRequireAuth}
                className="shrink-0 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
              >
                Sign in
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
