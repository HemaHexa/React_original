import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Filter,
  GitBranch,
  Search,
  TriangleAlert,
} from "lucide-react";
import { useGetMappings } from "@workspace/api-client-react";
import {
  Confidence,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  StatusPill,
} from "@/components/data-ui";

export default function Mappings() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const mappingsQuery = useGetMappings({
    search: search || undefined,
    status: status === "all" ? undefined : status,
  });
  const mappings = mappingsQuery.data ?? [];
  const counts = useMemo(
    () => ({
      all: mappings.length,
      mapped: mappings.filter(
        (item) =>
          item.status.toLowerCase().includes("mapped") ||
          item.status.toLowerCase() === "pass",
      ).length,
      unmapped: mappings.filter(
        (item) =>
          item.status.toLowerCase().includes("unmapped") ||
          item.status.toLowerCase().includes("pending"),
      ).length,
    }),
    [mappings],
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 animate-rise-in sm:flex-row sm:items-end">
        <div>
          <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">
            Field mappings
          </h2>
          <p className="mt-1 max-w-xl text-[13px] text-muted-foreground">
            Review each extracted field name alongside the value that will enter
            the normalized schema.
          </p>
        </div>
        
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          {
            key: "all",
            label: "All mappings",
            icon: GitBranch,
            tone: "text-primary",
          },
          {
            key: "mapped",
            label: "Quality pass",
            icon: CheckCircle2,
            tone: "text-[#197a67]",
          },
          {
            key: "unmapped",
            label: "Needs review",
            icon: TriangleAlert,
            tone: "text-destructive",
          },
        ].map(({ key, label, icon: Icon, tone }) => (
          <button
            type="button"
            onClick={() => setStatus(key)}
            key={key}
            data-testid={`button-mapping-filter-${key}`}
            className={`flex items-center justify-between rounded-lg border p-4 text-left ${status === key ? "border-accent bg-accent/5" : "border-border bg-card hover:bg-muted/35"}`}
          >
            <span className="flex items-center gap-2 text-[12px] font-medium">
              <Icon size={16} className={tone} />
              {label}
            </span>
            <span className={`display text-2xl font-semibold ${tone}`}>
              {counts[key as keyof typeof counts]}
            </span>
          </button>
        ))}
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold">Field name and value review</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Field names stay on the left; extracted values, source context,
              and mapping quality stay on the right.
            </p>
          </div>
          <div className="flex gap-2">
            <label className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                data-testid="input-mapping-search"
                className="h-9 w-[220px] rounded-md border border-border bg-background pl-8 pr-3 text-[11px] outline-none focus:border-accent"
                placeholder="Search fields or values..."
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("all");
              }}
              data-testid="button-clear-mapping-filters"
              className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted-foreground hover:bg-muted"
            >
              <Filter size={14} />
            </button>
          </div>
        </div>
        {mappingsQuery.isLoading ? (
          <div className="p-4">
            <LoadingBlock rows={7} />
          </div>
        ) : mappingsQuery.isError ? (
          <div className="p-4">
            <ErrorBlock onRetry={() => void mappingsQuery.refetch()} />
          </div>
        ) : mappings.length === 0 ? (
          <div className="p-4">
            <EmptyBlock
              title="No mappings found"
              detail="The current filter has no source fields to review."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead className="bg-muted/35 text-[10px] uppercase tracking-[.12em] text-muted-foreground">
                <tr>
                  <th className="w-[36%] border-b border-border px-5 py-3 font-semibold">
                    Field name
                  </th>
                  <th className="border-b border-border px-5 py-3 font-semibold">
                    Field value
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {mappings.map((mapping) => (
                  <tr
                    key={mapping.id}
                    className="transition-colors hover:bg-muted/25"
                    data-testid={`row-mapping-${mapping.id}`}
                  >
                    <td className="px-5 py-4 align-top">
                      <p className="mono break-all text-[12px] font-medium">
                        {mapping.sourceField}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Source field
                      </p>
                      <p className="mt-3 mono break-all text-[11px] text-primary">
                        {mapping.targetField ?? "Not normalized"}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Normalized field
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed">
                        {mapping.sampleValue ?? "No sample value"}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <StatusPill status={mapping.status} />
                        <Confidence value={mapping.confidence} />
                        <span className="text-[10px] text-muted-foreground">
                          {mapping.quality}
                        </span>
                      </div>
                      <p className="mt-2 text-[10px] text-muted-foreground">
                        {mapping.source}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
