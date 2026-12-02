
"use client";

import { useRef, useState } from "react";
import Image from "next/image";

import {
  UploadCloud,
  ImagePlus,
  LoaderCircle,
  Trash2,
  Info,
  RefreshCw,
} from "lucide-react";

interface Props {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}

export default function ImageUploader({
  value,
  onChange,
  label = "Product Image",
  required = false,
  disabled = false,
  onBusyChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    if (!file || disabled || busyRef.current) return;

    setError("");

    if (
      !["image/jpeg", "image/png", "image/webp"]
        .includes(file.type)
    ) {
      setError("Only JPG, PNG and WebP are supported.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Maximum image size is 5 MB.");
      return;
    }

    busyRef.current = true;
    setUploading(true);
    onBusyChange?.(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "/api/admin/media/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      if (response.status === 401) {
        window.location.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Image upload failed."
        );
      }

      onChange(result.url);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Image upload failed."
      );
    } finally {
      busyRef.current = false;
      setUploading(false);
      onBusyChange?.(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold text-slate-600">
        {label} {required && "*"}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled || uploading}
        onChange={(event) =>
          void upload(event.target.files?.[0])
        }
      />

      {value ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="relative mx-auto aspect-square w-full max-w-48 overflow-hidden rounded-xl bg-white">
            <Image
              src={value}
              alt={label}
              fill
              sizes="192px"
              unoptimized
              className="object-contain"
            />
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => inputRef.current?.click()}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#203164] disabled:opacity-50"
            >
              {uploading ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <RefreshCw size={16} />
              )}

              {uploading ? "Uploading..." : "Replace Image"}
            </button>

            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => onChange("")}
              className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600 disabled:opacity-50"
            >
              <Trash2 size={16} />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void upload(event.dataTransfer.files[0]);
          }}
          className={`flex min-h-44 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition
            ${dragging
              ? "border-[#203164] bg-blue-50"
              : "border-slate-300 bg-slate-50 hover:border-[#203164]"}
            disabled:opacity-60`}
        >
          {uploading ? (
            <LoaderCircle
              size={34}
              className="animate-spin text-[#203164]"
            />
          ) : (
            <UploadCloud
              size={34}
              className="text-[#203164]"
            />
          )}

          <span className="text-sm font-semibold text-[#203164]">
            {uploading
              ? "Optimizing & uploading..."
              : "Click to upload or drag and drop"}
          </span>

          <span className="text-xs text-slate-500">
            JPG, PNG or WebP — Maximum 5 MB
          </span>

          {!uploading && (
            <span className="flex items-center gap-2 rounded-lg bg-[#203164] px-4 py-2 text-xs font-semibold text-white">
              <ImagePlus size={16} />
              Choose Image
            </span>
          )}
        </button>
      )}

      <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3">
        <Info
          size={17}
          className="mt-0.5 shrink-0 text-blue-600"
        />

        <div>
          <p className="text-xs font-bold text-blue-800">
            Recommended: 800 × 800 px (1:1)
          </p>

          <p className="mt-1 text-[11px] leading-relaxed text-blue-700">
            Use a clear product image with a white background.
            Images are automatically converted to WebP without
            stretching or cropping the product.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
