import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Filter, Search } from "lucide-react";
import * as XLSX from "xlsx";
import {
  DocumentSelect,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/components/data-ui";
import {
  fieldsFilenameForDeal,
  getFieldsDocument,
  listDeals,
  type RemicDeal,
  type RemicFieldValue,
  type RemicFieldsDocument,
} from "@/lib/remic-api";

type FieldItem = {
  id: string;
  key: string;
  label: string;
  value: unknown;
  display: string;
  source: string;
  category: string;
};

type ClassProfile = {
  name: string;
  attributes: Array<{
    key: string;
    label: string;
    value: unknown;
    display: string;
  }>;
};

type WalRow = Record<string, unknown>;

type MappingGroups = {
  classes: ClassProfile[];
  walRows: WalRow[];
  sections: Array<{
    id: string;
    title: string;
    fields: FieldItem[];
  }>;
};

type ViewId = "classes" | "wal" | string;

const CLASS_FIELD_KEYS = new Set([
  "remic_class",
  "original_balance",
  "principal_type",
  "class_coupon",
  "interest_type",
  "cusip_number",
  "final_payment_date",
  "group",
  "coupon_formula",
  "minimum_rate",
  "maximum_rate",
  "initial_interest_rate",
  "reference_index",
  "coupon_formula_notes",
  "class_coupon_based_on_sofr",
]);

const CLASS_TABLE_COLUMNS = [
  { key: "original_balance", label: "Original balance" },
  { key: "principal_type", label: "Principal" },
  { key: "class_coupon", label: "Coupon" },
  { key: "interest_type", label: "Interest" },
  { key: "cusip_number", label: "CUSIP" },
  { key: "final_payment_date", label: "Final payment" },
  { key: "group", label: "Group" },
] as const;

function labelize(field: string) {
  return field
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function displayValue(value: unknown) {
  if (value === null || value === undefined) return "No sample value";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value, null, 2);
}

function shortDisplay(value: unknown) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value || "—";
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "Structured value";
}

function inferCategory(field: string, raw: RemicFieldValue) {
  if (
    field.includes("risk") ||
    field.includes("mortgage") ||
    field.includes("underlying") ||
    field.includes("assumed") ||
    field.includes("term") ||
    field.includes("asset") ||
    field.includes("wac") ||
    field.includes("wam") ||
    field.includes("loan")
  ) {
    return "Collateral";
  }
  if (
    field.includes("payment") ||
    field.includes("coupon") ||
    field.includes("interest") ||
    field.includes("prepayment") ||
    field.includes("weighted") ||
    field.includes("factor") ||
    field.includes("accrual") ||
    field.includes("yield") ||
    field.includes("pac") ||
    field.includes("sequential") ||
    field.includes("support") ||
    field.includes("pass_through")
  ) {
    return "Payment & structure";
  }
  if (
    field.includes("trust") ||
    field.includes("denomination") ||
    field.includes("book") ||
    field.includes("underwriter") ||
    field.includes("guaranty") ||
    field.includes("issuer") ||
    field.includes("series") ||
    field.includes("deal") ||
    field.includes("closing") ||
    field.includes("issue") ||
    field.includes("offering") ||
    field.includes("document") ||
    field.includes("unique") ||
    field.includes("record")
  ) {
    return "Transaction";
  }
  return raw.section_hints?.[0]?.includes("Cover")
    ? "Transaction"
    : "Document terms";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isClassKeyedMap(
  value: unknown,
  classNames: string[],
): value is Record<string, unknown> {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  if (!keys.length) return false;
  if (classNames.length) {
    const overlap = keys.filter((key) => classNames.includes(key)).length;
    return overlap >= Math.min(2, classNames.length, keys.length);
  }
  return keys.every((key) => /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(key));
}

function extractClassNames(fields: RemicFieldsDocument["fields"]) {
  const remic = fields.remic_class?.value;
  if (Array.isArray(remic)) {
    return remic.map((item) => String(item)).filter(Boolean);
  }
  const names = new Set<string>();
  for (const [key, raw] of Object.entries(fields)) {
    if (!CLASS_FIELD_KEYS.has(key)) continue;
    if (isPlainObject(raw.value)) {
      Object.keys(raw.value).forEach((name) => names.add(name));
    }
  }
  return Array.from(names);
}

function buildGroups(doc?: RemicFieldsDocument): MappingGroups {
  const fields = doc?.fields ?? {};
  const classNames = extractClassNames(fields);
  const classFieldKeys = new Set<string>(["remic_class"]);

  const classProfiles: ClassProfile[] = classNames.map((name) => {
    const attributes: ClassProfile["attributes"] = [];
    for (const [key, raw] of Object.entries(fields)) {
      if (!CLASS_FIELD_KEYS.has(key) || key === "remic_class") continue;
      if (!isPlainObject(raw.value)) continue;
      if (!isClassKeyedMap(raw.value, classNames) && !(name in raw.value)) {
        continue;
      }
      classFieldKeys.add(key);
      if (!(name in raw.value)) continue;
      attributes.push({
        key,
        label: labelize(key),
        value: raw.value[name],
        display: shortDisplay(raw.value[name]),
      });
    }
    return { name, attributes };
  });

  const walRaw = fields.weighted_average_life;
  const walRows = Array.isArray(walRaw?.value)
    ? (walRaw.value as WalRow[])
    : [];

  const tableKeys = new Set([
    "additional_table_fields",
    "denominations_of_certificates",
    "risk_factors",
    "weighted_average_life",
  ]);

  const leftover: FieldItem[] = [];
  for (const [key, raw] of Object.entries(fields)) {
    if (classFieldKeys.has(key)) continue;
    if (key === "weighted_average_life") continue;
    if (isClassKeyedMap(raw.value, classNames)) {
      classFieldKeys.add(key);
      continue;
    }
    leftover.push({
      id: key,
      key,
      label: labelize(key),
      value: raw.value,
      display: displayValue(raw.value),
      source:
        raw.label_matched ??
        raw.section_hints?.[0] ??
        raw.method ??
        "Extraction",
      category: tableKeys.has(key)
        ? "Tables & lists"
        : inferCategory(key, raw),
    });
  }

  const sectionOrder = [
    "Transaction",
    "Payment & structure",
    "Collateral",
    "Document terms",
    "Tables & lists",
  ];
  const byCategory = new Map<string, FieldItem[]>();
  leftover.forEach((field) => {
    const list = byCategory.get(field.category) ?? [];
    list.push(field);
    byCategory.set(field.category, list);
  });

  const sections = sectionOrder
    .filter((title) => (byCategory.get(title)?.length ?? 0) > 0)
    .map((title) => ({
      id: title.toLowerCase().replace(/\s+/g, "-"),
      title,
      fields: byCategory.get(title) ?? [],
    }));

  for (const [title, items] of byCategory) {
    if (sectionOrder.includes(title)) continue;
    sections.push({
      id: title.toLowerCase().replace(/\s+/g, "-"),
      title,
      fields: items,
    });
  }

  return {
    classes: classProfiles,
    walRows,
    sections,
  };
}

function matchesSearch(haystack: string, search: string) {
  return !search || haystack.toLowerCase().includes(search.toLowerCase());
}

function attrForClass(profile: ClassProfile, key: string) {
  return profile.attributes.find((item) => item.key === key);
}

function walColumns(rows: WalRow[]) {
  const preferred = [
    "classes",
    "group",
    "psa_0pct",
    "psa_75pct",
    "psa_90pct",
    "psa_150pct",
    "psa_175pct",
    "psa_235pct",
    "psa_300pct",
    "psa_450pct",
  ];
  const keys = new Set<string>();
  rows.forEach((row) => Object.keys(row).forEach((key) => keys.add(key)));
  const ordered = preferred.filter((key) => keys.has(key));
  preferred.forEach((key) => keys.delete(key));
  return [...ordered, ...Array.from(keys)];
}

function excelCellValue(value: unknown): string | number | boolean {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  return JSON.stringify(value);
}

function sanitizeSheetName(name: string, used: Set<string>) {
  const cleaned = name.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Sheet";
  let candidate = cleaned;
  let index = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` (${index})`;
    candidate = `${cleaned.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
    index += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function exportMappingsWorkbook(deal: RemicDeal, groups: MappingGroups) {
  const workbook = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  if (groups.classes.length) {
    const columns = CLASS_TABLE_COLUMNS.filter((column) =>
      groups.classes.some((profile) => attrForClass(profile, column.key)),
    );
    const rows = groups.classes.map((profile) => {
      const row: Record<string, string | number | boolean> = {
        Class: profile.name,
      };
      columns.forEach((column) => {
        row[column.label] = excelCellValue(
          attrForClass(profile, column.key)?.value,
        );
      });
      return row;
    });
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(
      workbook,
      sheet,
      sanitizeSheetName("Classes", usedNames),
    );
  }

  if (groups.walRows.length) {
    const columns = walColumns(groups.walRows);
    const rows = groups.walRows.map((row) => {
      const mapped: Record<string, string | number | boolean> = {};
      columns.forEach((column) => {
        mapped[labelize(column.replace(/^psa_/, "PSA "))] = excelCellValue(
          row[column],
        );
      });
      return mapped;
    });
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(
      workbook,
      sheet,
      sanitizeSheetName("Weighted average life", usedNames),
    );
  }

  groups.sections.forEach((section) => {
    if (!section.fields.length) return;
    const rows = section.fields.map((field) => ({
      Field: field.label,
      Key: field.key,
      Value: excelCellValue(field.value),
      Source: field.source,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(
      workbook,
      sheet,
      sanitizeSheetName(section.title, usedNames),
    );
  });

  if (!workbook.SheetNames.length) {
    const sheet = XLSX.utils.aoa_to_sheet([["No mapping data available"]]);
    XLSX.utils.book_append_sheet(workbook, sheet, "Mappings");
  }

  const stem = (deal.deal_name ?? deal.deal_id)
    .replace(/[^\w.-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  XLSX.writeFile(workbook, `${stem || "mappings"}-field-mappings.xlsx`);
}

function Bubble({
  label,
  active,
  onClick,
  testId,
  detail,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  testId?: string;
  detail?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      title={detail}
      className={`max-w-full shrink-0 rounded-md border px-3 py-1.5 text-left transition-colors ${
        active
          ? "border-accent bg-accent/10 text-primary"
          : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
      }`}
    >
      <span className="block truncate text-[12px] font-medium">{label}</span>
      {detail ? (
        <span className="mt-0.5 block truncate text-[10px] opacity-70">
          {detail}
        </span>
      ) : null}
    </button>
  );
}

function ScalarFieldRows({ fields }: { fields: FieldItem[] }) {
  return (
    <div className="divide-y divide-border">
      {fields.map((field) => (
        <div
          key={field.id}
          className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(180px,32%)_1fr]"
          data-testid={`row-mapping-${field.id}`}
        >
          <div className="min-w-0">
            <p className="text-[12px] font-medium">{field.label}</p>
            <p className="mt-1 mono break-all text-[10px] text-muted-foreground">
              {field.key}
            </p>
          </div>
          <div className="min-w-0">
            {Array.isArray(field.value) &&
            field.value.every((item) => typeof item === "string") ? (
              <div className="flex flex-wrap gap-1.5">
                {(field.value as string[]).map((item) => (
                  <span
                    key={item}
                    className="rounded-md border border-border bg-muted/40 px-2 py-1 mono text-[11px]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            ) : Array.isArray(field.value) &&
              field.value.every(isPlainObject) ? (
              <div className="space-y-2">
                {(field.value as Record<string, unknown>[]).map((row, index) => (
                  <div
                    key={index}
                    className="rounded-md border border-border bg-muted/20 px-3 py-2"
                  >
                    {Object.entries(row).map(([k, v]) => (
                      <p key={k} className="text-[11px] leading-relaxed">
                        <span className="font-medium text-muted-foreground">
                          {labelize(k)}:
                        </span>{" "}
                        <span className="whitespace-pre-wrap break-words">
                          {shortDisplay(v)}
                        </span>
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed">
                {field.display}
              </p>
            )}
            <p className="mt-2 text-[10px] text-muted-foreground">
              {field.source}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Mappings() {
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState<ViewId>("classes");
  const [dealId, setDealId] = useState("");

  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const deals = dealsQuery.data ?? [];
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

  const groups = useMemo(
    () => buildGroups(fieldsQuery.data),
    [fieldsQuery.data],
  );

  const viewOptions = useMemo(() => {
    const options: Array<{ id: ViewId; label: string; count: number }> = [];
    if (groups.classes.length) {
      options.push({
        id: "classes",
        label: "Classes",
        count: groups.classes.length,
      });
    }
    if (groups.walRows.length) {
      options.push({
        id: "wal",
        label: "Weighted average life",
        count: groups.walRows.length,
      });
    }
    groups.sections.forEach((section) => {
      options.push({
        id: section.id,
        label: section.title,
        count: section.fields.length,
      });
    });
    return options;
  }, [groups]);

  useEffect(() => {
    if (!viewOptions.length) return;
    if (!viewOptions.some((option) => option.id === activeView)) {
      setActiveView(viewOptions[0].id);
    }
  }, [activeView, viewOptions]);

  useEffect(() => {
    setActiveView("classes");
    setSearch("");
  }, [selectedDeal?.deal_id]);

  const filteredClasses = useMemo(() => {
    return groups.classes.filter((profile) => {
      const haystack = [
        profile.name,
        ...profile.attributes.map(
          (attr) => `${attr.label} ${attr.display} ${attr.key}`,
        ),
      ].join(" ");
      return matchesSearch(haystack, search);
    });
  }, [groups.classes, search]);

  const filteredSections = useMemo(() => {
    return groups.sections
      .map((section) => ({
        ...section,
        fields: section.fields.filter((field) => {
          const haystack = `${field.label} ${field.key} ${field.display} ${field.source}`;
          return matchesSearch(haystack, search);
        }),
      }))
      .filter((section) => section.fields.length > 0);
  }, [groups.sections, search]);

  const filteredWal = useMemo(() => {
    if (!groups.walRows.length) return [];
    return groups.walRows.filter((row) =>
      matchesSearch(JSON.stringify(row), search),
    );
  }, [groups.walRows, search]);

  const activeSection = filteredSections.find(
    (section) => section.id === activeView,
  );

  const dealOptions = deals.map((deal) => ({
    id: deal.deal_id,
    label: deal.deal_name ?? deal.deal_id,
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

  const canExport =
    Boolean(selectedDeal) &&
    !fieldsQuery.isLoading &&
    !fieldsQuery.isError &&
    (groups.classes.length > 0 ||
      groups.walRows.length > 0 ||
      groups.sections.length > 0);

  return (
    <div className="space-y-5">
      <section className="animate-rise-in">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            {dealOptions.length ? (
              <DocumentSelect
                value={selectedDeal?.deal_id ?? ""}
                options={dealOptions}
                onChange={setDealId}
                testId="select-mapping-document"
              />
            ) : (
              <EmptyBlock
                title="No documents"
                detail="Load deals into the database to review field mappings."
              />
            )}
          </div>
          {selectedDeal ? (
            <button
              type="button"
              onClick={() => exportMappingsWorkbook(selectedDeal, groups)}
              disabled={!canExport}
              data-testid="button-export-mappings-excel"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={15} />
              Export Excel
            </button>
          ) : null}
        </div>
      </section>

      {selectedDeal ? (
        <section className="overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
          <div className="flex flex-col gap-4 border-b border-border px-4 py-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-semibold">
                  {selectedDeal.deal_name ?? selectedDeal.deal_id}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {selectedDeal.issuer_name ?? "Issuer n/a"} ·{" "}
                  {groups.classes.length} classes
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
                    placeholder="Search classes or fields..."
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  data-testid="button-clear-mapping-filters"
                  className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted-foreground hover:bg-muted"
                >
                  <Filter size={14} />
                </button>
              </div>
            </div>

            {viewOptions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {viewOptions.map((option) => (
                  <Bubble
                    key={option.id}
                    label={`${option.label} · ${option.count}`}
                    active={activeView === option.id}
                    onClick={() => setActiveView(option.id)}
                    testId={`bubble-mapping-view-${option.id}`}
                  />
                ))}
              </div>
            )}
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
          ) : activeView === "classes" ? (
            filteredClasses.length === 0 ? (
              <div className="p-4">
                <EmptyBlock
                  title="No classes found"
                  detail="No class or tranche mappings match the current search."
                />
              </div>
            ) : (
              <div className="overflow-x-auto" data-testid="group-classes">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead className="bg-muted/35 text-[10px] uppercase tracking-[.12em] text-muted-foreground">
                    <tr>
                      <th className="border-b border-border px-4 py-3 font-semibold">
                        Class
                      </th>
                      {CLASS_TABLE_COLUMNS.filter((column) =>
                        filteredClasses.some((profile) =>
                          attrForClass(profile, column.key),
                        ),
                      ).map((column) => (
                        <th
                          key={column.key}
                          className="border-b border-border px-4 py-3 font-semibold"
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredClasses.map((profile) => {
                      const visibleColumns = CLASS_TABLE_COLUMNS.filter(
                        (column) =>
                          filteredClasses.some((item) =>
                            attrForClass(item, column.key),
                          ),
                      );
                      return (
                        <tr
                          key={profile.name}
                          className="transition-colors hover:bg-muted/25"
                          data-testid={`row-mapping-class-${profile.name}`}
                        >
                          <td className="px-4 py-3 align-top">
                            <p className="mono text-[12px] font-semibold text-primary">
                              {profile.name}
                            </p>
                          </td>
                          {visibleColumns.map((column) => (
                            <td
                              key={column.key}
                              className="px-4 py-3 align-top mono text-[11px]"
                            >
                              {attrForClass(profile, column.key)?.display ??
                                "—"}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : activeView === "wal" ? (
            filteredWal.length === 0 ? (
              <div className="p-4">
                <EmptyBlock
                  title="No WAL rows"
                  detail="No weighted average life rows match the current search."
                />
              </div>
            ) : (
              <div className="overflow-x-auto" data-testid="group-wal">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead className="bg-muted/35 text-[10px] uppercase tracking-[.12em] text-muted-foreground">
                    <tr>
                      {walColumns(filteredWal).map((column) => (
                        <th
                          key={column}
                          className="border-b border-border px-4 py-3 font-semibold"
                        >
                          {labelize(column.replace(/^psa_/, "PSA "))}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredWal.map((row, index) => (
                      <tr
                        key={index}
                        className="hover:bg-muted/25"
                        data-testid={`row-mapping-wal-${index}`}
                      >
                        {walColumns(filteredWal).map((column) => (
                          <td
                            key={column}
                            className="px-4 py-3 mono text-[11px]"
                          >
                            {shortDisplay(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : activeSection ? (
            <div data-testid={`group-${activeSection.id}`}>
              <ScalarFieldRows fields={activeSection.fields} />
            </div>
          ) : (
            <div className="p-4">
              <EmptyBlock
                title="No mappings found"
                detail="Nothing matches the current group or search."
              />
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
