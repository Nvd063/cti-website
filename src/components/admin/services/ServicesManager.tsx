
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  Wrench,
  Layers,
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronDown,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";

import ServiceForm from "./ServiceForm";
import SolutionForm from "./SolutionForm";

import {
  deleteServiceAction,
  deleteSolutionAction,
} from "@/actions/service.actions";

import type {
  ServiceRecord,
  SolutionRecord,
} from "@/services/admin/services.service";

interface Props {
  services: ServiceRecord[];
}

type Editor =
  | {
      type: "service";
      service: ServiceRecord | null;
    }
  | {
      type: "solution";
      service: ServiceRecord;
      solution: SolutionRecord | null;
    };

type DeleteItem =
  | {
      type: "service";
      service: ServiceRecord;
    }
  | {
      type: "solution";
      solution: SolutionRecord;
    };

const editClass =
  "rounded-lg bg-blue-50 p-2.5 text-[#203164] hover:bg-blue-100";

const deleteClass =
  "rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100";

export default function ServicesManager({
  services,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");

  const [expanded, setExpanded] =
    useState<string[]>([]);

  const [editor, setEditor] =
    useState<Editor | null>(null);

  const [deleting, setDeleting] =
    useState<DeleteItem | null>(null);

  const [targetServiceId, setTargetServiceId] =
    useState("");

  const [pending, setPending] = useState(false);

  const [deleteError, setDeleteError] = useState("");

  const [notice, setNotice] =
    useState<string | null>(null);

  const query = search.trim().toLowerCase();

  const filtered = services.filter(
    (service) =>
      service.name.toLowerCase().includes(query) ||
      service.solutions.some((solution) =>
        solution.title.toLowerCase().includes(query)
      )
  );

  const totalSolutions = services.reduce(
    (total, service) =>
      total + service.solutions.length,
    0
  );

  const publishedCount = services.filter(
    (service) => service.status === "PUBLISHED"
  ).length;

  const linkedCount =
    deleting?.type === "service"
      ? deleting.service.solutions.length
      : 0;

  const destinationServices = services.filter(
    (service) =>
      service.status === "PUBLISHED" &&
      (
        deleting?.type !== "service" ||
        service.id !== deleting.service.id
      )
  );

  function toggleExpanded(id: string) {
    setExpanded((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function handleSaved(message: string) {
    setEditor(null);
    setNotice(message);
    router.refresh();
  }

  function openDelete(item: DeleteItem) {
    setDeleting(item);
    setTargetServiceId("");
    setDeleteError("");
    setNotice(null);
  }

  async function handleDelete() {
    if (!deleting || pending) return;

    if (linkedCount > 0 && !targetServiceId) {
      setDeleteError("Select a destination service.");
      return;
    }

    setPending(true);
    setDeleteError("");

    try {
      const result =
        deleting.type === "service"
          ? await deleteServiceAction({
              id: deleting.service.id,
              targetServiceId:
                targetServiceId || undefined,
            })
          : await deleteSolutionAction({
              id: deleting.solution.id,
              serviceId: deleting.solution.serviceId,
            });

      if (!result.success) {
        setDeleteError(result.message);
        router.refresh();
        return;
      }

      setDeleting(null);
      setNotice(result.message);
      router.refresh();
    } catch {
      setDeleteError("Unable to delete. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">
            Content Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Services
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage services and their subservices.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setEditor({
              type: "service",
              service: null,
            })
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white"
        >
          <Plus size={19} />
          Add Service
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[
          {
            label: "Total Services",
            value: services.length,
            icon: Wrench,
          },
          {
            label: "Subservices",
            value: totalSolutions,
            icon: Layers,
          },
          {
            label: "Published",
            value: publishedCount,
            icon: Eye,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <item.icon
              size={21}
              className="mb-3 text-[#203164]"
            />

            <p className="text-xs text-slate-500">
              {item.label}
            </p>

            <p className="mt-1 text-2xl font-bold text-[#0b162c]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={19} className="shrink-0" />
          {notice}
        </div>
      )}

      <div className="relative rounded-xl border border-slate-200 bg-white p-3">
        <Search
          size={18}
          className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search services or subservices..."
          aria-label="Search services"
          className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-[#203164]"
        />
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No services found.
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((service) => {
          const isExpanded =
            expanded.includes(service.id) ||
            query.length > 0;

          return (
            <article
              key={service.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-20 sm:w-28">
                    <Image
                      src={service.image}
                      alt={service.name}
                      fill
                      unoptimized
                      sizes="112px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-400">
                      Position {service.sortOrder}
                    </p>

                    <h2 className="mt-1 break-words text-sm font-bold text-[#0b162c] sm:text-base">
                      {service.name}
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          service.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {service.status === "PUBLISHED"
                          ? "Published"
                          : "Draft"}
                      </span>

                      <span className="text-xs text-slate-500">
                        {service.solutions.length} subservices
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(service.id)}
                    aria-expanded={isExpanded}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-[#203164] sm:flex-none"
                  >
                    Subservices

                    <ChevronDown
                      size={16}
                      className={`transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    aria-label={`Edit ${service.name}`}
                    onClick={() =>
                      setEditor({
                        type: "service",
                        service,
                      })
                    }
                    className={editClass}
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    aria-label={`Delete ${service.name}`}
                    onClick={() =>
                      openDelete({
                        type: "service",
                        service,
                      })
                    }
                    className={deleteClass}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-[#203164]">
                      Subservices
                    </h3>

                    <button
                      type="button"
                      onClick={() =>
                        setEditor({
                          type: "solution",
                          service,
                          solution: null,
                        })
                      }
                      className="flex items-center gap-2 rounded-lg bg-[#203164] px-3 py-2.5 text-xs font-semibold text-white"
                    >
                      <Plus size={16} />
                      Add Subservice
                    </button>
                  </div>

                  {service.solutions.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                      No subservices added yet.
                    </p>
                  ) : (
                    <div className="grid gap-3 xl:grid-cols-2">
                      {service.solutions.map((solution) => (
                        <div
                          key={solution.id}
                          className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                        >
                          <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {solution.image ? (
                              <Image
                                src={solution.image}
                                alt={solution.title}
                                fill
                                unoptimized
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center text-slate-400">
                                <Layers size={20} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="break-words text-xs font-semibold text-[#0b162c] sm:text-sm">
                              {solution.title}
                            </p>

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                              Order {solution.sortOrder}

                              {solution.isVisible ? (
                                <span className="flex items-center gap-1 text-emerald-600">
                                  <Eye size={12} />
                                  Visible
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <EyeOff size={12} />
                                  Hidden
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`Edit ${solution.title}`}
                            onClick={() =>
                              setEditor({
                                type: "solution",
                                service,
                                solution,
                              })
                            }
                            className={editClass}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            aria-label={`Delete ${solution.title}`}
                            onClick={() =>
                              openDelete({
                                type: "solution",
                                solution,
                              })
                            }
                            className={deleteClass}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {editor?.type === "service" && (
        <ServiceForm
          service={editor.service}
          nextOrder={services.length + 1}
          onClose={() => setEditor(null)}
          onSaved={handleSaved}
        />
      )}

      {editor?.type === "solution" && (
        <SolutionForm
          service={editor.service}
          solution={editor.solution}
          onClose={() => setEditor(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-service-title"
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={23} />
            </div>

            <h2
              id="delete-service-title"
              className="text-lg font-bold text-[#0b162c]"
            >
              Delete {deleting.type === "service"
                ? "Service"
                : "Subservice"}?
            </h2>

            <p className="mt-2 break-words text-sm text-slate-500">
              {deleting.type === "service"
                ? deleting.service.name
                : deleting.solution.title}
            </p>

            {linkedCount > 0 ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  <AlertCircle size={20} className="shrink-0" />

                  <p>
                    This service contains {linkedCount} subservices.
                    Transfer them before deleting.
                  </p>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold">
                    Transfer subservices to
                  </span>

                  <select
                    value={targetServiceId}
                    disabled={pending}
                    onChange={(event) =>
                      setTargetServiceId(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                  >
                    <option value="">
                      Select destination service
                    </option>

                    {destinationServices.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                </label>

                {destinationServices.length === 0 && (
                  <p className="text-xs text-red-600">
                    Create another published service before continuing.
                  </p>
                )}

                <p className="text-xs text-emerald-700">
                  All linked subservices will be preserved.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-600">
                This item will be permanently deleted.
                This action cannot be undone.
              </p>
            )}

            <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Remaining display orders will adjust automatically.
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
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  pending ||
                  (linkedCount > 0 && !targetServiceId)
                }
                onClick={handleDelete}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending && (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />
                )}

                {pending
                  ? "Processing..."
                  : linkedCount > 0
                    ? "Move & Delete"
                    : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
