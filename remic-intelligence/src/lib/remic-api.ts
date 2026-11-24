/** Thin client for the live REMIC API served behind nginx at /REMIC/api. */

const apiBase = (
  import.meta.env.VITE_API_BASE || `${window.location.origin}/REMIC/api`
).replace(/\/+$/, "");

const toApiUrl = (path: string) => {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${apiBase}${normalized}`;
};

/** Frontend path for Fund Manager (proxied to /api/fund-manager by Vite/nginx). */
export const fundManagerUrl = `${import.meta.env.BASE_URL}/api/fund-manager/`.replace(
  /\/{2,}/g,
  "/",
);

/** Frontend path for Analyst (proxied to /api/analyst by Vite/nginx). */
export const analystUrl = `${import.meta.env.BASE_URL}/api/analyst/`.replace(
  /\/{2,}/g,
  "/",
);

/** Frontend path for Bond Trader (proxied to /api/bond-trader by Vite/nginx). */
export const bondTraderUrl = `${import.meta.env.BASE_URL}/api/bond-trader/`.replace(
  /\/{2,}/g,
  "/",
);

export type RemicDeal = {
  deal_id: string;
  source_filename?: string | null;
  deal_name?: string | null;
  series_name?: string | null;
  issuer_name?: string | null;
  dealer_name?: string | null;
  deal_size?: string | null;
  settle_date?: string | null;
  dated_date?: string | null;
  first_pmt_date?: string | null;
  effective_start_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  loaded_at?: string | null;
  group_count?: number;
  tranche_count?: number;
  counts?: Record<string, number>;
};

export type RemicFileEntry = {
  name: string;
  extension: string;
  size_bytes: number;
  modified_at: number;
  url: string;
  original_pdf_name?: string | null;
  original_pdf_path?: string | null;
};

export type RemicCollections = {
  samples: RemicFileEntry[];
  json: RemicFileEntry[];
  extracts: RemicFileEntry[];
  results: RemicFileEntry[];
};

export type RemicDocumentSection = {
  id: string;
  title: string;
  page?: number | null;
  char_start?: number;
  char_end?: number;
  content_chars?: number;
};

export type RemicDocumentSections = {
  stem: string;
  toc_found: boolean;
  toc_location?: string | null;
  toc_entries: unknown[];
  section_index: RemicDocumentSection[];
};

export type RemicDocumentSectionContent = RemicDocumentSection & {
  content: string;
  stem: string;
};

export type RemicExtractMeta = {
  id: number;
  deal_id: string;
  source_filename: string;
  source_path?: string;
  content_type?: string;
  content_bytes?: number;
  loaded_at?: string;
  raw_content?: string | null;
  raw_json?: {
    analyzerId?: string;
    contents?: Array<{ path?: string; markdown?: string }>;
    [key: string]: unknown;
  } | null;
};

export type RemicFieldValue = {
  value: unknown;
  method?: string | null;
  label_matched?: string | null;
  confidence?: number;
  section_hints?: string[];
};

export type RemicFieldsDocument = {
  pdf_path?: string | null;
  fields: Record<string, RemicFieldValue>;
  metadata?: {
    page_count?: number;
    total_chars?: number;
    extraction_mode?: string;
    fields_yaml?: string;
    llm_usage?: Record<string, number>;
    [key: string]: unknown;
  };
};

export type RemicDbInfo = {
  db_path: string;
  exists: boolean;
  tables: Record<string, number>;
};

export type RemicTranche = {
  tranche_id: number;
  deal_id: string;
  tranche_name: string;
  orig_bal?: string | null;
  prin_type?: string | null;
  int_type?: string | null;
  fixed_int_rate_pct?: string | null;
  cusip?: string | null;
  final_pmt_date?: string | null;
  group_number?: string | null;
  [key: string]: unknown;
};

export type RemicWalEntry = {
  wal_id: number;
  deal_id: string;
  classes: string;
  wal_prepay_type?: string | null;
  wal_prepay_speed?: string | null;
  wal_value?: string | null;
  group_number?: string | null;
  [key: string]: unknown;
};

export type RemicPacEntry = {
  deal_id: string;
  [key: string]: unknown;
};

export type RemicChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type RemicChatResponse = {
  answer: string;
  deal_ids?: string[];
  deals_in_db?: number;
  model?: string;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    elapsed_seconds?: number;
  };
};

async function remicFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(toApiUrl(path), {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `API ${response.status} ${response.statusText}${text ? `: ${text.slice(0, 240)}` : ""}`,
    );
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function listDeals() {
  return remicFetch<RemicDeal[]>("/api/db/deals");
}

export function getDeal(dealId: string) {
  return remicFetch<RemicDeal>(`/api/db/deals/${encodeURIComponent(dealId)}`);
}

export function getDealTranches(dealId: string) {
  return remicFetch<RemicTranche[]>(
    `/api/db/deals/${encodeURIComponent(dealId)}/tranches`,
  );
}

export function getDealWal(dealId: string) {
  return remicFetch<RemicWalEntry[]>(
    `/api/db/deals/${encodeURIComponent(dealId)}/wal`,
  );
}

export function getDealPac(dealId: string) {
  return remicFetch<RemicPacEntry[]>(
    `/api/db/deals/${encodeURIComponent(dealId)}/pac`,
  );
}

export function getDealGroups(dealId: string) {
  return remicFetch<Record<string, unknown>[]>(
    `/api/db/deals/${encodeURIComponent(dealId)}/groups`,
  );
}

export function getDealMbs(dealId: string) {
  return remicFetch<Record<string, unknown>[]>(
    `/api/db/deals/${encodeURIComponent(dealId)}/mbs`,
  );
}

export function getDealPaymentRules(dealId: string) {
  return remicFetch<Record<string, unknown>[]>(
    `/api/db/deals/${encodeURIComponent(dealId)}/payment-rules`,
  );
}

export function getDbInfo() {
  return remicFetch<RemicDbInfo>("/api/db");
}

export function initDb(reset = false) {
  const qs = reset ? "?reset=true" : "";
  return remicFetch<unknown>(`/api/db/init${qs}`, { method: "POST" });
}

export function loadDb(options?: {
  reset?: boolean;
  jsonOnly?: boolean;
  extractsOnly?: boolean;
}) {
  const params = new URLSearchParams();
  if (options?.reset) params.set("reset", "true");
  if (options?.jsonOnly) params.set("json_only", "true");
  if (options?.extractsOnly) params.set("extracts_only", "true");
  const qs = params.toString() ? `?${params}` : "";
  return remicFetch<unknown>(`/api/db/load${qs}`, { method: "POST" });
}

export function listCollections() {
  return remicFetch<RemicCollections>("/api/files");
}

export function listDocumentSections(stem: string) {
  return remicFetch<RemicDocumentSections>(
    `/api/documents/${encodeURIComponent(stem)}/sections`,
  );
}

export function getDocumentSection(stem: string, sectionId: string) {
  return remicFetch<RemicDocumentSectionContent>(
    `/api/documents/${encodeURIComponent(stem)}/sections/${encodeURIComponent(sectionId)}`,
  );
}

export async function extractPdf(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(toApiUrl("/extract"), {
    method: "POST",
    headers: { Accept: "application/json" },
    body: formData,
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `API ${response.status} ${response.statusText}${text ? `: ${text.slice(0, 240)}` : ""}`,
    );
  }
  return (await response.json()) as Record<string, unknown>;
}

export function listFiles(collection: "json" | "extracts" | "results") {
  return remicFetch<RemicFileEntry[]>(
    `/api/files/${encodeURIComponent(collection)}`,
  );
}

export function getFieldsDocument(filename: string) {
  return remicFetch<RemicFieldsDocument>(
    `/api/files/json/${encodeURIComponent(filename)}`,
  );
}

export function listExtracts() {
  return remicFetch<RemicExtractMeta[]>("/api/db/extracts");
}

export function getExtract(sourceFilename: string, includeContent = false) {
  const qs = includeContent ? "?include_content=true" : "";
  return remicFetch<RemicExtractMeta>(
    `/api/db/extracts/${encodeURIComponent(sourceFilename)}${qs}`,
  );
}

export function postChat(
  query: string,
  dealId?: string | null,
  history: RemicChatHistoryMessage[] = [],
) {
  return remicFetch<RemicChatResponse>("/api/chat", {
    method: "POST",
    body: JSON.stringify({
      query,
      deal_id: dealId || null,
      history,
    }),
  });
}

export function fieldsFilenameForDeal(deal: RemicDeal) {
  if (deal.source_filename) return deal.source_filename;
  return `${deal.deal_id}.azure.fields.json`;
}

export function extractFilenameForDeal(deal: RemicDeal) {
  return `${deal.deal_id}.azure.raw.json`;
}

export function parseDealSize(value?: string | null): number | undefined {
  if (!value) return undefined;
  const cleaned = value.replace(/[$,\s]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : undefined;
}

export function averageFieldConfidence(
  fields: Record<string, RemicFieldValue>,
): number | undefined {
  const values = Object.values(fields)
    .map((field) => field.confidence)
    .filter((value): value is number => typeof value === "number");
  if (!values.length) return undefined;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function extractMarkdown(extract: RemicExtractMeta): string {
  const fromJson = extract.raw_json?.contents
    ?.map((item) => item.markdown)
    .filter(Boolean)
    .join("\n\n");
  if (fromJson) return fromJson;
  if (extract.raw_content) {
    try {
      const parsed = JSON.parse(extract.raw_content) as RemicExtractMeta["raw_json"];
      const markdown = parsed?.contents
        ?.map((item) => item.markdown)
        .filter(Boolean)
        .join("\n\n");
      if (markdown) return markdown;
    } catch {
      return extract.raw_content;
    }
  }
  return "";
}
