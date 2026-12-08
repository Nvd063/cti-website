"use client";

import { useState, type FormEvent } from "react";

import {
  X,
  Save,
  LoaderCircle,
  ChevronDown,
} from "lucide-react";

import ImageUploader from "@/components/admin/media/ImageUploader";

import { saveContentAction } from "@/actions/content.actions";

import type {
  ContentSection,
  ContentField,
} from "@/config/content.config";

import type {
  ContentRecord,
  ContentValue,
} from "@/services/admin/content.service";

interface Props {
  section: ContentSection;
  record: ContentRecord | null;
  nextOrder: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-[#203164] focus:ring-2 focus:ring-[#203164]/10";

export default function ContentForm({
  section,
  record,
  nextOrder,
  onClose,
  onSaved,
}: Props) {
  const [values, setValues] = useState<
    Record<string, ContentValue>
  >(() => {
    const initial: Record<string, ContentValue> = {};

    for (const field of section.fields) {
      initial[field.name] =
        record && field.name in record
          ? record[field.name]
          : field.type === "boolean"
            ? field.name === "isVisible"
            : field.type === "number"
              ? nextOrder
              : field.type === "json"
                ? "{}"
                : "";
    }

    return initial;
  });

  const [uploading, setUploading] =
    useState<string[]>([]);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const busy = pending || uploading.length > 0;

  function updateValue(
    name: string,
    value: ContentValue
  ) {
    setValues((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateUpload(
    name: string,
    active: boolean
  ) {
    setUploading((current) =>
      active
        ? [...new Set([...current, name])]
        : current.filter((item) => item !== name)
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    setPending(true);
    setError("");

    const payload = {
      sectionKey: section.key,
      id: record?.id,
      values,
      confirmShift: false,
    };

    try {
      let result = await saveContentAction(payload);

      if (result.requiresConfirmation) {
        if (!window.confirm(result.message)) {
          return;
        }

        result = await saveContentAction({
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
      setError(
        "Unable to save content. Please try again."
      );
    } finally {
      setPending(false);
    }
  }

  function renderField(field: ContentField) {
    const value = values[field.name];
    const fieldId = `content-${field.name}`;

    const immutable =
      Boolean(record) &&
      section.key === "pages" &&
      ["page", "section"].includes(field.name);

    // IMAGE UPLOAD

    if (field.type === "image") {
      return (
        <div key={field.name}>
          <ImageUploader
            value={String(value ?? "")}
            onChange={(image) =>
              updateValue(field.name, image)
            }
            label={field.label}
            required={field.required}
            disabled={
              pending ||
              (
                uploading.length > 0 &&
                !uploading.includes(field.name)
              )
            }
            onBusyChange={(active) =>
              updateUpload(field.name, active)
            }
          />

          {field.recommended && (
            <p className="mt-2 text-xs font-medium text-blue-700">
              Recommended: {field.recommended}
            </p>
          )}
        </div>
      );
    }

    // VISIBILITY / BOOLEAN SWITCH

    if (field.type === "boolean") {
      return (
        <label
          key={field.name}
          className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
        >
          <span className="text-sm font-semibold text-slate-700">
            {field.label}
          </span>

          <input
            type="checkbox"
            checked={Boolean(value)}
            disabled={busy}
            onChange={(event) =>
              updateValue(
                field.name,
                event.target.checked
              )
            }
            className="peer sr-only"
          />

          <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-1 after:top-1 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#203164] peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400" />
        </label>
      );
    }

    // ADVANCED JSON DATA

    if (field.type === "json") {
      return (
        <details
          key={field.name}
          className="group rounded-xl border border-slate-200"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between p-4">
            <span className="text-sm font-semibold text-[#203164]">
              Advanced Section Data
            </span>

            <ChevronDown
              size={17}
              className="transition-transform group-open:rotate-180"
            />
          </summary>

          <div className="space-y-3 border-t border-slate-200 p-4">
            <p className="text-xs leading-relaxed text-amber-700">
              Developer settings. Modify only if you
              understand the section data structure.
            </p>

            <textarea
              aria-label={field.label}
              rows={8}
              value={String(value ?? "")}
              disabled={busy}
              onChange={(event) =>
                updateValue(
                  field.name,
                  event.target.value
                )
              }
              className={`${inputClass} font-mono text-xs`}
            />
          </div>
        </details>
      );
    }

    // TEXT / NUMBER / TEXTAREA

    return (
      <div key={field.name}>
        <label
          htmlFor={fieldId}
          className="mb-2 block text-xs font-semibold text-slate-600"
        >
          {field.label}
          {field.required ? " *" : ""}
        </label>

        {field.type === "textarea" ? (
          <textarea
            id={fieldId}
            rows={5}
            required={field.required}
            value={String(value ?? "")}
            disabled={busy}
            placeholder={field.placeholder}
            onChange={(event) =>
              updateValue(
                field.name,
                event.target.value
              )
            }
            className={inputClass}
          />
        ) : (
          <input
            id={fieldId}
            type={
              field.type === "number"
                ? "number"
                : "text"
            }
            min={
              field.type === "number"
                ? 1
                : undefined
            }
            max={
              field.type === "number"
                ? 99999
                : undefined
            }
            required={
              field.required ||
              field.type === "number"
            }
            value={String(value ?? "")}
            disabled={busy}
            readOnly={immutable}
            placeholder={field.placeholder}
            onChange={(event) =>
              updateValue(
                field.name,
                field.type === "number"
                  ? event.target.value === ""
                    ? ""
                    : Number(event.target.value)
                  : event.target.value
              )
            }
            className={`${inputClass} ${
              immutable
                ? "bg-slate-50 text-slate-500"
                : ""
            }`}
          />
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="content-form-title"
        className="flex max-h-[95dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        {/* HEADER */}

        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <h2
              id="content-form-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              {record ? "Edit" : "Add"} Content
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {section.label}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close content form"
            className="rounded-lg p-2 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={22} />
          </button>
        </header>

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <div className="space-y-5">
              {section.fields.map(renderField)}
            </div>
          </div>

          {/* FOOTER */}

          <footer className="shrink-0 border-t border-slate-200 p-4 sm:p-5">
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
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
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
                    : "Save Content"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}