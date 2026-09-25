import { FormEvent, useMemo, useState } from "react";
import {
  Bot,
  BookOpen,
  ChevronDown,
  CornerDownLeft,
  FileText,
  Lightbulb,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { useGetDeals, usePostChat } from "@workspace/api-client-react";
import {
  Confidence,
  EmptyBlock,
  ErrorBlock,
  formatDate,
} from "@/components/data-ui";

type Message = {
  role: "user" | "assistant";
  text: string;
  confidence?: number;
  sources?: string[];
  records?: string[];
};

const suggested = [
  "What is the current balance of the senior classes?",
  "Summarize the payment priority waterfall.",
  "Which fields need analyst review?",
];

export default function Assistant() {
  const dealsQuery = useGetDeals();
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const chat = usePostChat();
  const selectedDeal = useMemo(
    () => deals.find((deal) => deal.id === dealId),
    [dealId, deals],
  );

  function ask(event?: FormEvent) {
    event?.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || chat.isPending) return;
    setMessages((current) => [...current, { role: "user", text: trimmed }]);
    setQuestion("");
    chat.mutate(
      { data: { question: trimmed, dealId: dealId || null } },
      {
        onSuccess: (response) =>
          setMessages((current) => [
            ...current,
            {
              role: "assistant",
              text: response.answer,
              confidence: response.confidence,
              sources: response.sources,
              records: response.retrievedRecords,
            },
          ]),
      },
    );
  }

  return (
    <div className="space-y-6">
      <section className="animate-rise-in flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="mt-1 display text-[30px] font-semibold tracking-tight">
            Analyst assistant
          </h2>
          <p className="mt-1 max-w-xl text-[13px] text-muted-foreground">
            Ask precise questions across extracted REMIC records. Every answer
            stays anchored to retrieved evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMessages([])}
          data-testid="button-clear-chat"
          className="flex items-center gap-2 self-start rounded-md border border-border bg-card px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
        >
          <RotateCcw size={14} /> New thread
        </button>
      </section>
      <aside className="space-y-4 animate-rise-in stagger-2">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[12px] font-semibold">Deal context</p>
            <span className="mono text-[9px] uppercase tracking-[.12em] text-muted-foreground">
              Optional
            </span>
          </div>
          <div className="relative">
            <select
              value={dealId}
              onChange={(event) => setDealId(event.target.value)}
              data-testid="select-assistant-deal"
              className="h-10 w-full appearance-none rounded-md border border-border bg-background px-3 pr-8 text-[11px] outline-none focus:border-accent"
            >
              <option value="">All indexed transactions</option>
              {deals.map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-3 text-muted-foreground"
            />
          </div>
          {selectedDeal && (
            <div className="mt-3 rounded-md bg-muted/50 p-3">
              <p className="text-[11px] font-semibold">{selectedDeal.name}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {selectedDeal.trustName}
              </p>
              <div className="mt-2 flex justify-between mono text-[9px] text-muted-foreground">
                <span>{selectedDeal.documentCount} docs</span>
                <span>{formatDate(selectedDeal.processedAt)}</span>
              </div>
            </div>
          )}
        </div>
      </aside>
      <div className="grid gap-5 xl:grid-cols-[1fr_310px]">
        <section className="flex min-h-[600px] flex-col overflow-hidden rounded-lg border border-border bg-card animate-rise-in stagger-1">
          <div className="flex items-center justify-between border-b border-border bg-muted/30 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-primary text-primary-foreground">
                <Bot size={18} />
              </div>
              <div>
                <p className="text-[13px] font-semibold">
                  REMIC analysis assistant
                </p>
              </div>
            </div>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto p-5 scrollbar-thin">
            {messages.length === 0 ? (
              <div className="grid min-h-[405px] place-items-center">
                <div className="max-w-md text-center">
                  <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
                    <Lightbulb size={22} />
                  </div>
                  <p className="display text-xl font-semibold">
                    Start with a deal question
                  </p>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                    The assistant will retrieve supporting fields and documents
                    from your selected coverage.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    {suggested.map((item) => (
                      <button
                        type="button"
                        key={item}
                        onClick={() => setQuestion(item)}
                        data-testid={`button-suggestion-${suggested.indexOf(item)}`}
                        className="rounded-md border border-border bg-background px-3 py-2 text-left text-[11px] text-muted-foreground hover:border-accent hover:text-foreground"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-3 ${message.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-muted/45"}`}
                  >
                    <p className="whitespace-pre-wrap text-[12px] leading-relaxed">
                      {message.text}
                    </p>
                    {message.role === "assistant" && (
                      <div className="mt-4 border-t border-border/70 pt-3">
                        {message.confidence !== undefined && (
                          <div className="mb-3 flex items-center gap-2">
                            <span className="text-[10px] text-muted-foreground">
                              Answer confidence
                            </span>
                            <Confidence value={message.confidence} />
                          </div>
                        )}
                        {message.sources?.length ? (
                          <div className="space-y-1.5">
                            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.1em] text-muted-foreground">
                              <BookOpen size={12} /> Sources
                            </p>
                            {message.sources.map((source) => (
                              <p
                                key={source}
                                className="flex items-start gap-1.5 text-[11px] text-foreground/75"
                              >
                                <FileText
                                  size={12}
                                  className="mt-0.5 shrink-0 text-accent"
                                />
                                {source}
                              </p>
                            ))}
                          </div>
                        ) : null}
                        {message.records?.length ? (
                          <div className="mt-3 space-y-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-[.1em] text-muted-foreground">
                              Retrieved records
                            </p>
                            {message.records.map((record) => (
                              <p
                                key={record}
                                className="mono text-[10px] text-foreground/70"
                              >
                                {record}
                              </p>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {chat.isPending && (
              <div className="flex gap-3">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-accent/15 text-accent">
                  <Bot size={15} />
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/45 px-4 py-3">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:240ms]" />
                </div>
              </div>
            )}
            {chat.isError && <ErrorBlock />}
          </div>
          <form onSubmit={ask} className="border-t border-border p-4">
            <div className="flex items-end gap-2 rounded-md border border-border bg-background p-2 focus-within:border-accent">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                data-testid="input-assistant-question"
                rows={2}
                className="min-h-[52px] flex-1 resize-none bg-transparent px-2 py-1 text-[12px] outline-none placeholder:text-muted-foreground"
                placeholder="Ask about classes, collateral, distributions, or source documents..."
              />
              <button
                type="submit"
                disabled={!question.trim() || chat.isPending}
                data-testid="button-send-question"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40 hover:bg-primary/90"
              >
                <Send size={16} />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <CornerDownLeft size={12} /> Enter to ask
              </span>
              <span>Answers cite retrieved records</span>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
