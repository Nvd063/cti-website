"use client";

import {
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  ShieldCheck,
  Search,
  Pencil,
  KeyRound,
  Eye,
  EyeOff,
  X,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  createAdminAction,
  updateAdminAction,
  resetAdminPasswordAction,
} from "@/actions/admin-user.actions";

import type {
  AdminUserItem,
  AdminRole,
} from "@/services/admin/admin-users.service";

interface Props {
  users: AdminUserItem[];
  currentAdminId: string;
}

type ModalMode =
  | "create"
  | "edit"
  | "password";

const initialForm = {
  name: "",
  email: "",
  role: "EDITOR" as AdminRole,
  isActive: true,
  password: "",
  confirmPassword: "",
};

const roleLabels: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  EDITOR: "Editor",
};

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 " +
  "bg-white px-4 py-3 text-sm text-slate-800 " +
  "outline-none transition focus:border-[#203164] " +
  "focus:ring-2 focus:ring-[#203164]/10";

const dateFormatter = new Intl.DateTimeFormat(
  "en-PK",
  {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  }
);

function RoleBadge({
  role,
}: {
  role: AdminRole;
}) {
  const color =
    role === "SUPER_ADMIN"
      ? "bg-violet-50 text-violet-700"
      : role === "ADMIN"
        ? "bg-blue-50 text-blue-700"
        : "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${color}`}
    >
      <ShieldCheck size={13} />
      {roleLabels[role]}
    </span>
  );
}

function StatusBadge({
  active,
}: {
  active: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-700"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          active
            ? "bg-emerald-500"
            : "bg-red-500"
        }`}
      />

      {active ? "Active" : "Inactive"}
    </span>
  );
}

export default function AdminUsersManager({
  users,
  currentAdminId,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [mode, setMode] =
    useState<ModalMode | null>(null);

  const [selected, setSelected] =
    useState<AdminUserItem | null>(null);

  const [form, setForm] = useState(initialForm);

  const [pending, setPending] = useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const isSelf =
    selected?.id === currentAdminId;

  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      `${user.name} ${user.email}`
        .toLowerCase()
        .includes(query);

    const matchesRole =
      !roleFilter || user.role === roleFilter;

    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active"
        ? user.isActive
        : !user.isActive);

    return (
      matchesSearch &&
      matchesRole &&
      matchesStatus
    );
  });

  const stats = [
    {
      label: "Total Users",
      value: users.length,
      icon: Users,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Active Users",
      value: users.filter(
        (user) => user.isActive
      ).length,
      icon: UserCheck,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Inactive Users",
      value: users.filter(
        (user) => !user.isActive
      ).length,
      icon: UserX,
      color: "bg-red-50 text-red-700",
    },
    {
      label: "Super Admins",
      value: users.filter(
        (user) => user.role === "SUPER_ADMIN"
      ).length,
      icon: ShieldCheck,
      color: "bg-violet-50 text-violet-700",
    },
  ];

  function openCreate() {
    setSelected(null);
    setForm({ ...initialForm });
    setError("");
    setShowPassword(false);
    setMode("create");
  }

  function openEdit(user: AdminUserItem) {
    setSelected(user);

    setForm({
      ...initialForm,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    });

    setError("");
    setMode("edit");
  }

  function openPassword(user: AdminUserItem) {
    setSelected(user);
    setForm({ ...initialForm });
    setShowPassword(false);
    setError("");
    setMode("password");
  }

  function closeModal() {
    if (pending) return;

    setMode(null);
    setSelected(null);
    setForm({ ...initialForm });
    setError("");
    setShowPassword(false);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (pending) return;

    setError("");
    setNotice("");

    if (
      mode !== "edit" &&
      form.password !== form.confirmPassword
    ) {
      setError("Passwords do not match.");
      return;
    }

    setPending(true);

    try {
      let result;

      if (mode === "create") {
        result = await createAdminAction({
          name: form.name,
          email: form.email,
          role: form.role,
          isActive: form.isActive,
          password: form.password,
        });
      } else if (
        mode === "edit" &&
        selected
      ) {
        result = await updateAdminAction({
          id: selected.id,
          name: form.name,
          email: form.email,
          role: form.role,
          isActive: form.isActive,
        });
      } else if (
        mode === "password" &&
        selected
      ) {
        result =
          await resetAdminPasswordAction({
            id: selected.id,
            password: form.password,
          });
      } else {
        return;
      }

      if (!result.success) {
        setError(result.message);
        return;
      }

      const ownSessionRevoked =
        isSelf &&
        (
          mode === "password" ||
          (
            mode === "edit" &&
            selected?.email !==
              form.email.trim().toLowerCase()
          )
        );

      setNotice(result.message);
      setMode(null);
      setSelected(null);
      setForm({ ...initialForm });
      setShowPassword(false);

      if (ownSessionRevoked) {
        router.replace("/admin/login");
      } else {
        router.refresh();
      }
    } catch {
      setError("Unable to complete operation.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">
            Administration
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Admin Users
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage administrators, access and
            account security.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b162c]"
        >
          <UserPlus size={18} />
          Add Administrator
        </button>
      </div>

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div
                className={`mb-3 flex size-10 items-center justify-center rounded-xl ${stat.color}`}
              >
                <Icon size={20} />
              </div>

              <p className="text-2xl font-bold text-[#0b162c]">
                {stat.value}
              </p>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {stat.label}
              </p>
            </div>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          {notice}

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
            className="ml-auto"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filters */}

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[2fr_1fr_1fr]">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3.5 top-3.5 text-slate-400"
          />

          <input
            aria-label="Search administrators"
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            placeholder="Search name or email..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) =>
            setRoleFilter(e.target.value)
          }
          className={inputClass}
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">
            Super Admin
          </option>
          <option value="ADMIN">Admin</option>
          <option value="EDITOR">Editor</option>
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value)
          }
          className={inputClass}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">
            Inactive
          </option>
        </select>
      </div>

      {/* Users */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-[#0b162c]">
            Administrators
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {filteredUsers.length} users found
          </p>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="py-16 text-center">
            <Users
              size={32}
              className="mx-auto mb-3 text-slate-400"
            />

            <p className="text-sm text-slate-500">
              No administrators found.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">
                      Administrator
                    </th>

                    <th className="px-5 py-4">
                      Role
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                    <th className="px-5 py-4">
                      Last Login
                    </th>

                    <th className="px-5 py-4">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#203164]/10 font-bold text-[#203164]">
                            {user.name
                              .slice(0, 1)
                              .toUpperCase()}
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800">
                              {user.name}

                              {user.id ===
                                currentAdminId && (
                                <span className="ml-2 text-xs text-blue-600">
                                  (You)
                                </span>
                              )}
                            </p>

                            <p className="break-all text-xs text-slate-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <RoleBadge role={user.role} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge
                          active={user.isActive}
                        />
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        {user.lastLoginAt
                          ? dateFormatter.format(
                              new Date(
                                user.lastLoginAt
                              )
                            )
                          : "Never logged in"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            title="Edit administrator"
                            aria-label="Edit administrator"
                            onClick={() =>
                              openEdit(user)
                            }
                            className="rounded-lg bg-blue-50 p-2.5 text-blue-700"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            title="Reset password"
                            aria-label="Reset password"
                            onClick={() =>
                              openPassword(user)
                            }
                            className="rounded-lg bg-amber-50 p-2.5 text-amber-700"
                          >
                            <KeyRound size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}

            <div className="divide-y divide-slate-100 lg:hidden">
              {filteredUsers.map((user) => (
                <article
                  key={user.id}
                  className="space-y-4 p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#203164]/10 font-bold text-[#203164]">
                      {user.name
                        .slice(0, 1)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-bold text-slate-800">
                        {user.name}

                        {user.id ===
                          currentAdminId && (
                          <span className="ml-2 text-xs text-blue-600">
                            (You)
                          </span>
                        )}
                      </p>

                      <p className="break-all text-xs text-slate-500">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <RoleBadge role={user.role} />

                    <StatusBadge
                      active={user.isActive}
                    />
                  </div>

                  <p className="text-xs text-slate-500">
                    Last login:{" "}
                    {user.lastLoginAt
                      ? dateFormatter.format(
                          new Date(user.lastLoginAt)
                        )
                      : "Never logged in"}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(user)}
                      className="flex items-center justify-center gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-700"
                    >
                      <Pencil size={14} />
                      Edit User
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openPassword(user)
                      }
                      className="flex items-center justify-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-700"
                    >
                      <KeyRound size={14} />
                      Reset Password
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Security Note */}

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <ShieldCheck
          size={20}
          className="shrink-0 text-[#203164]"
        />

        <p className="text-xs leading-5 text-slate-500">
          Only super administrators can manage
          accounts. Deactivation, password resets
          and role changes revoke existing sessions.
          Accounts are retained to preserve audit
          history.
        </p>
      </div>

      {/* Modal */}

      {mode && (
        <dialog
          ref={(element) => {
            if (element && !element.open) {
              element.showModal();
            }
          }}
          onCancel={(event) => {
            event.preventDefault();
            closeModal();
          }}
          aria-labelledby="admin-modal-title"
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-[#0b162c]/60 backdrop:backdrop-blur-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h2
                id="admin-modal-title"
                className="text-lg font-bold text-[#0b162c]"
              >
                {mode === "create"
                  ? "Add Administrator"
                  : mode === "edit"
                    ? "Edit Administrator"
                    : "Reset Password"}
              </h2>

              {selected && (
                <p className="mt-1 text-xs text-slate-500">
                  {selected.name}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={pending}
              aria-label="Close dialog"
              onClick={closeModal}
              className="rounded-lg bg-slate-100 p-2 text-slate-600"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <fieldset
              disabled={pending}
              className="space-y-5 p-5 sm:p-6"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle
                    size={17}
                    className="shrink-0"
                  />

                  {error}
                </div>
              )}

              {mode !== "password" && (
                <>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Full Name
                    </span>

                    <input
                      required
                      maxLength={100}
                      value={form.name}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          name: e.target.value,
                        })
                      }
                      placeholder="Administrator name"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Email Address
                    </span>

                    <input
                      required
                      type="email"
                      maxLength={191}
                      value={form.email}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          email: e.target.value,
                        })
                      }
                      placeholder="admin@example.com"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Administrator Role
                    </span>

                    <select
                      disabled={isSelf}
                      value={form.role}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          role: e.target
                            .value as AdminRole,
                        })
                      }
                      className={`${inputClass} disabled:bg-slate-50`}
                    >
                      <option value="EDITOR">
                        Editor
                      </option>

                      <option value="ADMIN">
                        Admin
                      </option>

                      <option value="SUPER_ADMIN">
                        Super Admin
                      </option>
                    </select>
                  </label>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                    {form.role === "SUPER_ADMIN"
                      ? "Full access, including administrator management and activity logs."
                      : form.role === "ADMIN"
                        ? "Administrative access, subject to existing module permissions."
                        : "Content management access, subject to existing module permissions."}
                  </div>

                  <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        Active Account
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Allow administrator to sign in.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      disabled={isSelf}
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          isActive:
                            e.target.checked,
                        })
                      }
                      className="size-5 shrink-0 accent-[#203164]"
                    />
                  </label>

                  {isSelf && (
                    <p className="text-xs text-amber-700">
                      You cannot deactivate or
                      downgrade your own account.
                    </p>
                  )}
                </>
              )}

              {mode !== "edit" && (
                <>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      {mode === "password"
                        ? "New Password"
                        : "Password"}
                    </span>

                    <div className="relative">
                      <input
                        required
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        autoComplete="new-password"
                        minLength={12}
                        maxLength={72}
                        value={form.password}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            password:
                              e.target.value,
                          })
                        }
                        className={`${inputClass} pr-12`}
                      />

                      <button
                        type="button"
                        aria-label={
                          showPassword
                            ? "Hide password"
                            : "Show password"
                        }
                        onClick={() =>
                          setShowPassword(
                            !showPassword
                          )
                        }
                        className="absolute right-4 top-3.5 text-slate-500"
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Confirm Password
                    </span>

                    <input
                      required
                      type="password"
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          confirmPassword:
                            e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </label>

                  <p className="text-xs leading-5 text-slate-500">
                    Minimum 12 characters, including
                    uppercase, lowercase, number
                    and special character.
                  </p>
                </>
              )}

              {mode === "password" && (
                <div className="rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-800">
                  Resetting this password will
                  terminate all existing sessions
                  for this administrator.
                </div>
              )}
            </fieldset>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 p-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={pending}
                onClick={closeModal}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={pending}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {pending
                  ? "Saving..."
                  : mode === "create"
                    ? "Create Administrator"
                    : mode === "password"
                      ? "Reset Password"
                      : "Save Changes"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}