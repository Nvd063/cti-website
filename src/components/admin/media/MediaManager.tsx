"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  Images,
  Plus,
  Search,
  X,
  Copy,
  Download,
  Pencil,
  Trash2,
  HardDrive,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Save,
  ShieldCheck,
  FolderOpen,
  UploadCloud,
} from "lucide-react";

import ImageUploader from "./ImageUploader";

import { updateMediaAction, deleteMediaAction } from "@/actions/media.actions";

import type { MediaRecord } from "@/services/admin/media.service";

interface Props {
  media: MediaRecord[];
}

function formatSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#203164]";

export default function MediaManager({ media }: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [dimensions, setDimensions] = useState<Record<string, { width: number; height: number }>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  function recordDimensions(item: MediaRecord, image: HTMLImageElement) {
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) return;
    setDimensions(current => current[item.id]?.width === width && current[item.id]?.height === height ? current : { ...current, [item.id]: { width, height } });
  }

  function displayDimensions(item: MediaRecord) {
    const width = dimensions[item.id]?.width ?? item.width;
    const height = dimensions[item.id]?.height ?? item.height;
    return width && height ? `${width} × ${height}` : "Dimensions unavailable";
  }

  function markFailed(item: MediaRecord) {
    setFailedImages(current => ({ ...current, [item.id]: true }));
  }
  const [folder, setFolder] = useState("all");
  const [sort, setSort] = useState("newest");

  const [uploadOpen, setUploadOpen] = useState(false);

  const [uploadValue, setUploadValue] = useState("");

  const [uploading, setUploading] = useState(false);

  const [selected, setSelected] = useState<MediaRecord | null>(null);

  const [deleting, setDeleting] = useState<MediaRecord | null>(null);

  const [alt, setAlt] = useState("");
  const [pending, setPending] = useState(false);
  const [modalError, setModalError] = useState("");

  const [notice, setNotice] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const [source, setSource] = useState<"all" | "static" | "uploaded">("all");

  const folders = useMemo(
    () =>
      Array.from(
        new Set(
          media
            .map((item) => item.folder)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort(),
    [media],
  );

  const totalSize = media.reduce((total, item) => total + item.size, 0);

  const staticCount = media.filter((item) => item.source === "static").length;

  const uploadedCount = media.filter(
    (item) => item.source === "uploaded",
  ).length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const items = media.filter((item) => {
      const matchesSearch = [
        item.filename,
        item.originalName,
        item.alt ?? "",
        item.mimeType,
        item.folder ?? "",
      ].some((value) => value.toLowerCase().includes(query));

      const matchesFolder = folder === "all" || item.folder === folder;

      const matchesSource = source === "all" || item.source === source;

      return matchesSearch && matchesFolder && matchesSource;
    });

    return items.sort((a, b) => {
      switch (sort) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

        case "largest":
          return b.size - a.size;

        case "smallest":
          return a.size - b.size;

        case "name":
          return a.originalName.localeCompare(b.originalName);

        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });
  }, [media, search, folder, sort, source]);

  function openDetails(item: MediaRecord) {
    setSelected(item);
    setAlt(item.alt ?? "");
    setModalError("");
  }

  function openDelete(item: MediaRecord) {
    if (item.protected) {
      setNotice({
        success: false,
        message:
          "This is a protected website asset and cannot be deleted from the Media Library.",
      });

      return;
    }

    setDeleting(item);
    setModalError("");
  }

  async function copyUrl(url: string) {
    try {
      const absoluteUrl = new URL(url, window.location.origin).href;

      await navigator.clipboard.writeText(absoluteUrl);

      setNotice({
        success: true,
        message: "Image URL copied.",
      });
    } catch {
      setNotice({
        success: false,
        message: "Unable to copy image URL.",
      });
    }
  }

  async function downloadImage(item: MediaRecord) {
    try {
      const response = await fetch(item.url);

      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = item.filename;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setNotice({
        success: false,
        message: "Unable to download image.",
      });
    }
  }

  async function handleSave() {
    if (!selected || pending) return;

    if (selected.protected) {
      setModalError(
        "Website assets are read-only. Their alt text is managed through the relevant website content.",
      );

      return;
    }

    setPending(true);
    setModalError("");

    try {
      const result = await updateMediaAction({
        id: selected.id,
        alt,
      });

      if (!result.success) {
        setModalError(result.message);
        return;
      }

      setSelected(null);
      setNotice(result);

      router.refresh();
    } catch {
      setModalError("Unable to update image.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!deleting || deleting.protected || pending) return;

    setPending(true);
    setModalError("");

    try {
      const result = await deleteMediaAction({
        id: deleting.id,
      });

      if (!result.success) {
        setModalError(result.message);
        return;
      }

      setDeleting(null);
      setNotice(result);

      router.refresh();
    } catch {
      setModalError("Unable to verify image usage.");
    } finally {
      setPending(false);
    }
  }

  function handleUploaded(url: string) {
    setUploadValue(url);
    setFailedImages({});

    if (url) {
      setSource("uploaded");
      setFolder("all");
      setSearch("");
      setNotice({
        success: true,
        message: "Image uploaded successfully.",
      });

      router.refresh();
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* PAGE HEADER */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">
            Content Management
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#0b162c] sm:text-3xl">
            Media Library
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage existing website assets and uploaded images.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setUploadValue("");
            setUploadOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white"
        >
          <Plus size={18} />
          Upload Image
        </button>
      </header>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setSource("all");
            setFolder("all");
          }}
          className={`rounded-xl border bg-white p-4 text-left ${
            source === "all" ? "border-[#203164]" : "border-slate-200"
          }`}
        >
          <Images size={23} className="mb-3 text-[#203164]" />

          <p className="text-xs text-slate-500">Total Images</p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {media.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSource("static");
            setFolder("all");
          }}
          className={`rounded-xl border bg-white p-4 text-left ${
            source === "static" ? "border-[#203164]" : "border-slate-200"
          }`}
        >
          <FolderOpen size={23} className="mb-3 text-[#203164]" />

          <p className="text-xs text-slate-500">Website Assets</p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {staticCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSource("uploaded");
            setFolder("all");
          }}
          className={`rounded-xl border bg-white p-4 text-left ${
            source === "uploaded" ? "border-[#203164]" : "border-slate-200"
          }`}
        >
          <UploadCloud size={23} className="mb-3 text-[#203164]" />

          <p className="text-xs text-slate-500">Uploaded Assets</p>

          <p className="mt-1 text-2xl font-bold text-[#0b162c]">
            {uploadedCount}
          </p>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <HardDrive size={23} className="mb-3 text-[#203164]" />

          <p className="text-xs text-slate-500">Total Media Size</p>

          <p className="mt-1 text-xl font-bold text-[#0b162c] sm:text-2xl">
            {formatSize(totalSize)}
          </p>
        </div>
      </div>

      {/* NOTIFICATION */}

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
            notice.success
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {notice.success ? (
            <CheckCircle2 size={19} className="shrink-0" />
          ) : (
            <AlertCircle size={19} className="shrink-0" />
          )}

          <span className="flex-1">{notice.message}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* SEARCH AND FILTERS */}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[minmax(0,1fr)_160px_160px]">
        <div className="relative min-w-0">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            aria-label="Search images"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search images..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <select
          value={folder}
          aria-label="Filter by folder"
          onChange={(event) => setFolder(event.target.value)}
          className={inputClass}
        >
          <option value="all">All Folders</option>

          {folders.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={sort}
          aria-label="Sort images"
          onChange={(event) => setSort(event.target.value)}
          className={inputClass}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="largest">Largest First</option>
          <option value="smallest">Smallest First</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      <p className="text-xs font-medium text-slate-500">
        Showing {filtered.length} of {media.length} images
      </p>

      {/* MEDIA GRID */}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <Images size={40} className="mx-auto mb-4 text-slate-300" />

          <h2 className="font-semibold text-slate-700">No images found</h2>

          <p className="mt-2 text-sm text-slate-500">
            Upload an image or change your filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              {/* IMAGE PREVIEW */}

              <button
                type="button"
                onClick={() => openDetails(item)}
                aria-label={`View ${item.originalName}`}
                className="group relative block aspect-square w-full overflow-hidden bg-slate-100"
              >
                {failedImages[item.id] ? (
 <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-xs text-slate-500"><AlertCircle size={24} />Image unavailable</div>
 ) : (
 <Image
                  src={item.url}
                  alt={item.alt || item.originalName}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 50vw, 250px"
                  className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
 onLoad={event => recordDimensions(item, event.currentTarget)}
 onError={() => markFailed(item)}
                />
 )}

                <span className="absolute left-2 top-2 rounded-md bg-[#0b162c]/80 px-2 py-1 text-[9px] font-bold uppercase text-white">
                  {item.mimeType.split("/")[1]}
                </span>

                <span
                  className={`absolute bottom-2 left-2 flex items-center gap-1 rounded-md px-2 py-1 text-[9px] font-semibold text-white ${
                    item.protected ? "bg-[#203164]" : "bg-emerald-600"
                  }`}
                >
                  {item.protected ? (
                    <>
                      <ShieldCheck size={12} />
                      Protected
                    </>
                  ) : (
                    <>
                      <UploadCloud size={12} />
                      Uploaded
                    </>
                  )}
                </span>
              </button>

              {/* IMAGE INFORMATION */}

              <div className="p-3">
                <h3
                  title={item.originalName}
                  className="truncate text-xs font-bold text-[#0b162c] sm:text-sm"
                >
                  {item.originalName}
                </h3>

                <p className="mt-1 text-[10px] text-slate-500 sm:text-xs">
                  {displayDimensions(item)}
                </p>

                <p className="mt-1 text-[10px] text-slate-500 sm:text-xs">
                  {formatSize(item.size)}
                </p>

                {!item.protected && !item.alt?.trim() && (
                  <p className="mt-2 text-[10px] font-medium text-amber-600">
                    Missing alt text
                  </p>
                )}

                {/* ACTIONS */}

                <div className="mt-3 grid grid-cols-4 gap-1 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    title={item.protected ? "View image details" : "Edit image"}
                    aria-label={item.protected ? "View image details" : "Edit image"}
                    onClick={() => openDetails(item)}
                    className="flex items-center justify-center rounded-lg bg-blue-50 py-2.5 text-[#203164] hover:bg-blue-100"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    title="Copy image URL"
                    aria-label="Copy image URL"
                    onClick={() => copyUrl(item.url)}
                    className="flex items-center justify-center rounded-lg bg-slate-100 py-2.5 text-slate-600 hover:bg-slate-200"
                  >
                    <Copy size={15} />
                  </button>

                  <button
                    type="button"
                    title="Download image"
                    aria-label="Download image"
                    onClick={() => downloadImage(item)}
                    className="flex items-center justify-center rounded-lg bg-slate-100 py-2.5 text-slate-600 hover:bg-slate-200"
                  >
                    <Download size={15} />
                  </button>

                  <button
                    type="button"
                    disabled={item.protected}
                    title={
                      item.protected
                        ? "Protected website asset"
                        : "Check image deletion"
                    }
                    aria-label={
                      item.protected
                        ? "Protected website asset"
                        : "Check image deletion"
                    }
                    onClick={() => openDelete(item)}
                    className="flex items-center justify-center rounded-lg bg-red-50 py-2.5 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    {item.protected ? (
                      <ShieldCheck size={15} />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* UPLOAD MODAL */}

      {uploadOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Upload image"
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <header className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0b162c]">Upload Image</h2>

              <button
                type="button"
                aria-label="Close upload"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
                className="rounded-lg p-2 hover:bg-slate-100 disabled:opacity-40"
              >
                <X size={21} />
              </button>
            </header>

            <ImageUploader
              value={uploadValue}
              onChange={handleUploaded}
              label="Select Image"
              onBusyChange={setUploading}
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                setUploadOpen(false);
                router.refresh();
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#203164] py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {uploading && <LoaderCircle size={17} className="animate-spin" />}

              {uploading ? "Uploading..." : "Done"}
            </button>
          </section>
        </div>
      )}

      {/* IMAGE DETAILS MODAL */}

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Image details"
            className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex shrink-0 items-center justify-between border-b border-slate-200 p-5">
              <h2 className="text-lg font-bold text-[#0b162c]">
                Image Details
              </h2>

              <button
                type="button"
                aria-label="Close details"
                disabled={pending}
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                  {failedImages[selected.id] ? (
 <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-xs text-slate-500"><AlertCircle size={24} />Image unavailable</div>
 ) : (
 <Image
                    src={selected.url}
                    alt={selected.alt || selected.originalName}
                    fill
                    unoptimized
                    sizes="400px"
                    className="object-contain p-3"
 onLoad={event => recordDimensions(selected, event.currentTarget)}
 onError={() => markFailed(selected)}
                  />
 )}
                </div>

                <div className="min-w-0 space-y-4">
                  <div>
                    <p className="text-xs text-slate-500">Original Filename</p>

                    <p className="mt-1 break-all text-sm font-semibold text-[#0b162c]">
                      {selected.originalName}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                    <div>
                      <p className="text-xs text-slate-500">File Size</p>

                      <p className="mt-1 text-sm font-semibold">
                        {formatSize(selected.size)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Dimensions</p>

                      <p className="mt-1 text-sm font-semibold">
                        {displayDimensions(selected)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Format</p>

                      <p className="mt-1 text-sm font-semibold">
                        {selected.mimeType}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Folder</p>

                      <p className="mt-1 break-all text-sm font-semibold">
                        {selected.folder || "General"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="media-alt"
                      className="mb-2 block text-xs font-semibold text-slate-600"
                    >
                      Image Alt Text
                    </label>

                    <textarea
                      id="media-alt"
                      rows={3}
                      maxLength={191}
                      disabled={pending || selected.protected}
                      value={alt}
                      onChange={(event) => setAlt(event.target.value)}
                      placeholder="Describe the image..."
                      className={inputClass}
                    />

                    <p className="mt-1 text-xs text-slate-400">
                      {selected.protected ? "Protected asset — alt text is managed in website content." : `${alt.length}/191 characters`}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="media-url"
                      className="mb-2 block text-xs font-semibold text-slate-600"
                    >
                      Image URL
                    </label>

                    <input
                      id="media-url"
                      readOnly
                      value={selected.url}
                      className={`${inputClass} bg-slate-50`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => copyUrl(selected.url)}
                      className="flex items-center justify-center gap-2 rounded-lg bg-slate-100 py-3 text-xs font-semibold text-slate-600"
                    >
                      <Copy size={15} />
                      Copy URL
                    </button>

                    <a
                      href={selected.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 rounded-lg bg-slate-100 py-3 text-xs font-semibold text-slate-600"
                    >
                      <ExternalLink size={15} />
                      Open Image
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <footer className="shrink-0 border-t border-slate-200 p-4">
              {modalError && (
                <p
                  role="alert"
                  className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {modalError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setSelected(null)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={pending || selected.protected}
                  onClick={handleSave}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#203164] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {pending ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}

                  {pending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      {/* DELETION PROTECTION MODAL */}

      {deleting && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Check image deletion"
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={24} />
            </div>

            <h2 className="text-lg font-bold text-[#0b162c]">
              Check Image Deletion
            </h2>

            <p className="mt-3 break-words text-sm leading-relaxed text-slate-500">
              Check whether <strong>{deleting.originalName}</strong> is being
              used on the website.
            </p>

            <div className="relative mt-4 aspect-video overflow-hidden rounded-xl bg-slate-100">
              {failedImages[deleting.id] ? (
 <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-xs text-slate-500"><AlertCircle size={24} />Image unavailable</div>
 ) : (
 <Image
                src={deleting.url}
                alt={deleting.alt || deleting.originalName}
                fill
                unoptimized
                sizes="400px"
                className="object-contain p-2"
 onLoad={event => recordDimensions(deleting, event.currentTarget)}
 onError={() => markFailed(deleting)}
              />
 )}
            </div>

            {modalError && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-amber-50 p-3 text-sm leading-relaxed text-amber-800"
              >
                {modalError}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-slate-200 py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={pending}
                onClick={handleDelete}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {pending && <LoaderCircle size={16} className="animate-spin" />}

                {pending ? "Checking..." : "Check Usage"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
