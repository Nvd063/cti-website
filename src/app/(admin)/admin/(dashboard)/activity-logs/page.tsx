import { Suspense } from "react";

import ActivityLogsManager from "@/components/admin/activity-logs/ActivityLogsManager";

import { getActivityLogs } from "@/services/admin/activity-logs.service";

export const instant = false;

type SearchParams = Promise<
  Record<
    string,
    string | string[] | undefined
  >
>;

function getParam(
  value: string | string[] | undefined
): string {
  return typeof value === "string"
    ? value
    : "";
}

async function ActivityLogsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  const filters = {
    search: getParam(params.search),
    action: getParam(params.action),
    entity: getParam(params.entity),
  };

  const page =
    Number(getParam(params.page)) || 1;

  const data = await getActivityLogs({
    ...filters,
    page,
  });

  return (
    <ActivityLogsManager
      key={JSON.stringify(filters)}
      data={data}
      filters={filters}
    />
  );
}

export default function ActivityLogsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5 animate-pulse">
          <div className="h-12 w-56 rounded-xl bg-slate-200" />

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="h-32 rounded-2xl bg-white"
                />
              )
            )}
          </div>

          <div className="h-20 rounded-2xl bg-white" />

          <div className="h-96 rounded-2xl bg-white" />
        </div>
      }
    >
      <ActivityLogsContent
        searchParams={searchParams}
      />
    </Suspense>
  );
}