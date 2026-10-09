import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Filter,
  GitBranch,
  Search,
  TriangleAlert,
} from "lucide-react";
import {
  Confidence,
  DocumentSelect,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  StatusPill,
} from "@/components/data-ui";
import {
  fieldsFilenameForDeal,
  getFieldsDocument,
  listDeals,
} from "@/lib/remic-api";

function labelize(field: string) {
  return field
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function displayValue(value: unknown) {
  if (value === null || value === undefined) return "No sample value";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}

export default function Mappings() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "mapped" | "review">("all");
  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState("");
  const selectedDeal = useMemo(() => {
    if (!deals.length) return undefined;
    return deals.find((deal) => deal.deal_id === dealId) ?? deals[0];
  }, [dealId, deals]);

  const fieldsFilename = selectedDeal
    ? fieldsFilenameForDeal(selectedDeal)
    : "";

  const fieldsQuery = useQuery({
    queryKey: ["fields-doc", fieldsFilename],
    queryFn: () => getFieldsDocument(fieldsFilename),
    enabled: Boolean(fieldsFilename),
  });

  const mappings = useMemo(() => {
    const fields = fieldsQuery.data?.fields ?? {};
    return Object.entries(fields).map(([field, raw]) => {
      const confidence = raw.confidence ?? 0;
      const mapped = confidence >= 0.75 && raw.value != null;
      return {
        id: field,
        sourceField: labelize(field),
        targetField: field,
        sampleValue: displayValue(raw.value),
        confidence,
        status: mapped ? "mapped" : "review",
        quality: mapped ? "Validated" : "Needs review",
        source: raw.label_matched ?? raw.section_hints?.[0] ?? raw.method ?? "Extraction",
      };
    });
  }, [fieldsQuery.data]);

  const filtered = useMemo(() => {
    return mappings.filter((mapping) => {
      const matchesStatus =
        status === "all" ||
        (status === "mapped" && mapping.status === "mapped") ||
        (status === "review" && mapping.status === "review");
      const haystack =
        `${mapping.sourceField} ${mapping.targetField} ${mapping.sampleValue}`.toLowerCase();
      return (
        matchesStatus &&
        (!search || haystack.includes(search.toLowerCase()))
      );
    });
  }, [mappings, search, status]);

  const counts = useMemo(
    () => ({
      all: mappings.length,
      mapped: mappings.filter((item) => item.status === "mapped").length,
      review: mappings.filter((item) => item.status === "review").length,
    }),
    [mappings],
  );

  const dealOptions = deals.map((deal) => ({
    id: deal.deal_id,
    label: `${deal.deal_name ?? deal.deal_id} (${fieldsFilenameForDeal(deal)})`,
  }));

  if (dealsQuery.isLoading) return <LoadingBlock rows={6} />;
  if (dealsQuery.isError) {
    return (
      <ErrorBlock
        message={
          dealsQuery.error instanceof Error
            ? dealsQuery.error.message
            : undefined
        }
        onRetry={() => void dealsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 animate-rise-in sm:flex-row sm:items-end">
        {dealOptions.length ? (
          <DocumentSelect
            value={selectedDeal?.deal_id ?? ""}
            options={dealOptions}
            onChange={setDealId}
            testId="select-mapping-document"
          />
        ) : null}
      </section>

      {selectedDeal && (
        <section className="rounded-md border border-accent/20 bg-accent/5 px-4 py-3 text-[11px] animate-rise-in stagger-1">
          <span className="font-semibold text-primary">{fieldsFilename}</span>
          <span className="mx-2 text-muted-foreground">·</span>
          <span className="text-muted-foreground">
            {selectedDeal.issuer_name ?? "Issuer n/a"} ·{" "}
            {selectedDeal.deal_size ?? "size n/a"} · {counts.all} fields
          </span>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          {
            key: "all" as const,
            label: "All mappings",
            icon: GitBranch,
            tone: "text-primary",
          },
          {
            key: "mapped" as const,
            label: "Quality pass",
            icon: CheckCircle2,
            tone: "text-[#197a67]",
          },
          {
            key: "review" as const,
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
              {counts[key]}
            </span>
          </button>
        ))}
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold">Field name and value review</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Loaded from /api/files/json/{fieldsFilename || "…"}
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
        {fieldsQuery.isLoading ? (
          <div className="p-4">
            <LoadingBlock rows={7} />
          </div>
        ) : fieldsQuery.isError ? (
          <div className="p-4">
            <ErrorBlock
              message={
                fieldsQuery.error instanceof Error
                  ? fieldsQuery.error.message
                  : undefined
              }
              onRetry={() => void fieldsQuery.refetch()}
            />
          </div>
        ) : filtered.length === 0 ? (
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
                {filtered.map((mapping) => (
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
                        {mapping.targetField}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Normalized field
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed">
                        {mapping.sampleValue}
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
