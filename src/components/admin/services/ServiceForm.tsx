
"use client";

import { useState, type FormEvent } from "react";
import {
  X,
  Save,
  LoaderCircle,
  ChevronDown,
} from "lucide-react";

import ImageUploader from "@/components/admin/media/ImageUploader";
import { saveServiceAction } from "@/actions/service.actions";

import type {
  ServiceRecord,
} from "@/services/admin/services.service";

interface Props {
  service: ServiceRecord | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10";

const labelClass =
  "mb-2 block text-xs font-semibold text-slate-600";

export default function ServiceForm({
  service,
  nextOrder,
  onClose,
  onSaved,
}: Props) {
  const [image, setImage] = useState(service?.image ?? "");
  const [heroImage, setHeroImage] = useState(
    service?.heroImage ?? ""
  );

  const [imageBusy, setImageBusy] = useState(false);
  const [heroBusy, setHeroBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const busy = pending || imageBusy || heroBusy;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    const form = new FormData(event.currentTarget);

    const value = (key: string) =>
      String(form.get(key) ?? "").trim();

    if (!image) {
      setError("Please upload a service image.");
      return;
    }

    const payload = {
      id: service?.id,
      name: value("name"),
      title: value("title") || value("name"),
      description: value("description"),
      image,
      category: service?.category ?? "",

      heroTitle: value("heroTitle"),
      heroImage,
      heroDescription: value("heroDescription"),

      overviewTitle: value("overviewTitle"),
      overview: value("overview"),

      featured: form.get("featured") === "on",
      status: value("status"),
      sortOrder: Number(value("sortOrder")),

      seoTitle: value("seoTitle"),
      seoDescription: value("seoDescription"),

      confirmShift: false,
    };

    setPending(true);
    setError("");

    try {
      let result = await saveServiceAction(payload);

      if (result.requiresConfirmation) {
        if (!window.confirm(result.message)) return;

        result = await saveServiceAction({
          ...payload,
          confirmShift: true,
        });
      }

      if (!result.success) {
        setError(result.message);
        return;
      }

      onSaved(result.message);
    } catch {
      setError("Unable to save service. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-form-title"
        className="flex h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2
              id="service-form-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              {service ? "Edit Service" : "Add Service"}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Manage service content and website visibility.
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close service form"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={21} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <fieldset
              disabled={pending}
              className="min-w-0 space-y-6 p-4 sm:p-6"
            >
              <section>
                <h3 className="mb-3 font-bold text-[#203164]">
                  Service Image
                </h3>

                <ImageUploader
                  value={image}
                  onChange={setImage}
                  label="Main Service Image"
                  required
                  disabled={pending}
                  onBusyChange={setImageBusy}
                />

                <p className="mt-2 text-xs font-medium text-blue-700">
                  Recommended: 800 × 500 px (8:5)
                </p>
              </section>

              <section className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-bold text-[#203164]">
                  Basic Information
                </h3>

                <label className="block">
                  <span className={labelClass}>
                    Service Name *
                  </span>

                  <input
                    name="name"
                    required
                    maxLength={191}
                    defaultValue={service?.name ?? ""}
                    placeholder="Enter service name"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>
                    Display Title — Optional
                  </span>

                  <input
                    name="title"
                    maxLength={191}
                    defaultValue={service?.title ?? ""}
                    placeholder="Defaults to service name"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>
                    Service Description *
                  </span>

                  <textarea
                    name="description"
                    required
                    rows={4}
                    defaultValue={service?.description ?? ""}
                    placeholder="Describe the service"
                    className={inputClass}
                  />
                </label>
              </section>

              <section className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-bold text-[#203164]">
                  Service Detail Page
                </h3>

                <ImageUploader
                  value={heroImage}
                  onChange={setHeroImage}
                  label="Hero Banner — Optional"
                  disabled={pending}
                  onBusyChange={setHeroBusy}
                />

                <p className="text-xs font-medium text-blue-700">
                  Recommended: 1920 × 900 px
                </p>

                <label className="block">
                  <span className={labelClass}>
                    Hero Heading
                  </span>

                  <input
                    name="heroTitle"
                    maxLength={191}
                    defaultValue={service?.heroTitle ?? ""}
                    placeholder="Optional hero heading"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>
                    Hero Description
                  </span>

                  <textarea
                    name="heroDescription"
                    rows={3}
                    defaultValue={
                      service?.heroDescription ?? ""
                    }
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>
                    Overview Heading
                  </span>

                  <input
                    name="overviewTitle"
                    maxLength={191}
                    defaultValue={
                      service?.overviewTitle ?? ""
                    }
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>
                    Service Overview
                  </span>

                  <textarea
                    name="overview"
                    rows={5}
                    defaultValue={service?.overview ?? ""}
                    className={inputClass}
                  />
                </label>
              </section>

              <section className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="font-bold text-[#203164]">
                  Visibility & Display Order
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className={labelClass}>Status</span>

                    <select
                      name="status"
                      defaultValue={
                        service?.status ?? "DRAFT"
                      }
                      className={inputClass}
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="PUBLISHED">
                        Published
                      </option>
                    </select>
                  </label>

                  <label>
                    <span className={labelClass}>
                      Display Order
                    </span>

                    <input
                      name="sortOrder"
                      type="number"
                      required
                      min="1"
                      max="99999"
                      defaultValue={
                        service?.sortOrder ?? nextOrder
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <p className="text-xs text-slate-500">
                  Occupied positions require confirmation
                  before shifting existing services.
                </p>

                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                  <input
                    type="checkbox"
                    name="featured"
                    defaultChecked={
                      service?.featured ?? false
                    }
                    className="size-4 accent-[#203164]"
                  />

                  <div>
                    <p className="text-sm font-semibold">
                      Featured Service
                    </p>

                    <p className="text-xs text-slate-500">
                      Include in featured website sections.
                    </p>
                  </div>
                </label>
              </section>

              <details className="group rounded-xl border border-slate-200">
                <summary className="flex cursor-pointer list-none items-center justify-between p-4">
                  <span className="text-sm font-bold text-[#203164]">
                    Advanced SEO Settings
                  </span>

                  <ChevronDown
                    size={18}
                    className="transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="space-y-4 border-t border-slate-200 p-4">
                  <label className="block">
                    <span className={labelClass}>
                      SEO Title
                    </span>

                    <input
                      name="seoTitle"
                      maxLength={191}
                      defaultValue={service?.seoTitle ?? ""}
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>
                      SEO Description
                    </span>

                    <textarea
                      name="seoDescription"
                      rows={3}
                      maxLength={500}
                      defaultValue={
                        service?.seoDescription ?? ""
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </details>
            </fieldset>
          </div>

          <footer className="shrink-0 border-t border-slate-200 p-4 sm:px-6">
            {error && (
              <p
                role="alert"
                className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {pending
                  ? "Saving..."
                  : busy
                    ? "Uploading..."
                    : "Save Service"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
