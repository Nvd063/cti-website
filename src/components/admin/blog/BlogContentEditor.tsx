
"use client";

import { useState } from "react";

import {
  Heading,
  AlignLeft,
  List,
  Quote,
  ImageIcon,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
} from "lucide-react";

import ImageUploader from "@/components/admin/media/ImageUploader";

import type {
  BlogContentInput,
} from "@/lib/validations/blog";

interface Props {
  value: BlogContentInput[];
  onChange: (value: BlogContentInput[]) => void;
  disabled?: boolean;
  onBusyChange: (busy: boolean) => void;
}

const blockTypes = [
  {
    type: "heading",
    label: "Heading",
    icon: Heading,
  },
  {
    type: "paragraph",
    label: "Paragraph",
    icon: AlignLeft,
  },
  {
    type: "list",
    label: "List",
    icon: List,
  },
  {
    type: "quote",
    label: "Quote",
    icon: Quote,
  },
  {
    type: "image",
    label: "Image",
    icon: ImageIcon,
  },
] as const;

const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none focus:border-[#203164]";

export default function BlogContentEditor({
  value,
  onChange,
  disabled = false,
  onBusyChange,
}: Props) {
  const [uploadingIds, setUploadingIds] =
    useState<string[]>([]);

  const locked =
    disabled || uploadingIds.length > 0;

  function addBlock(
    type: BlogContentInput["type"]
  ) {
    const block: BlogContentInput = {
      id: crypto.randomUUID(),
      type,
      ...(type === "list"
        ? { items: [""] }
        : type === "image"
          ? { image: "", imageAlt: "" }
          : { text: "" }),
    };

    onChange([...value, block]);
  }

  function updateBlock(
    id: string,
    changes: Partial<BlogContentInput>
  ) {
    onChange(
      value.map((block) =>
        block.id === id
          ? { ...block, ...changes }
          : block
      )
    );
  }

  function removeBlock(id: string) {
    onChange(
      value.filter((block) => block.id !== id)
    );
  }

  function moveBlock(
    index: number,
    direction: -1 | 1
  ) {
    const next = index + direction;

    if (next < 0 || next >= value.length) return;

    const updated = [...value];

    [updated[index], updated[next]] = [
      updated[next],
      updated[index],
    ];

    onChange(updated);
  }

  function handleUpload(
    id: string,
    busy: boolean
  ) {
    const next = busy
      ? [...new Set([...uploadingIds, id])]
      : uploadingIds.filter((item) => item !== id);

    setUploadingIds(next);
    onBusyChange(next.length > 0);
  }

  return (
    <div className="space-y-4">
      {value.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <AlignLeft
            size={28}
            className="mx-auto mb-3 text-slate-400"
          />

          <p className="text-sm font-medium text-slate-600">
            Start writing your blog post.
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Add a heading, paragraph or image below.
          </p>
        </div>
      )}

      {value.map((block, index) => {
        const config = blockTypes.find(
          (item) => item.type === block.type
        );

        const Icon = config?.icon ?? AlignLeft;

        return (
          <section
            key={block.id}
            className="overflow-hidden rounded-xl border border-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <Icon
                  size={16}
                  className="text-[#203164]"
                />

                <span className="text-xs font-bold text-[#203164]">
                  {index + 1}. {config?.label}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Move block up"
                  disabled={locked || index === 0}
                  onClick={() => moveBlock(index, -1)}
                  className="rounded-md p-2 hover:bg-slate-200 disabled:opacity-30"
                >
                  <ArrowUp size={15} />
                </button>

                <button
                  type="button"
                  aria-label="Move block down"
                  disabled={
                    locked ||
                    index === value.length - 1
                  }
                  onClick={() => moveBlock(index, 1)}
                  className="rounded-md p-2 hover:bg-slate-200 disabled:opacity-30"
                >
                  <ArrowDown size={15} />
                </button>

                <button
                  type="button"
                  aria-label="Remove content block"
                  disabled={locked}
                  onClick={() => removeBlock(block.id)}
                  className="rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-30"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <div className="space-y-3 p-3 sm:p-4">
              {block.type === "heading" && (
                <input
                  value={block.text ?? ""}
                  disabled={locked}
                  placeholder="Enter section heading"
                  onChange={(event) =>
                    updateBlock(block.id, {
                      text: event.target.value,
                    })
                  }
                  className={`${inputClass} font-semibold`}
                />
              )}

              {(block.type === "paragraph" ||
                block.type === "quote") && (
                <textarea
                  rows={block.type === "quote" ? 3 : 5}
                  value={block.text ?? ""}
                  disabled={locked}
                  placeholder={
                    block.type === "quote"
                      ? "Enter quotation"
                      : "Write your paragraph..."
                  }
                  onChange={(event) =>
                    updateBlock(block.id, {
                      text: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              )}

              {block.type === "list" && (
                <>
                  <textarea
                    rows={5}
                    value={(block.items ?? []).join("\n")}
                    disabled={locked}
                    placeholder="Enter one list item per line"
                    onChange={(event) =>
                      updateBlock(block.id, {
                        items:
                          event.target.value.split("\n"),
                      })
                    }
                    className={inputClass}
                  />

                  <p className="text-xs text-slate-500">
                    Each line becomes a separate bullet point.
                  </p>
                </>
              )}

              {block.type === "image" && (
                <>
                  <ImageUploader
                    value={block.image ?? ""}
                    label="Content Image"
                    disabled={
                      disabled ||
                      (
                        locked &&
                        !uploadingIds.includes(block.id)
                      )
                    }
                    onChange={(image) =>
                      updateBlock(block.id, { image })
                    }
                    onBusyChange={(busy) =>
                      handleUpload(block.id, busy)
                    }
                  />

                  <input
                    value={block.imageAlt ?? ""}
                    disabled={locked}
                    maxLength={191}
                    placeholder="Image alternative text"
                    onChange={(event) =>
                      updateBlock(block.id, {
                        imageAlt: event.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </>
              )}
            </div>
          </section>
        );
      })}

      <div className="rounded-xl border border-dashed border-slate-300 p-3">
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-600">
          <Plus size={16} />
          Add Content Block
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {blockTypes.map((item) => (
            <button
              key={item.type}
              type="button"
              disabled={locked || value.length >= 150}
              onClick={() => addBlock(item.type)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-3 text-xs font-semibold text-[#203164] hover:border-[#203164] hover:bg-blue-50 disabled:opacity-40"
            >
              <item.icon size={16} />
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
