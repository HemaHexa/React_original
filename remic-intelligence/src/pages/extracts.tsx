import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";
import {
  ChevronDown,
  ChevronRight,
  FileJson,
  FileText,
  Filter,
  Grip,
  Search,
  SlidersHorizontal,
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
  extractFilenameForDeal,
  extractMarkdown,
  fieldsFilenameForDeal,
  getExtract,
  getFieldsDocument,
  listDeals,
  listCollections,
  type RemicFieldValue,
} from "@/lib/remic-api";

type ReviewField = {
  id: string;
  field: string;
  label: string;
  value: unknown;
  category: string;
  confidence: number;
  method: string;
  source: string;
  status: string;
};

type ComparePane = "document" | "extracted" | "mapping" | "raw";

const markdownParser = new MarkdownIt({ html: true, linkify: true });

const COMPARE_OPTIONS: { value: ComparePane; label: string }[] = [
  { value: "document", label: "Original document" },
  { value: "extracted", label: "Field values" },
  { value: "mapping", label: "JSON field mapping" },
  { value: "raw", label: "Raw extract" },
];

function labelize(field: string) {
  return field
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function inferCategory(field: string, rawField: RemicFieldValue) {
  if (
    [
      "remic_class",
      "original_balance",
      "principal_type",
      "class_coupon",
      "interest_type",
      "cusip_number",
      "final_payment_date",
    ].includes(field)
  ) {
    return "Class Information";
  }
  if (
    field.includes("risk") ||
    field.includes("mortgage") ||
    field.includes("underlying") ||
    field.includes("assumed") ||
    field.includes("term") ||
    field.includes("asset")
  ) {
    return "Collateral Information";
  }
  if (
    field.includes("payment") ||
    field.includes("coupon") ||
    field.includes("interest") ||
    field.includes("prepayment") ||
    field.includes("weighted") ||
    field.includes("factor")
  ) {
    return "Payment Information";
  }
  if (
    field.includes("trust") ||
    field.includes("denomination") ||
    field.includes("book") ||
    field.includes("underwriter") ||
    field.includes("guaranty") ||
    field.includes("issuer") ||
    field.includes("series") ||
    field.includes("deal")
  ) {
    return "Transaction Information";
  }
  return rawField.section_hints?.[0]?.includes("Cover")
    ? "Transaction Information"
    : "Document Terms";
}

function formatJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function normalizePdfUrl(rawUrl?: string | null) {
  if (!rawUrl) return undefined;

  const value = rawUrl.trim().replace(/\\/g, "/");
  if (!value) return undefined;

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  if (value.startsWith("/REMIC/files/")) {
    return value.replace("/REMIC/files/", "/REMIC/api/files/");
  }

  if (value.startsWith("/files/")) {
    return `/REMIC/api/${value.replace(/^\/+/, "")}`;
  }

  if (value.startsWith("/api/files/")) {
    return value.startsWith("/REMIC/api/") ? value : `/REMIC${value}`;
  }

  if (value.startsWith("/REMIC/")) {
    return value.includes("/api/") ? value : value.replace("/REMIC/", "/REMIC/api/");
  }

  const normalizedPath = value.replace(/^.*?(?:samples|files)\//i, "");
  if (value.includes("samples/") || value.includes("files/")) {
    const fileName = value.split(/(?:samples|files)\//i).pop();
    if (fileName) {
      return `/REMIC/api/files/samples/${encodeURIComponent(fileName)}`;
    }
  }

  if (value.startsWith("data/") || value.startsWith("samples/") || value.endsWith(".pdf")) {
    const fileName = value.split("/").pop() || value;
    return `/REMIC/api/files/samples/${encodeURIComponent(fileName)}`;
  }

  if (!value.startsWith("/") && !value.startsWith(".") && !value.startsWith("../")) {
    return `/REMIC/api/files/samples/${encodeURIComponent(value.split("/").pop() ?? value)}`;
  }

  return value;
}

function displayValue(value: unknown) {
  if (value === null || value === undefined) return "No value extracted";
  if (typeof value === "string") return value;
  return formatJson(value);
}

function DocumentPane({
  markdown,
  pdfPath,
  pdfUrl,
  filename,
}: {
  markdown: string;
  pdfPath?: string | null;
  pdfUrl?: string;
  filename: string;
}) {
  return (
    <div className="min-w-0 border-b border-border bg-[#fbfcfd] lg:border-b-0 lg:border-r">
      <div className="flex h-12 items-center justify-between border-b border-border bg-card px-4">
        <div className="flex items-center gap-2">
          <FileText size={15} className="text-accent" />
          <div>
            <p className="text-[12px] font-semibold">Original document</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {filename}
              {pdfPath && !pdfUrl
                ? ` · PDF: ${pdfPath.split(/[/\\]/).pop()}`
                : ""}
            </p>
          </div>
        </div>
        <Grip size={15} className="text-muted-foreground" />
      </div>
      <div className="scrollbar-thin h-[668px] overflow-y-auto px-5 py-5">
        {pdfUrl ? (
          <iframe
            src={pdfUrl}
            title={`Original document ${filename}`}
            className="h-full min-h-[620px] w-full border-0"
          />
        ) : markdown ? (
          <pre className="whitespace-pre-wrap break-words font-mono text-[10px] leading-[1.72] text-[#27313a]">
            {markdown}
          </pre>
        ) : (
          <EmptyBlock
            title="No extract content"
            detail="This extract has no markdown content yet."
          />
        )}
      </div>
    </div>
  );
}

function RawExtractPane({
  html,
  filename,
}: {
  html: string;
  filename: string;
}) {
  return (
    <div className="min-w-0 border-b border-border bg-[#fbfcfd] lg:border-b-0 lg:border-r">
      <div className="flex h-12 items-center gap-2 border-b border-border bg-card px-4">
        <FileJson size={15} className="text-accent" />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold">Raw extract</p>
          <p className="truncate text-[10px] text-muted-foreground">{filename}</p>
        </div>
      </div>
      <div className="scrollbar-thin h-[668px] overflow-y-auto px-5 py-5">
        {html ? (
          <article
            className="overflow-x-auto text-[11px] leading-[1.72] text-[#27313a] [&_a]:text-accent [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_h1]:mb-3 [&_h1]:mt-0 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-base [&_h3]:font-semibold [&_hr]:my-5 [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-3 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-[#101b28] [&_pre]:p-3 [&_pre]:text-[#b9e7d9] [&_table]:my-4 [&_table]:min-w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[10px] [&_td]:align-top [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1.5 [&_th]:whitespace-nowrap [&_th]:border [&_th]:border-border [&_th]:bg-muted/40 [&_th]:px-2 [&_th]:py-1.5 [&_th]:font-semibold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <EmptyBlock
            title="No raw extract content"
            detail="The raw extract does not contain Markdown content."
          />
        )}
      </div>
    </div>
  );
}

function ExtractedTextPane({
  activeField,
  onSelect,
  fields,
}: {
  activeField?: ReviewField;
  onSelect: (field: ReviewField) => void;
  fields: ReviewField[];
}) {
  const valueText = activeField
    ? displayValue(activeField.value)
    : "No field selected";
  return (
    <div className="min-w-0 border-b border-border lg:border-b-0 lg:border-r">
      <div className="flex h-12 items-center justify-between border-b border-border bg-card px-4">
        <div className="flex items-center gap-2">
          <FileText size={15} className="text-accent" />
          <div>
            <p className="text-[12px] font-semibold">Field values</p>
            <p className="text-[10px] text-muted-foreground">
              Selected extraction values
            </p>
          </div>
        </div>
      </div>
      <div className="scrollbar-thin h-[668px] overflow-y-auto bg-[#fbfcfd] px-5 py-5">
        <div className="rounded-md border border-accent/35 bg-accent/10 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#197a67]">
              Selected extraction
            </p>
            <span className="mono text-[10px] text-[#197a67]">
              {activeField?.source ?? "Uploaded source"}
            </span>
          </div>
          <p className="mt-2 text-[13px] font-semibold">
            {activeField?.label ?? "No field selected"}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-[#27313a]">
            {valueText}
          </p>
        </div>
        <div className="mt-6 border-t border-border pt-4">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
            Field review shortcuts
          </p>
          <div className="space-y-1">
            {fields.slice(0, 20).map((field) => (
              <button
                key={field.id}
                type="button"
                onClick={() => onSelect(field)}
                className={`block w-full rounded-md border-l-2 px-3 py-2 text-left text-[11px] ${field.id === activeField?.id ? "border-accent bg-accent/10" : "border-transparent hover:border-border hover:bg-muted/40"}`}
              >
                <span className="font-semibold">{field.label}</span>
                <span className="ml-2 text-muted-foreground">
                  {displayValue(field.value).slice(0, 92)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MappingPane({
  fields,
  activeField,
  onSelect,
}: {
  fields: ReviewField[];
  activeField?: ReviewField;
  onSelect: (field: ReviewField) => void;
}) {
  const mappedJson = activeField
    ? {
        [activeField.field]: activeField.value,
        confidence: activeField.confidence,
        source: activeField.source,
      }
    : {};
  return (
    <div className="min-w-0 bg-card">
      <div className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2">
          <FileJson size={15} className="text-accent" />
          <div>
            <p className="text-[12px] font-semibold">JSON Field Mapping</p>
            <p className="text-[10px] text-muted-foreground">
              Extracted content → normalized schema
            </p>
          </div>
        </div>
      </div>
      <div className="scrollbar-thin h-[668px] overflow-y-auto">
        <div className="border-b border-border bg-muted/20 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
              Selected field
            </span>
            <StatusPill status={activeField?.status ?? "review"} />
          </div>
          <p className="mt-2 text-[13px] font-semibold">
            {activeField?.label ?? "No field selected"}
          </p>
          <p className="mono mt-1 break-all text-[10px] text-muted-foreground">
            {activeField?.field ?? "—"}
          </p>
          <div className="mt-3">
            <Confidence value={activeField?.confidence ?? 0} />
          </div>
        </div>
        <div className="border-b border-border p-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
            Mapped JSON
          </p>
          <pre className="overflow-x-auto rounded-md border border-[#263747] bg-[#101b28] p-3 text-[10px] leading-[1.65] text-[#b9e7d9]">
            {formatJson(mappedJson)}
          </pre>
        </div>
        <div className="p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
              Field review queue
            </p>
            <span className="mono text-[10px] text-muted-foreground">
              {fields.length}
            </span>
          </div>
          <div className="space-y-1">
            {fields.map((field) => (
              <button
                key={field.id}
                type="button"
                onClick={() => onSelect(field)}
                className={`w-full rounded-md border px-3 py-2.5 text-left transition ${field.id === activeField?.id ? "border-accent/50 bg-accent/10" : "border-transparent hover:border-border hover:bg-muted/40"}`}
                data-testid={`button-map-field-${field.field}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 truncate text-[11px] font-semibold">
                    {field.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] ${field.status === "validated" ? "bg-[#dff2ed] text-[#175d50]" : "bg-[#f4e8d3] text-[#775724]"}`}
                  >
                    {field.status === "validated" ? "mapped" : "review"}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span className="min-w-0 truncate">{field.source}</span>
                  <ChevronRight size={11} className="shrink-0 text-accent" />
                  <span className="min-w-0 truncate text-[#197a67]">
                    {field.field}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ComparePaneView({
  pane,
  markdown,
  rawExtractHtml,
  rawFilename,
  pdfPath,
  pdfUrl,
  filename,
  fields,
  activeField,
  onSelect,
}: {
  pane: ComparePane;
  markdown: string;
  rawExtractHtml: string;
  rawFilename: string;
  pdfPath?: string | null;
  pdfUrl?: string;
  filename: string;
  fields: ReviewField[];
  activeField?: ReviewField;
  onSelect: (field: ReviewField) => void;
}) {
  if (pane === "document") {
    return (
      <DocumentPane
        markdown={markdown}
        pdfPath={pdfPath}
        pdfUrl={pdfUrl}
        filename={filename}
      />
    );
  }
  if (pane === "extracted") {
    return (
      <ExtractedTextPane
        activeField={activeField}
        onSelect={onSelect}
        fields={fields}
      />
    );
  }
  if (pane === "mapping") {
    return (
      <MappingPane fields={fields} activeField={activeField} onSelect={onSelect} />
    );
  }
  return <RawExtractPane html={rawExtractHtml} filename={rawFilename} />;
}

export default function Extracts() {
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
  const extractFilename = selectedDeal
    ? extractFilenameForDeal(selectedDeal)
    : "";

  const fieldsQuery = useQuery({
    queryKey: ["fields-doc", fieldsFilename],
    queryFn: () => getFieldsDocument(fieldsFilename),
    enabled: Boolean(fieldsFilename),
  });
  const extractQuery = useQuery({
    queryKey: ["extract", extractFilename],
    queryFn: () => getExtract(extractFilename, true),
    enabled: Boolean(extractFilename),
  });
  const filesQuery = useQuery({
    queryKey: ["files"],
    queryFn: listCollections,
  });

  const originalPdf = useMemo(() => {
    const fieldsFile = filesQuery.data?.json.find(
      (file) => file.name === fieldsFilename,
    );
    const extractFile = filesQuery.data?.extracts.find(
      (file) => file.name === extractFilename,
    );
    const pdfName =
      fieldsFile?.original_pdf_name ??
      extractFile?.original_pdf_name ??
      (selectedDeal?.source_filename?.toLowerCase().endsWith(".pdf")
        ? selectedDeal.source_filename
        : `${selectedDeal?.deal_id ?? ""}.pdf`);
    return filesQuery.data?.samples.find(
      (file) => file.name.toLowerCase() === pdfName.toLowerCase(),
    );
  }, [extractFilename, fieldsFilename, filesQuery.data, selectedDeal]);
  const pdfUrl = useMemo(() => {
    const fallbackPdfPath =
      fieldsQuery.data?.pdf_path ??
      (selectedDeal?.source_filename?.toLowerCase().endsWith(".pdf")
        ? selectedDeal.source_filename
        : undefined);
    return normalizePdfUrl(originalPdf?.url ?? fallbackPdfPath);
  }, [fieldsQuery.data?.pdf_path, originalPdf?.url, selectedDeal?.source_filename]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [reviewCollapsed, setReviewCollapsed] = useState(false);
  const [leftPane, setLeftPane] = useState<ComparePane>("document");
  const [rightPane, setRightPane] = useState<ComparePane>("mapping");
  const [selectedFieldId, setSelectedFieldId] = useState("");

  const reviewFields: ReviewField[] = useMemo(() => {
    const fields = fieldsQuery.data?.fields ?? {};
    return Object.entries(fields).map(([field, rawField]) => ({
      id: `${selectedDeal?.deal_id ?? "deal"}-${field}`,
      field,
      label: labelize(field),
      value: rawField.value,
      category: inferCategory(field, rawField),
      confidence: rawField.confidence ?? 0,
      method: rawField.method ?? "not extracted",
      source:
        rawField.label_matched ??
        rawField.section_hints?.[0] ??
        "Source document",
      status: (rawField.confidence ?? 0) >= 0.85 ? "validated" : "review",
    }));
  }, [fieldsQuery.data, selectedDeal?.deal_id]);

  const categories = useMemo(
    () => Array.from(new Set(reviewFields.map((field) => field.category))),
    [reviewFields],
  );

  const visible = useMemo(
    () =>
      reviewFields.filter((field) => {
        const matchesCategory =
          category === "all" || field.category === category;
        const haystack =
          `${field.field} ${field.label} ${displayValue(field.value)} ${field.source}`.toLowerCase();
        return (
          matchesCategory &&
          (!search || haystack.includes(search.toLowerCase()))
        );
      }),
    [category, reviewFields, search],
  );

  useEffect(() => {
    if (visible.length && !visible.some((field) => field.id === selectedFieldId)) {
      setSelectedFieldId(visible[0].id);
    }
  }, [selectedFieldId, visible]);

  const activeField =
    visible.find((field) => field.id === selectedFieldId) ?? visible[0];
  const markdown = extractQuery.data ? extractMarkdown(extractQuery.data) : "";
  const rawExtractHtml = useMemo(
    () =>
      DOMPurify.sanitize(markdownParser.render(markdown), {
        USE_PROFILES: { html: true },
      }),
    [markdown],
  );
  const leftLabel =
    COMPARE_OPTIONS.find((option) => option.value === leftPane)?.label ?? "Left";
  const rightLabel =
    COMPARE_OPTIONS.find((option) => option.value === rightPane)?.label ??
    "Right";

  if (dealsQuery.isLoading || filesQuery.isLoading)
    return <LoadingBlock rows={6} />;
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
    <div className="space-y-5">
      <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        
        {deals.length ? (
          <DocumentSelect
            value={selectedDeal?.deal_id ?? ""}
            options={deals.map((deal) => ({
              id: deal.deal_id,
              label: deal.deal_name ?? deal.deal_id,
            }))}
            onChange={setDealId}
            testId="select-extract-document"
          />
        ) : null}
      </section>

      <section className="rounded-lg border border-border bg-card p-4 animate-rise-in stagger-1">
        <div className="grid gap-3 md:grid-cols-[minmax(240px,1.2fr)_minmax(260px,1.5fr)_190px_auto]">
          <div>
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
              Source files
            </span>
            <div className="flex h-10 items-center gap-2 rounded-md border border-border bg-background px-3 text-[12px]">
              <FileText size={14} className="text-accent" />
              <span className="truncate">
                {fieldsFilename || "No document selected"}
              </span>
            </div>
          </div>
          <label className="relative">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
              Search extracted content
            </span>
            <Search
              size={15}
              className="absolute bottom-3 left-3 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              data-testid="input-extract-search"
              className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-[12px] outline-none focus:border-accent"
              placeholder="Field name, value, or source..."
            />
          </label>
          <label>
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
              Category
            </span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              data-testid="select-extract-category"
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-[12px] outline-none focus:border-accent"
            >
              <option value="all">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("all");
            }}
            className="mt-[21px] flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-[11px] font-semibold text-muted-foreground hover:bg-muted/50"
            data-testid="button-clear-extract-filters"
          >
            <Filter size={14} /> Clear
          </button>
        </div>
      </section>

      {(fieldsQuery.isLoading || extractQuery.isLoading) && (
        <LoadingBlock rows={4} />
      )}
      {(fieldsQuery.isError || extractQuery.isError || filesQuery.isError) && (
        <ErrorBlock
          message={
            fieldsQuery.error instanceof Error
              ? fieldsQuery.error.message
              : extractQuery.error instanceof Error
                ? extractQuery.error.message
                : filesQuery.error instanceof Error
                  ? filesQuery.error.message
                  : undefined
          }
          onRetry={() => {
            void fieldsQuery.refetch();
            void extractQuery.refetch();
          }}
        />
      )}

      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[0_10px_30px_rgba(28,44,62,.05)] animate-rise-in stagger-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <button
            type="button"
            onClick={() => setReviewCollapsed((collapsed) => !collapsed)}
            className="flex min-w-0 items-center gap-2 text-left"
            data-testid="button-toggle-compare-review"
            aria-expanded={!reviewCollapsed}
          >
            <SlidersHorizontal size={15} className="shrink-0 text-accent" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">Side-by-side extract review</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {reviewCollapsed
                  ? "Collapsed — expand to compare panes"
                  : `${leftLabel} ↔ ${rightLabel}`}
              </p>
            </div>
            <ChevronDown
              size={16}
              className={`ml-1 shrink-0 text-muted-foreground transition-transform ${reviewCollapsed ? "-rotate-90" : ""}`}
            />
          </button>
          <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent" /> {visible.length}{" "}
              visible fields
            </span>
            {!reviewCollapsed && (
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[160px]">
                  <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[.12em]">
                    Compare
                  </span>
                  <select
                    value={leftPane}
                    onChange={(event) =>
                      setLeftPane(event.target.value as ComparePane)
                    }
                    data-testid="select-compare-left"
                    className="h-8 w-full rounded-md border border-border bg-background px-2 text-[11px] text-foreground outline-none focus:border-accent"
                  >
                    {COMPARE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="pb-2 text-[11px] font-semibold text-muted-foreground">
                  vs
                </span>
                <label className="min-w-[160px]">
                  <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[.12em]">
                    Against
                  </span>
                  <select
                    value={rightPane}
                    onChange={(event) =>
                      setRightPane(event.target.value as ComparePane)
                    }
                    data-testid="select-compare-right"
                    className="h-8 w-full rounded-md border border-border bg-background px-2 text-[11px] text-foreground outline-none focus:border-accent"
                  >
                    {COMPARE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
        </div>
        {!reviewCollapsed &&
          (visible.length === 0 && !fieldsQuery.isLoading ? (
            <div className="p-4">
              <EmptyBlock
                title="No extracted fields match"
                detail="Try a broader search or select a different category."
              />
            </div>
          ) : (
            <div className="grid min-h-[720px] lg:grid-cols-2">
              <ComparePaneView
                pane={leftPane}
                markdown={markdown}
                rawExtractHtml={rawExtractHtml}
                rawFilename={extractFilename}
                pdfPath={fieldsQuery.data?.pdf_path}
                pdfUrl={pdfUrl}
                filename={originalPdf?.name ?? extractFilename}
                fields={visible}
                activeField={activeField}
                onSelect={(field) => setSelectedFieldId(field.id)}
              />
              <ComparePaneView
                pane={rightPane}
                markdown={markdown}
                rawExtractHtml={rawExtractHtml}
                rawFilename={extractFilename}
                pdfPath={fieldsQuery.data?.pdf_path}
                pdfUrl={pdfUrl}
                filename={originalPdf?.name ?? extractFilename}
                fields={visible}
                activeField={activeField}
                onSelect={(field) => setSelectedFieldId(field.id)}
              />
            </div>
          ))}
      </section>
    </div>
  );
}
