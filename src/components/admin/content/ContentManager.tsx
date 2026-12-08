"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  Globe,
  Images,
  FileText,
  ChartNoAxesCombined,
  Target,
  Users,
  Award,
  Handshake,
  BriefcaseBusiness,
  MapPin,
  Phone,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import ContentForm from "./ContentForm";

import { deleteContentAction } from "@/actions/content.actions";

import type {
  ContentRecord,
  ContentSectionData,
} from "@/services/admin/content.service";

interface Props {
  sections: ContentSectionData[];
}

const sectionIcons = {
  hero: Images,
  pages: FileText,
  statistics: ChartNoAxesCombined,
  principles: Target,
  team: Users,
  certifications: Award,
  partners: Handshake,
  portfolio: BriefcaseBusiness,
  offices: MapPin,
  channels: Phone,
};

function getIcon(key: string) {
  return (
    sectionIcons[
      key as keyof typeof sectionIcons
    ] ?? Globe
  );
}

export default function ContentManager({
  sections,
}: Props) {
  const router = useRouter();

  const [activeKey, setActiveKey] = useState("hero");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const [editing, setEditing] =
    useState<ContentRecord | null>(null);

  const [deleting, setDeleting] =
    useState<ContentRecord | null>(null);

  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const active = sections.find(
    (item) => item.section.key === activeKey
  );

  const totalRecords = sections.reduce(
    (total, item) => total + item.records.length,
    0
  );

  function changeSection(key: string) {
    if (pending || formOpen || deleting) return;

    setActiveKey(key);
    setSearch("");
    setNotice("");
  }

  function openForm(record: ContentRecord | null) {
    setEditing(record);
    setFormOpen(true);
    setNotice("");
  }

  function handleSaved(message: string) {
    setFormOpen(false);
    setEditing(null);
    setNotice(message);

    router.refresh();
  }

  function openDelete(record: ContentRecord) {
    setDeleting(record);
    setDeleteError("");
    setNotice("");
  }

  async function handleDelete() {
    if (!deleting || pending) return;

    setPending(true);
    setDeleteError("");

    try {
      const result = await deleteContentAction({
        sectionKey: activeKey,
        id: deleting.id,
      });

      if (!result.success) {
        setDeleteError(result.message);
        return;
      }

      setDeleting(null);
      setNotice(result.message);

      router.refresh();
    } catch {
      setDeleteError("Unable to delete content.");
    } finally {
      setPending(false);
    }
  }

  if (!active) {
    return (
      <p className="text-sm text-slate-500">
        No content section available.
      </p>
    );
  }

  const { section, records } = active;

  const ActiveIcon = getIcon(section.key);

  function getTitle(record: ContentRecord) {
    return String(
      record[section.titleField] ||
      record.name ||
      record.title ||
      record.label ||
      record.city ||
      record.section ||
      record.value ||
      "Untitled Content"
    );
  }

  const query = search.trim().toLowerCase();

  const filtered = records.filter(
    (record) =>
      getTitle(record)
        .toLowerCase()
        .includes(query) ||
      String(record.description ?? "")
        .toLowerCase()
        .includes(query)
  );

  return (
    <div className="min-w-0 space-y-5">
      {/* PAGE HEADER */}

      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-red-600">
          Content Management
        </p>

        <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
          Website Content
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage website sections from one place.
        </p>
      </header>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <Globe
            size={22}
            className="mb-3 text-[#203164]"
          />

          <p className="text-xs text-slate-500">
            Content Sections
          </p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {sections.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <FileText
            size={22}
            className="mb-3 text-[#203164]"
          />

          <p className="text-xs text-slate-500">
            Content Records
          </p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {totalRecords}
          </p>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          {notice}
        </div>
      )}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[235px_minmax(0,1fr)]">
        {/* SECTION NAVIGATION */}

        <aside className="min-w-0">
          <div className="flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 xl:flex-col xl:overflow-visible">
            {sections.map((item) => {
              const Icon = getIcon(item.section.key);

              const selected =
                activeKey === item.section.key;

              return (
                <button
                  key={item.section.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    changeSection(item.section.key)
                  }
                  className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-3 text-left text-xs font-semibold transition-colors xl:w-full ${
                    selected
                      ? "bg-[#203164] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon size={17} />

                  <span className="flex-1">
                    {item.section.label}
                  </span>

                  <span
                    className={`rounded-md px-2 py-1 text-[10px] ${
                      selected
                        ? "bg-white/15 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.unavailable
                      ? "!"
                      : item.records.length}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ACTIVE SECTION */}

        <div className="min-w-0 space-y-4">
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#203164]">
                <ActiveIcon size={22} />
              </div>

              <div className="min-w-0">
                <h2 className="font-bold text-[#0b162c]">
                  {section.label}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {section.description}
                </p>
              </div>
            </div>

            {!active.unavailable &&
              section.key !== "pages" && (
                <button
                  type="button"
                  onClick={() => openForm(null)}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#203164] px-4 py-3 text-xs font-semibold text-white"
                >
                  <Plus size={17} />
                  Add New
                </button>
              )}
          </div>

          {/* DATABASE ERROR */}

          {active.unavailable ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              <AlertCircle
                size={20}
                className="shrink-0"
              />

              <p>
                This section could not be loaded.
                Check its database configuration.
              </p>
            </div>
          ) : (
            <>
              {/* SEARCH */}

              <div className="relative rounded-xl border border-slate-200 bg-white p-3">
                <Search
                  size={18}
                  className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder={`Search ${section.label.toLowerCase()}...`}
                  aria-label="Search content"
                  className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-[#203164]"
                />
              </div>

              {/* EMPTY STATE */}

              {filtered.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <ActiveIcon
                    size={32}
                    className="mx-auto mb-3 text-slate-300"
                  />

                  <p className="text-sm text-slate-500">
                    No content records found.
                  </p>
                </div>
              ) : (
                <div
                  className={`grid gap-4 ${
                    section.imageField
                      ? "md:grid-cols-2 2xl:grid-cols-3"
                      : ""
                  }`}
                >
                  {filtered.map((record) => {
                    const image = section.imageField
                      ? String(
                          record[section.imageField] ?? ""
                        )
                      : "";

                    const hasVisibility =
                      record.isVisible !== undefined;

                    const visible =
                      Boolean(record.isVisible);

                    const title = getTitle(record);

                    return (
                      <article
                        key={record.id}
                        className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                      >
                        {/* CONTENT IMAGE */}

                        {section.imageField && (
                          <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                            {image ? (
                              <Image
                                src={image}
                                alt={title}
                                fill
                                unoptimized
                                sizes="(max-width: 768px) 100vw, 400px"
                                className={
                                  [
                                    "partners",
                                    "certifications",
                                  ].includes(section.key)
                                    ? "object-contain p-5"
                                    : "object-cover"
                                }
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center">
                                <Images
                                  size={32}
                                  className="text-slate-300"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {/* CONTENT DETAILS */}

                        <div className="flex flex-1 flex-col p-4">
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            {hasVisibility && (
                              <span
                                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                  visible
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {visible ? (
                                  <Eye size={12} />
                                ) : (
                                  <EyeOff size={12} />
                                )}

                                {visible
                                  ? "Visible"
                                  : "Hidden"}
                              </span>
                            )}

                            {record.sortOrder !== undefined && (
                              <span className="text-xs text-slate-400">
                                Order {record.sortOrder}
                              </span>
                            )}
                          </div>

                          <h3 className="break-words text-sm font-bold text-[#0b162c]">
                            {title}
                          </h3>

                          {Boolean(record.value) && (
                            <p className="mt-2 break-words text-lg font-bold text-[#203164]">
                              {record.value}
                            </p>
                          )}

                          {Boolean(record.designation) && (
                            <p className="mt-2 text-xs text-slate-500">
                              {record.designation}
                            </p>
                          )}

                          {Boolean(record.description) && (
                            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500">
                              {record.description}
                            </p>
                          )}

                          {Boolean(record.address) && (
                            <p className="mt-2 text-xs leading-relaxed text-slate-500">
                              {record.address}
                            </p>
                          )}

                          {Boolean(record.page) && (
                            <p className="mt-2 break-words text-xs text-slate-500">
                              {record.page} / {record.section}
                            </p>
                          )}

                          {/* ACTION BUTTONS */}

                          <div className="mt-auto pt-4">
                            <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
                              <button
                                type="button"
                                onClick={() =>
                                  openForm(record)
                                }
                                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-semibold text-[#203164] hover:bg-blue-100"
                              >
                                <Pencil size={15} />
                                Edit
                              </button>

                              {section.key !== "pages" && (
                                <button
                                  type="button"
                                  aria-label={`Delete ${title}`}
                                  onClick={() =>
                                    openDelete(record)
                                  }
                                  className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {formOpen && (
        <ContentForm
          key={`${section.key}-${editing?.id ?? "new"}`}
          section={section}
          record={editing}
          nextOrder={records.length + 1}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {/* DELETE CONFIRMATION */}

      {deleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-content-title"
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>

            <h2
              id="delete-content-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              Delete Content?
            </h2>

            <p className="mt-3 break-words text-sm leading-relaxed text-slate-500">
              Are you sure you want to delete{" "}
              <strong className="text-slate-900">
                {getTitle(deleting)}
              </strong>
              ? This action cannot be undone.
            </p>

            <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Remaining display orders will adjust
              automatically. Uploaded media will
              remain available.
            </p>

            {deleteError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {deleteError}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={handleDelete}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending && (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />
                )}

                {pending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}