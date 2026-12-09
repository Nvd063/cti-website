"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Building2,
  Phone,
  PanelTop,
  PanelBottom,
  Search,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
} from "lucide-react";

import { saveSettingAction } from "@/actions/settings.actions";

import type {
  SettingKey,
  SettingsData,
} from "@/lib/validations/settings";

const tabs = [
  {
    name: "General",
    icon: Building2,
    keys: ["company.info"],
  },
  {
    name: "Contact",
    icon: Phone,
    keys: ["company.contact"],
  },
  {
    name: "Header",
    icon: PanelTop,
    keys: [
      "header.settings",
      "header.navigation",
    ],
  },
  {
    name: "Footer",
    icon: PanelBottom,
    keys: [
      "footer.settings",
      "footer.quick-links",
      "footer.legal-links",
    ],
  },
  {
    name: "SEO",
    icon: Search,
    keys: ["seo.settings"],
  },
] as const;

const headings: Record<SettingKey, string> = {
  "company.info": "Company Information",
  "company.contact": "Contact Information",
  "header.settings": "Header Configuration",
  "header.navigation": "Main Navigation",
  "footer.settings": "Footer Configuration",
  "footer.quick-links": "Quick Links",
  "footer.legal-links": "Legal Links",
  "seo.settings": "Search Engine Optimization",
};

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 " +
  "bg-white px-4 py-3 text-sm text-slate-800 " +
  "outline-none transition focus:border-[#203164] " +
  "focus:ring-2 focus:ring-[#203164]/10";

function labelize(value: string) {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function Field({
  name,
  value,
  onChange,
}: {
  name: string;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (
    ["id", "whatsappBaseUrl", "hotlineHref"].includes(name)
  ) {
    return null;
  }

  if (typeof value === "boolean") {
    return (
      <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
        <span className="text-sm font-semibold text-slate-700">
          {labelize(name)}
        </span>

        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          className="size-5 shrink-0 accent-[#203164]"
        />
      </label>
    );
  }

  if (Array.isArray(value)) {
    return (
      <div className="space-y-3 sm:col-span-2">
        <h4 className="text-sm font-semibold">
          {labelize(name)}
        </h4>

        {value.map((item, index) => (
          <div
            key={index}
            className="flex items-start gap-2"
          >
            <div className="min-w-0 flex-1">
              <Field
                name={`Item ${index + 1}`}
                value={item}
                onChange={(next) =>
                  onChange(
                    value.map((old, i) =>
                      i === index ? next : old
                    )
                  )
                }
              />
            </div>

            <button
              type="button"
              aria-label="Remove item"
              onClick={() =>
                onChange(
                  value.filter((_, i) => i !== index)
                )
              }
              className="mt-7 rounded-lg bg-red-50 p-3 text-red-600"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() =>
            onChange([
              ...value,
              name === "phones"
                ? { label: "", href: "tel:" }
                : "",
            ])
          }
          className="flex items-center gap-2 text-sm font-semibold text-[#203164]"
        >
          <Plus size={16} /> Add Item
        </button>
      </div>
    );
  }

  if (value && typeof value === "object") {
    return (
      <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
        {Object.entries(value).map(([key, item]) => (
          <Field
            key={key}
            name={key}
            value={item}
            onChange={(next) =>
              onChange({
                ...value,
                [key]: next,
              })
            }
          />
        ))}
      </div>
    );
  }

  if (
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    return null;
  }

  const multiline =
    name.toLowerCase().includes("description");

  return (
    <label
      className={`block min-w-0 ${
        multiline ? "sm:col-span-2" : ""
      }`}
    >
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {labelize(name)}
      </span>

      {multiline ? (
        <textarea
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        />
      ) : (
        <input
          type={
            typeof value === "number"
              ? "number"
              : "text"
          }
          min={
            typeof value === "number"
              ? 1
              : undefined
          }
          value={value}
          onChange={(e) =>
            onChange(
              typeof value === "number"
                ? Number(e.target.value)
                : e.target.value
            )
          }
          className={inputClass}
        />
      )}
    </label>
  );
}

export default function SettingsManager({
  settings,
}: {
  settings: SettingsData;
}) {
  const router = useRouter();

  const [active, setActive] = useState(0);

  const [draft, setDraft] =
    useState<SettingsData>(settings);

  const [pending, setPending] =
    useState<SettingKey | null>(null);

  const [notice, setNotice] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  function changeValue(
    key: SettingKey,
    value: unknown
  ) {
    setDraft((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function save(key: SettingKey) {
    if (pending) return;

    setPending(key);
    setNotice(null);

    try {
      let value: unknown = draft[key];

      if (key === "company.contact") {
        const contact = draft["company.contact"];

        value = {
          ...contact,
          hotlineHref:
            "tel:" +
            contact.hotline.replace(/[^\d+]/g, ""),
          whatsapp:
            contact.whatsapp.replace(/\D/g, ""),
        };
      }

      const result = await saveSettingAction(
        key,
        value
      );

      setNotice(result);

      if (result.success) {
        changeValue(key, value);
        router.refresh();
      }
    } catch {
      setNotice({
        success: false,
        message: "Unable to save settings.",
      });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-600">
          Administration
        </p>

        <h1 className="mt-1 text-3xl font-bold text-[#0b162c]">
          Website Settings
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your global website configuration.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {tabs.map((tab, index) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.name}
              type="button"
              onClick={() => {
                setActive(index);
                setNotice(null);
              }}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left text-sm font-semibold transition ${
                active === index
                  ? "border-[#203164] bg-[#203164] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-[#203164]"
              }`}
            >
              <Icon size={20} />
              {tab.name}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-center gap-3 rounded-xl p-4 text-sm ${
            notice.success
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {notice.success ? (
            <CheckCircle2 size={19} />
          ) : (
            <AlertCircle size={19} />
          )}

          {notice.message}
        </div>
      )}

      {tabs[active].keys.map((key) => {
        const value = draft[key];

        return (
          <section
            key={key}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#0b162c]">
                {headings[key]}
              </h2>
            </div>

            <fieldset
              disabled={pending !== null}
              className="min-w-0 p-5 sm:p-6"
            >
              {Array.isArray(value) ? (
                <div className="space-y-4">
                  {value.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#203164]">
                          Link {index + 1}
                        </span>

                        <button
                          type="button"
                          aria-label="Remove link"
                          onClick={() =>
                            changeValue(
                              key,
                              value.filter(
                                (_, i) => i !== index
                              )
                            )
                          }
                          className="rounded-lg bg-red-50 p-2 text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        {Object.entries(item).map(
                          ([field, current]) => (
                            <Field
                              key={field}
                              name={field}
                              value={current}
                              onChange={(next) =>
                                changeValue(
                                  key,
                                  value.map(
                                    (old, i) =>
                                      i === index
                                        ? {
                                            ...old,
                                            [field]: next,
                                          }
                                        : old
                                  )
                                )
                              }
                            />
                          )
                        )}
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      changeValue(key, [
                        ...value,
                        {
                          id: crypto.randomUUID(),
                          name: "",
                          href: "/",
                          sortOrder: value.length + 1,
                          isVisible: true,
                        },
                      ])
                    }
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-[#203164]"
                  >
                    <Plus size={17} /> Add Link
                  </button>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {Object.entries(value).map(
                    ([field, current]) => (
                      <Field
                        key={field}
                        name={field}
                        value={current}
                        onChange={(next) =>
                          changeValue(key, {
                            ...value,
                            [field]: next,
                          })
                        }
                      />
                    )
                  )}
                </div>
              )}
            </fieldset>

            <div className="flex justify-end border-t border-slate-100 bg-slate-50/50 p-5">
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => save(key)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#203164] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto"
              >
                {pending === key ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {pending === key
                  ? "Saving..."
                  : "Save Changes"}
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}