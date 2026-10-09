import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";
import {
  BookOpenText,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import {
  DocumentSelect,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/components/data-ui";
import {
  getDocumentSection,
  listDeals,
  listDocumentSections,
} from "@/lib/remic-api";

const markdownParser = new MarkdownIt({ html: true, linkify: true });
const markdownContentClass = [
  "overflow-x-auto text-[12px] leading-[1.75] text-[#27313a]",
  "[&_a]:text-accent [&_a]:underline",
  "[&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3",
  "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5",
  "[&_h1]:mb-3 [&_h1]:mt-0 [&_h1]:text-2xl [&_h1]:font-semibold",
  "[&_h2]:mb-2 [&_h2]:mt-7 [&_h2]:text-xl [&_h2]:font-semibold",
  "[&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold",
  "[&_hr]:my-6 [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_p]:my-3 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-[#101b28] [&_pre]:p-4 [&_pre]:text-[#b9e7d9]",
  "[&_table]:my-5 [&_table]:w-full [&_table]:min-w-[640px] [&_table]:border-collapse [&_table]:text-left [&_table]:text-[11px]",
  "[&_td]:align-top [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2",
  "[&_th]:whitespace-nowrap [&_th]:border [&_th]:border-border [&_th]:bg-muted/50 [&_th]:px-3 [&_th]:py-2 [&_th]:font-semibold",
  "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6",
].join(" ");

export default function RemicViewer() {
  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState("");
  const [sectionsCollapsed, setSectionsCollapsed] = useState(false);
  const selectedDeal = useMemo(
    () => deals.find((deal) => deal.deal_id === dealId) ?? deals[0],
    [dealId, deals],
  );
  const stem = selectedDeal?.deal_id ?? "";

  const sectionsQuery = useQuery({
    queryKey: ["document-sections", stem],
    queryFn: () => listDocumentSections(stem),
    enabled: Boolean(stem),
  });
  const sections = sectionsQuery.data?.section_index ?? [];
  const [selectedSectionId, setSelectedSectionId] = useState("");

  useEffect(() => {
    if (
      sections.length &&
      !sections.some((section) => section.id === selectedSectionId)
    ) {
      setSelectedSectionId(sections[0].id);
    }
  }, [sections, selectedSectionId]);

  const activeSection = sections.find(
    (section) => section.id === selectedSectionId,
  );
  const sectionQuery = useQuery({
    queryKey: ["document-section", stem, selectedSectionId],
    queryFn: () => getDocumentSection(stem, selectedSectionId),
    enabled: Boolean(stem && selectedSectionId),
  });
  const contentHtml = useMemo(() => {
    const markdown = sectionQuery.data?.content ?? "";
    if (!markdown) return "";
    return DOMPurify.sanitize(markdownParser.render(markdown), {
      USE_PROFILES: { html: true },
    });
  }, [sectionQuery.data?.content]);

  if (dealsQuery.isLoading) return <LoadingBlock rows={5} />;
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

  const dealOptions = deals.map((deal) => ({
    id: deal.deal_id,
    label: deal.deal_name ?? deal.deal_id,
  }));

  return (
    <div className="space-y-5">
      <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        {dealOptions.length > 0 && (
          <DocumentSelect
            value={selectedDeal?.deal_id ?? ""}
            options={dealOptions}
            onChange={setDealId}
            testId="select-remic-viewer-document"
          />
        )}
      </section>

      {!selectedDeal ? (
        <EmptyBlock
          title="No documents available"
          detail="Load a document before opening the REMIC Viewer."
        />
      ) : (
        <div
          className={`grid min-w-0 gap-4 animate-rise-in stagger-1 ${sectionsCollapsed ? "grid-cols-1" : "lg:grid-cols-[minmax(230px,280px)_minmax(0,1fr)] xl:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]"}`}
        >
          {!sectionsCollapsed && (
          <aside className="min-w-0 overflow-hidden rounded-md border border-border bg-card lg:sticky lg:top-23 lg:max-h-[calc(100dvh-112px)]">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <BookOpenText size={15} className="shrink-0 text-accent" />
                <h3 className="truncate text-[12px] font-semibold">
                  Sections
                </h3>
              </div>
              {!sectionsQuery.isLoading && !sectionsQuery.isError && (
                <span className="mono shrink-0 text-[10px] text-muted-foreground">
                  {sections.length}
                </span>
              )}
            </div>

            <nav
              aria-label="Document table of contents"
              className="max-h-80 overflow-y-auto p-2 lg:max-h-[calc(100dvh-160px)]"
            >
              {sectionsQuery.isLoading ? (
                <LoadingBlock rows={5} />
              ) : sectionsQuery.isError ? (
                <ErrorBlock
                  message={
                    sectionsQuery.error instanceof Error
                      ? sectionsQuery.error.message
                      : undefined
                  }
                  onRetry={() => void sectionsQuery.refetch()}
                />
              ) : sections.length === 0 ? (
                <EmptyBlock
                  title="No sections found"
                  detail="This document does not have any indexed sections."
                />
              ) : (
                <ol className="space-y-0.5">
                  {sections.map((section, index) => {
                    const isSelected = section.id === selectedSectionId;
                    return (
                      <li key={section.id}>
                        <button
                          type="button"
                          aria-current={isSelected ? "page" : undefined}
                          onClick={() => setSelectedSectionId(section.id)}
                          data-testid={`button-document-section-${section.id}`}
                          className={`flex w-full items-start gap-2 rounded-sm border-l-2 px-2.5 py-2 text-left transition-colors ${isSelected ? "border-accent bg-accent/10 text-primary" : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`}
                        >
                          <span className="mono w-6 shrink-0 pt-0.5 text-right text-[9px] text-muted-foreground">
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1 text-[11px] leading-snug">
                            {section.title}
                          </span>
                          {section.page != null && (
                            <span className="shrink-0 pt-0.5 text-[9px] text-muted-foreground">
                              {section.page}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </nav>
          </aside>
          )}

          <section className="min-w-0 overflow-hidden rounded-md border border-border bg-card">
            <>
                <header className="flex min-w-0 items-start justify-between gap-4 border-b border-border px-5 py-4">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <FileText size={15} className="mt-0.5 shrink-0 text-accent" />
                    <h3 className="min-w-0 text-[15px] font-semibold leading-snug">
                      {sectionQuery.data?.title ?? activeSection?.title ?? "Section content"}
                    </h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {activeSection?.page != null && (
                      <span className="text-[10px] text-muted-foreground">
                        Page {activeSection.page}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSectionsCollapsed((collapsed) => !collapsed)}
                      aria-label={sectionsCollapsed ? "Show sections" : "Hide sections"}
                      aria-expanded={!sectionsCollapsed}
                      title={sectionsCollapsed ? "Show sections" : "Hide sections"}
                      data-testid="button-toggle-viewer-sections"
                      className="grid h-8 w-8 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {sectionsCollapsed ? (
                        <PanelLeftOpen size={16} />
                      ) : (
                        <PanelLeftClose size={16} />
                      )}
                    </button>
                  </div>
                </header>

                <div className="min-w-0 overflow-x-auto px-5 py-4 sm:px-7 sm:py-6">
                  {!activeSection ? (
                    <EmptyBlock
                      title="Select a section"
                      detail="Choose a section from the table of contents to read its contents."
                    />
                  ) : sectionQuery.isLoading ? (
                    <LoadingBlock rows={7} />
                  ) : sectionQuery.isError ? (
                    <ErrorBlock
                      message={
                        sectionQuery.error instanceof Error
                          ? sectionQuery.error.message
                          : undefined
                      }
                      onRetry={() => void sectionQuery.refetch()}
                    />
                  ) : contentHtml ? (
                    <article
                      className={markdownContentClass}
                      dangerouslySetInnerHTML={{ __html: contentHtml }}
                    />
                  ) : (
                    <EmptyBlock
                      title="Section is empty"
                      detail="No Markdown content was returned for this section."
                    />
                  )}
                </div>
              </>
          </section>
        </div>
      )}
    </div>
  );
}