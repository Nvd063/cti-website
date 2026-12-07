
"use client";

import { useState, type FormEvent } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

import ImageUploader from "@/components/admin/media/ImageUploader";

import { saveSolutionAction } from "@/actions/service.actions";

import type {
  ServiceRecord,
  SolutionRecord,
} from "@/services/admin/services.service";

interface Props {
  service: ServiceRecord;
  solution: SolutionRecord | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10";

const labelClass =
  "mb-2 block text-xs font-semibold text-slate-600";

export default function SolutionForm({
  service,
  solution,
  onClose,
  onSaved,
}: Props) {
  const [image, setImage] = useState(solution?.image ?? "");
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const busy = uploading || pending;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    const form = new FormData(event.currentTarget);

    const value = (key: string) =>
      String(form.get(key) ?? "").trim();

    const payload = {
      id: solution?.id,
      serviceId: service.id,

      title: value("title"),
      image,
      description: value("description"),
      whatsappMessage: value("whatsappMessage"),

      isVisible: form.get("isVisible") === "on",
      sortOrder: Number(value("sortOrder")),

      confirmShift: false,
    };

    setPending(true);
    setError("");

    try {
      let result = await saveSolutionAction(payload);

      if (result.requiresConfirmation) {
        if (!window.confirm(result.message)) return;

        result = await saveSolutionAction({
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
      setError("Unable to save subservice.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="solution-form-title"
        className="flex max-h-[95dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2
              id="solution-form-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              {solution ? "Edit" : "Add"} Subservice
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Parent service: {service.name}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close subservice form"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <fieldset
              disabled={pending}
              className="min-w-0 space-y-5 p-5"
            >
              <div>
                <ImageUploader
                  value={image}
                  onChange={setImage}
                  label="Subservice Image — Optional"
                  disabled={pending}
                  onBusyChange={setUploading}
                />

                <p className="mt-2 text-xs font-medium text-blue-700">
                  Recommended: 800 × 500 px
                </p>
              </div>

              <label className="block">
                <span className={labelClass}>
                  Subservice Name *
                </span>

                <input
                  name="title"
                  required
                  maxLength={191}
                  defaultValue={solution?.title ?? ""}
                  placeholder="Enter subservice name"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>
                  Description
                </span>

                <textarea
                  name="description"
                  rows={4}
                  defaultValue={solution?.description ?? ""}
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>
                  Custom WhatsApp Inquiry — Optional
                </span>

                <textarea
                  name="whatsappMessage"
                  rows={3}
                  defaultValue={
                    solution?.whatsappMessage ?? ""
                  }
                  placeholder="Leave empty to generate the inquiry automatically"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>
                  Display Order
                </span>

                <input
                  type="number"
                  name="sortOrder"
                  min="1"
                  max="99999"
                  required
                  defaultValue={
                    solution?.sortOrder ??
                    service.solutions.length + 1
                  }
                  className={inputClass}
                />
              </label>

              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                <input
                  type="checkbox"
                  name="isVisible"
                  defaultChecked={
                    solution?.isVisible ?? true
                  }
                  className="size-4 accent-[#203164]"
                />

                <span className="text-sm font-semibold">
                  Display on Website
                </span>
              </label>
            </fieldset>
          </div>

          <footer className="shrink-0 border-t border-slate-200 p-4">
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
                  : uploading
                    ? "Uploading..."
                    : "Save Subservice"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
