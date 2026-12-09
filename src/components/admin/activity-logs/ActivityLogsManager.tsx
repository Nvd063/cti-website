"use client";

import {
  useState,
  useTransition,
} from "react";

import {
  useRouter,
  usePathname,
} from "next/navigation";

import {
  Activity,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Clock3,
  ListFilter,
  FileText,
  X,
  Plus,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  Eye,
} from "lucide-react";

import type {
  ActivityLogItem,
  ActivityLogsResult,
} from "@/services/admin/activity-logs.service";

interface Props {
  data: ActivityLogsResult;
  filters: {
    search: string;
    action: string;
    entity: string;
  };
}

const dateFormatter = new Intl.DateTimeFormat(
  "en-PK",
  {
    timeZone: "Asia/Karachi",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }
);

const timeFormatter = new Intl.DateTimeFormat(
  "en-PK",
  {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }
);

function formatLabel(value: string) {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ");
}

function ActionBadge({
  action,
}: {
  action: string;
}) {
  const normalized = action.toUpperCase();

  let Icon = Activity;

  let color =
    "bg-slate-100 text-slate-600";

  if (normalized.startsWith("CREATE")) {
    Icon = Plus;
    color = "bg-emerald-50 text-emerald-700";
  } else if (
    normalized.startsWith("UPDATE") ||
    normalized.startsWith("EDIT")
  ) {
    Icon = Pencil;
    color = "bg-blue-50 text-blue-700";
  } else if (
    normalized.startsWith("DELETE")
  ) {
    Icon = Trash2;
    color = "bg-red-50 text-red-700";
  } else if (
    normalized === "LOGIN" ||
    normalized === "LOGIN_SUCCESS"
  ) {
    Icon = LogIn;
    color = "bg-violet-50 text-violet-700";
  } else if (
    normalized === "LOGOUT"
  ) {
    Icon = LogOut;
    color = "bg-amber-50 text-amber-700";
  } else if (
    normalized.includes("FAILED")
  ) {
    color = "bg-red-50 text-red-700";
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${color}`}
    >
      <Icon size={12} className="shrink-0" />

      <span className="break-all">
        {formatLabel(action)}
      </span>
    </span>
  );
}

function AdminIdentity({
  log,
}: {
  log: ActivityLogItem;
}) {
  const name =
    log.adminName ||
    (log.adminId
      ? "Unknown Admin"
      : "System / Deleted Admin");

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#203164]/10 text-sm font-bold text-[#203164]">
        {name.slice(0, 1).toUpperCase()}
      </div>

      <div className="min-w-0">
        <p className="break-words text-sm font-semibold text-slate-800">
          {name}
        </p>

        {log.adminEmail && (
          <p className="break-all text-xs text-slate-500">
            {log.adminEmail}
          </p>
        )}
      </div>
    </div>
  );
}

function LogDate({
  value,
}: {
  value: string;
}) {
  const date = new Date(value);

  return (
    <div>
      <p className="whitespace-nowrap text-xs font-semibold text-slate-700">
        {dateFormatter.format(date)}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {timeFormatter.format(date)}
      </p>
    </div>
  );
}

const inputClass =
  "w-full min-w-0 rounded-xl border " +
  "border-slate-200 bg-white px-3.5 py-3 " +
  "text-sm text-slate-700 outline-none " +
  "focus:border-[#203164] focus:ring-2 " +
  "focus:ring-[#203164]/10";

export default function ActivityLogsManager({
  data,
  filters,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const [pending, startTransition] =
    useTransition();

  const [search, setSearch] =
    useState(filters.search);

  const [action, setAction] =
    useState(filters.action);

  const [entity, setEntity] =
    useState(filters.entity);

  const [selected, setSelected] =
    useState<ActivityLogItem | null>(null);

  function navigate(
    values: {
      search: string;
      action: string;
      entity: string;
    },
    page = 1
  ) {
    const params = new URLSearchParams();

    if (values.search.trim()) {
      params.set(
        "search",
        values.search.trim()
      );
    }

    if (values.action) {
      params.set("action", values.action);
    }

    if (values.entity) {
      params.set("entity", values.entity);
    }

    if (page > 1) {
      params.set("page", String(page));
    }

    const query = params.toString();

    startTransition(() => {
      router.push(
        query
          ? `${pathname}?${query}`
          : pathname,
        { scroll: false }
      );
    });
  }

  function resetFilters() {
    setSearch("");
    setAction("");
    setEntity("");

    navigate({
      search: "",
      action: "",
      entity: "",
    });
  }

  const stats = [
    {
      label: "Total Activities",
      value: data.allTotal,
      icon: Activity,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Matching Records",
      value: data.total,
      icon: ListFilter,
      color: "bg-violet-50 text-violet-700",
    },
    {
      label: "Activity Types",
      value: data.actions.length,
      icon: FileText,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Tracked Modules",
      value: data.entities.length,
      icon: ShieldCheck,
      color: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="space-y-6">

      {/* Heading */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">
            Administration
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Activity Logs
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor administrative actions and
            website changes.
          </p>
        </div>

        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(() => {
              router.refresh();
            })
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#203164] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              pending ? "animate-spin" : ""
            }
          />

          Refresh Logs
        </button>
      </div>

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div
                className={`mb-3 flex size-10 items-center justify-center rounded-xl ${stat.color}`}
              >
                <Icon size={20} />
              </div>

              <p className="text-2xl font-bold text-[#0b162c]">
                {stat.value.toLocaleString()}
              </p>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {stat.label}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filters */}

      <form
        onSubmit={(event) => {
          event.preventDefault();

          navigate({
            search,
            action,
            entity,
          });
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto_auto]">

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3.5 top-3.5 text-slate-400"
            />

            <input
              aria-label="Search activity logs"
              value={search}
              maxLength={150}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search activity logs..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            aria-label="Filter by action"
            value={action}
            onChange={(e) =>
              setAction(e.target.value)
            }
            className={inputClass}
          >
            <option value="">
              All Actions
            </option>

            {data.actions.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by module"
            value={entity}
            onChange={(e) =>
              setEntity(e.target.value)
            }
            className={inputClass}
          >
            <option value="">
              All Modules
            </option>

            {data.entities.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b162c] disabled:opacity-50"
          >
            Apply Filters
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={resetFilters}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </form>

      {/* Logs */}

      <section
        aria-busy={pending}
        className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-opacity ${
          pending ? "opacity-60" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-[#0b162c]">
              Activity History
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {data.total} matching records
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <ShieldCheck size={15} />
            Read-only audit trail
          </span>
        </div>

        {data.logs.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Activity size={28} />
            </div>

            <h3 className="font-bold text-slate-700">
              No Activity Found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No records match your current filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">
                      Administrator
                    </th>

                    <th className="px-5 py-4">
                      Action
                    </th>

                    <th className="px-5 py-4">
                      Module
                    </th>

                    <th className="px-5 py-4">
                      Description
                    </th>

                    <th className="px-5 py-4">
                      Date & Time
                    </th>

                    <th className="px-5 py-4">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {data.logs.map((log) => (
                    <tr
                      key={log.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <AdminIdentity log={log} />
                      </td>

                      <td className="px-5 py-4">
                        <ActionBadge
                          action={log.action}
                        />
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-sm font-medium text-slate-700">
                          {formatLabel(log.entity)}
                        </span>
                      </td>

                      <td className="max-w-[280px] px-5 py-4">
                        <p className="line-clamp-2 break-words text-sm text-slate-500">
                          {log.description ||
                            "No description"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <LogDate
                          value={log.createdAt}
                        />
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          aria-label="View activity details"
                          onClick={() =>
                            setSelected(log)
                          }
                          className="rounded-lg bg-slate-100 p-2.5 text-[#203164] hover:bg-blue-50"
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}

            <div className="divide-y divide-slate-100 lg:hidden">
              {data.logs.map((log) => (
                <article
                  key={log.id}
                  className="space-y-3 p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <AdminIdentity log={log} />

                    <ActionBadge
                      action={log.action}
                    />
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs font-bold text-[#203164]">
                      {formatLabel(log.entity)}
                    </p>

                    <p className="mt-1 break-words text-sm leading-6 text-slate-600">
                      {log.description ||
                        "No description"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <LogDate
                      value={log.createdAt}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setSelected(log)
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-[#203164]"
                    >
                      <Eye size={15} />
                      Details
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}

        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 p-4 sm:flex-row sm:p-5">
          <p className="text-xs text-slate-500">
            Showing{" "}
            {data.total
              ? (data.page - 1) * data.limit + 1
              : 0}
            –
            {Math.min(
              data.page * data.limit,
              data.total
            )}{" "}
            of {data.total} records
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              disabled={
                pending || data.page <= 1
              }
              onClick={() =>
                navigate(
                  filters,
                  data.page - 1
                )
              }
              className="rounded-lg border border-slate-200 p-2.5 text-slate-700 disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="px-2 text-xs font-semibold text-slate-600">
              Page {data.page} of{" "}
              {data.totalPages}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={
                pending ||
                data.page >= data.totalPages
              }
              onClick={() =>
                navigate(
                  filters,
                  data.page + 1
                )
              }
              className="rounded-lg border border-slate-200 p-2.5 text-slate-700 disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {/* Security Note */}

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <ShieldCheck
          size={19}
          className="shrink-0 text-[#203164]"
        />

        <p className="text-xs leading-5 text-slate-500">
          Activity logs are read-only and restricted
          to authorized super administrators.
          All displayed timestamps use Pakistan
          Standard Time (PKT).
        </p>
      </div>

      {/* Details Dialog */}

      {selected && (
        <dialog
          ref={(element) => {
            if (element && !element.open) {
              element.showModal();
            }
          }}
          onClose={() => setSelected(null)}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-[#0b162c]/60 backdrop:backdrop-blur-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <h2 className="text-lg font-bold text-[#0b162c]">
              Activity Details
            </h2>

            <button
              type="button"
              aria-label="Close details"
              onClick={() => setSelected(null)}
              className="rounded-lg bg-slate-100 p-2 text-slate-600"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-5 p-5">
            <AdminIdentity log={selected} />

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="mb-2 text-xs text-slate-500">
                  Action
                </p>

                <ActionBadge
                  action={selected.action}
                />
              </div>

              <div className="rounded-xl bg-slate-50 p-3">
                <p className="mb-2 text-xs text-slate-500">
                  Module
                </p>

                <p className="break-words text-sm font-semibold text-slate-700">
                  {formatLabel(selected.entity)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold text-slate-500">
                Current Admin Role
              </p>

              <p className="text-sm text-slate-700">
                {selected.adminRole ||
                  "Unavailable"}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-500">
                Description
              </p>

              <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                {selected.description ||
                  "No description available."}
              </p>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold text-slate-500">
                Entity ID
              </p>

              <p className="break-all text-xs text-slate-700">
                {selected.entityId || "N/A"}
              </p>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold text-slate-500">
                Activity ID
              </p>

              <p className="break-all text-xs text-slate-700">
                {selected.id}
              </p>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-100 pt-4">
              <Clock3
                size={20}
                className="text-slate-400"
              />

              <LogDate
                value={selected.createdAt}
              />
            </div>
          </div>

          <div className="border-t border-slate-100 p-5">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="w-full rounded-xl bg-[#203164] py-3 text-sm font-semibold text-white"
            >
              Close Details
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}