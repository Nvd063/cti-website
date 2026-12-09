import { Suspense } from "react";

import { requireAdmin } from "@/lib/permissions";
import { getAdminMedia } from "@/services/admin/media.service";

import MediaManager from "@/components/admin/media/MediaManager";

export const instant = false;

async function MediaContent() {
  await requireAdmin();

  const media = await getAdminMedia();

  return <MediaManager media={media} />;
}

export default function MediaPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading media library...
        </div>
      }
    >
      <MediaContent />
    </Suspense>
  );
}