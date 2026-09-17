import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  FileText,
  Filter,
  Grip,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Search,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import sourcePdfUrl from '@assets/31340YAV1_1789541336776.pdf?url';
import realExtraction from '@assets/31340YAV1.llm.fields_1789541354807.json';
import extractedText from '@assets/31340YAV1.extracted_1789541367197.txt?raw';
import { Confidence, EmptyBlock, StatusPill } from '@/components/data-ui';

type RawField = {
  value: unknown;
  method: string | null;
  label_matched: string | null;
  confidence: number;
  section_hints: string[];
};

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

const extractionPayload = realExtraction as {
  metadata: { page_count: number; total_chars: number; extraction_mode: string };
  fields: Record<string, RawField>;
};

function labelize(field: string) {
  return field
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function inferCategory(field: string, rawField: RawField) {
  if (rawField.method === 'cover_class_table' || ['remic_class', 'original_balance', 'principal_type', 'class_coupon', 'interest_type', 'cusip_number', 'final_payment_date'].includes(field)) return 'Class Information';
  if (field.includes('risk') || field.includes('mortgage') || field.includes('underlying') || field.includes('assumed') || field.includes('term') || field.includes('asset')) return 'Collateral Information';
  if (field.includes('payment') || field.includes('coupon') || field.includes('interest') || field.includes('prepayment') || field.includes('weighted') || field.includes('factor')) return 'Payment Information';
  if (field.includes('trust') || field.includes('denomination') || field.includes('book') || field.includes('underwriter') || field.includes('guaranty')) return 'Transaction Information';
  return rawField.section_hints?.[0]?.includes('Cover') ? 'Transaction Information' : 'Document Terms';
}

const reviewFields: ReviewField[] = Object.entries(extractionPayload.fields).map(([field, rawField]) => ({
  id: `real-${field}`,
  field,
  label: labelize(field),
  value: rawField.value,
  category: inferCategory(field, rawField),
  confidence: rawField.confidence,
  method: rawField.method ?? 'not extracted',
  source: rawField.label_matched ?? rawField.section_hints?.[0] ?? 'Uploaded source document',
  status: rawField.confidence >= 0.85 ? 'validated' : 'review',
}));

function formatJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function displayValue(value: unknown) {
  if (value === null || value === undefined) return 'No value extracted';
  if (typeof value === 'string') return value;
  return formatJson(value);
}

function DocumentPane({ page, setPage, zoom, setZoom }: { page: number; setPage: (page: number) => void; zoom: number; setZoom: (zoom: number) => void }) {
  const pdfUrl = `${sourcePdfUrl}#page=${page}&zoom=${zoom}&toolbar=0&navpanes=0`;
  return (
    <div className="min-w-0 border-b border-border bg-[#e7ebee] xl:border-b-0 xl:border-r">
      <div className="flex h-12 items-center justify-between border-b border-[#d2d8dd] bg-[#f7f8f9] px-3 text-[#5c6873]">
        <div className="flex items-center gap-1">
          <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Thumbnail view"><Grip size={15} /></button>
          <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Document view"><FileText size={15} /></button>
          <span className="mx-1 h-5 w-px bg-[#d2d8dd]" />
          <button type="button" disabled={page <= 1} onClick={() => setPage(Math.max(1, page - 1))} className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee] disabled:opacity-35" aria-label="Previous page"><ChevronLeft size={15} /></button>
          <span className="rounded border border-[#d2d8dd] bg-white px-2 py-1 font-mono text-[10px] text-[#303941]">{page} / {extractionPayload.metadata.page_count}</span>
          <button type="button" disabled={page >= extractionPayload.metadata.page_count} onClick={() => setPage(Math.min(extractionPayload.metadata.page_count, page + 1))} className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee] disabled:opacity-35" aria-label="Next page"><ChevronRight size={15} /></button>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setZoom(Math.max(60, zoom - 10))} className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Zoom out"><ZoomOut size={15} /></button>
          <span className="font-mono text-[10px]">{zoom}%</span>
          <button type="button" onClick={() => setZoom(Math.min(140, zoom + 10))} className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Zoom in"><ZoomIn size={15} /></button>
          <a href={sourcePdfUrl} download="31340YAV1-offering-circular.pdf" className="ml-1 grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Download document"><Download size={15} /></a>
          <button type="button" className="grid h-7 w-7 place-items-center rounded hover:bg-[#e7ebee]" aria-label="Maximize document"><Maximize2 size={15} /></button>
        </div>
      </div>
      <div className="flex h-[668px] overflow-hidden">
        <div className="hidden w-10 shrink-0 border-r border-[#d2d8dd] bg-[#f3f5f6] py-3 sm:block">
          <div className="mx-auto h-7 w-6 border border-[#9aa5ad] bg-white" />
          <div className="mx-auto mt-3 h-7 w-6 rounded border border-[#d2d8dd] bg-white" />
          <div className="mx-auto mt-3 h-7 w-6 rounded border border-[#d2d8dd] bg-white" />
        </div>
        <div className="scrollbar-thin flex-1 overflow-auto bg-[#dfe4e7] p-3 sm:p-6">
          <iframe title="31340YAV1 source document" src={pdfUrl} className="h-full min-h-[620px] w-full border-0 bg-white shadow-[0_2px_12px_rgba(24,39,56,.14)]" />
        </div>
      </div>
      <div className="border-t border-[#d2d8dd] bg-[#f7f8f9] px-3 py-2">
        <p className="truncate font-mono text-[9px] text-[#68747e]">31340YAV1_1789541336776.pdf · page {page} of {extractionPayload.metadata.page_count}</p>
      </div>
    </div>
  );
}

function ExtractedTextPane({ activeField, onSelect }: { activeField?: ReviewField; onSelect: (field: ReviewField) => void }) {
  const valueText = activeField ? displayValue(activeField.value) : 'No field selected';
  return (
    <div className="min-w-0 border-b border-border xl:border-b-0 xl:border-r">
      <div className="flex h-12 items-center justify-between border-b border-border bg-card px-4">
        <div className="flex items-center gap-2">
          <FileText size={15} className="text-accent" />
          <div><p className="text-[12px] font-semibold">Extracted Text</p><p className="text-[10px] text-muted-foreground">31340YAV1.extracted.txt · OCR output</p></div>
        </div>
        <Grip size={15} className="text-muted-foreground" />
      </div>
      <div className="scrollbar-thin h-[668px] overflow-y-auto bg-[#fbfcfd] px-5 py-5">
        <div className="mx-auto max-w-[680px]">
          <div className="rounded-md border border-accent/35 bg-accent/10 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#197a67]">Selected extraction</p>
              <span className="mono text-[10px] text-[#197a67]">{activeField?.source ?? 'Uploaded source'}</span>
            </div>
            <p className="mt-2 text-[13px] font-semibold">{activeField?.label ?? 'No field selected'}</p>
            <p className="mt-1 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-[#27313a]">{valueText}</p>
          </div>
          <div className="mt-5 flex items-center justify-between border-b border-border pb-2">
            <p className="text-[10px] uppercase tracking-[.14em] text-muted-foreground">Raw extracted text</p>
            <span className="mono text-[10px] text-muted-foreground">{extractionPayload.metadata.total_chars.toLocaleString()} characters</span>
          </div>
          <pre className="mt-4 whitespace-pre-wrap break-words font-mono text-[10px] leading-[1.72] text-[#27313a]">{extractedText}</pre>
          <div className="mt-6 border-t border-border pt-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Field review shortcuts</p>
            <div className="space-y-1">
              {reviewFields.slice(0, 12).map((field) => <button key={field.id} type="button" onClick={() => onSelect(field)} className={`block w-full rounded-md border-l-2 px-3 py-2 text-left text-[11px] ${field.id === activeField?.id ? 'border-accent bg-accent/10' : 'border-transparent hover:border-border hover:bg-muted/40'}`}><span className="font-semibold">{field.label}</span><span className="ml-2 text-muted-foreground">{displayValue(field.value).slice(0, 92)}</span></button>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MappingPane({ fields, activeField, onSelect, onCollapse }: { fields: ReviewField[]; activeField?: ReviewField; onSelect: (field: ReviewField) => void; onCollapse: () => void }) {
  const mappedJson = activeField ? { [activeField.field]: activeField.value, confidence: activeField.confidence, source: activeField.source } : {};
  return (
    <div className="min-w-0 bg-card">
      <div className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2"><FileJson size={15} className="text-accent" /><div><p className="text-[12px] font-semibold">JSON Field Mapping</p><p className="text-[10px] text-muted-foreground">Extracted content → normalized schema</p></div></div>
        <button type="button" onClick={onCollapse} className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:bg-muted" aria-label="Collapse mapping sidebar"><PanelRightClose size={15} /></button>
      </div>
      <div className="scrollbar-thin h-[668px] overflow-y-auto">
        <div className="border-b border-border bg-muted/20 px-4 py-3">
          <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Selected field</span><StatusPill status={activeField?.status ?? 'review'} /></div>
          <p className="mt-2 text-[13px] font-semibold">{activeField?.label ?? 'No field selected'}</p>
          <p className="mono mt-1 break-all text-[10px] text-muted-foreground">{activeField?.field ?? '—'}</p>
          <div className="mt-3"><Confidence value={activeField?.confidence ?? 0} /></div>
        </div>
        <div className="border-b border-border p-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Mapped JSON</p>
          <pre className="overflow-x-auto rounded-md border border-[#263747] bg-[#101b28] p-3 text-[10px] leading-[1.65] text-[#b9e7d9]">{formatJson(mappedJson)}</pre>
          <p className="mt-2 text-[10px] text-muted-foreground">Normalized key: <span className="mono">{activeField?.field ?? '—'}</span></p>
        </div>
        <div className="p-3">
          <div className="mb-2 flex items-center justify-between px-1"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Field review queue</p><span className="mono text-[10px] text-muted-foreground">{fields.length}</span></div>
          <div className="space-y-1">
            {fields.map((field) => <button key={field.id} type="button" onClick={() => onSelect(field)} className={`w-full rounded-md border px-3 py-2.5 text-left transition ${field.id === activeField?.id ? 'border-accent/50 bg-accent/10' : 'border-transparent hover:border-border hover:bg-muted/40'}`} data-testid={`button-map-field-${field.field}`}>
              <div className="flex items-start justify-between gap-2"><span className="min-w-0 truncate text-[11px] font-semibold">{field.label}</span><span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] ${field.status === 'validated' ? 'bg-[#dff2ed] text-[#175d50]' : 'bg-[#f4e8d3] text-[#775724]'}`}>{field.status === 'validated' ? 'mapped' : 'review'}</span></div>
              <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground"><span className="min-w-0 truncate">{field.source}</span><ChevronRight size={11} className="shrink-0 text-accent" /><span className="min-w-0 truncate text-[#197a67]">{field.field}</span></div>
            </button>)}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Extracts() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedFieldId, setSelectedFieldId] = useState(reviewFields.find((field) => field.field === 'document_title')?.id ?? reviewFields[0]?.id ?? '');
  const [mappingCollapsed, setMappingCollapsed] = useState(false);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(80);
  const categories = useMemo(() => Array.from(new Set(reviewFields.map((field) => field.category))), []);
  const visible = useMemo(() => reviewFields.filter((field) => {
    const matchesCategory = category === 'all' || field.category === category;
    const haystack = `${field.field} ${field.label} ${displayValue(field.value)} ${field.source}`.toLowerCase();
    return matchesCategory && (!search || haystack.includes(search.toLowerCase()));
  }), [category, search]);

  useEffect(() => {
    if (visible.length && !visible.some((field) => field.id === selectedFieldId)) setSelectedFieldId(visible[0].id);
  }, [selectedFieldId, visible]);

  const activeField = visible.find((field) => field.id === selectedFieldId) ?? visible[0];

  return (
    <div className="space-y-5">
      <section className="animate-rise-in">
        <p className="mono text-[11px] uppercase tracking-[.16em] text-accent">Evidence layer</p>
        <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">Extract review</h2>
        <p className="mt-1 max-w-3xl text-[13px] text-muted-foreground">Compare the uploaded Series 4 PDF with its OCR text, then validate each extracted value against the normalized JSON field mapping.</p>
      </section>

      <section className="rounded-lg border border-border bg-card p-4 animate-rise-in stagger-1">
        <div className="grid gap-3 md:grid-cols-[minmax(240px,1.2fr)_minmax(260px,1.5fr)_190px_auto]">
          <div><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Source document</span><div className="flex h-10 items-center gap-2 rounded-md border border-border bg-background px-3 text-[12px]"><FileText size={14} className="text-accent" /><span className="truncate">31340YAV1_1789541336776.pdf</span></div></div>
          <label className="relative"><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Search extracted content</span><Search size={15} className="absolute bottom-3 left-3 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} data-testid="input-extract-search" className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-[12px] outline-none focus:border-accent" placeholder="Field name, value, or source..." /></label>
          <label><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">Category</span><select value={category} onChange={(event) => setCategory(event.target.value)} data-testid="select-extract-category" className="h-10 w-full rounded-md border border-border bg-background px-3 text-[12px] outline-none focus:border-accent"><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <button type="button" onClick={() => { setSearch(''); setCategory('all'); }} className="mt-[21px] flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-[11px] font-semibold text-muted-foreground hover:bg-muted/50" data-testid="button-clear-extract-filters"><Filter size={14} /> Clear</button>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-accent/20 bg-accent/5 px-4 py-3 text-[11px] animate-rise-in stagger-2">
        <span className="font-semibold text-primary">Freddie Mac Series 4</span><span className="text-muted-foreground">18 source pages</span><span className="text-muted-foreground">{reviewFields.length} extracted fields</span><span className="text-muted-foreground">{extractionPayload.metadata.extraction_mode}</span><span className="ml-auto mono text-[#197a67]">CUSIP 31340YAV1</span>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-[0_10px_30px_rgba(28,44,62,.05)] animate-rise-in stagger-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div><div className="flex items-center gap-2"><SlidersHorizontal size={15} className="text-accent" /><p className="text-sm font-semibold">Side-by-side document review</p></div><p className="mt-1 text-[11px] text-muted-foreground">Source PDF ↔ extracted text {mappingCollapsed ? '' : '↔ JSON field mapping'}</p></div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-accent" /> {visible.length} visible fields <button type="button" onClick={() => setMappingCollapsed((collapsed) => !collapsed)} className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 font-semibold text-foreground hover:bg-muted/50" data-testid="button-toggle-mapping-sidebar">{mappingCollapsed ? <PanelRightOpen size={13} /> : <PanelRightClose size={13} />}{mappingCollapsed ? 'Show mapping' : 'Collapse mapping'}</button></div>
        </div>
        {visible.length === 0 ? <div className="p-4"><EmptyBlock title="No extracted fields match" detail="Try a broader search or select a different category." /></div> : <div className={`grid min-h-[720px] ${mappingCollapsed ? 'xl:grid-cols-[minmax(340px,1fr)_minmax(400px,1.08fr)_46px]' : 'xl:grid-cols-[minmax(320px,.92fr)_minmax(380px,1.08fr)_minmax(340px,.88fr)]'}`}>
          <DocumentPane page={page} setPage={setPage} zoom={zoom} setZoom={setZoom} />
          <ExtractedTextPane activeField={activeField} onSelect={(field) => setSelectedFieldId(field.id)} />
          {mappingCollapsed ? <div className="hidden items-start justify-center border-l border-border bg-muted/20 pt-4 xl:flex"><button type="button" onClick={() => setMappingCollapsed(false)} className="grid h-8 w-8 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted" aria-label="Open mapping sidebar"><PanelRightOpen size={15} /></button></div> : <MappingPane fields={visible} activeField={activeField} onSelect={(field) => setSelectedFieldId(field.id)} onCollapse={() => setMappingCollapsed(true)} />}
        </div>}
      </section>

      <div className="flex items-center gap-2 px-1 text-[10px] text-muted-foreground"><ChevronLeft size={13} /> Select a field from the extracted text shortcuts or JSON review queue to compare its source value and normalized representation.</div>
    </div>
  );
}