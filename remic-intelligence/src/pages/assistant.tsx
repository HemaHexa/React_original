import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { jsPDF } from "jspdf";
import MarkdownIt from "markdown-it";
import { Bot, Download, Lightbulb, RotateCcw, Send } from "lucide-react";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/components/data-ui";
import { formatDate } from "@/lib/formatters";
import { listDeals, postChat } from "@/lib/remic-api";

type Message = {
  role: "user" | "assistant";
  text: string;
  dealIds?: string[];
  model?: string;
};

const markdownParser = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
});

const assistantMarkdownClass = [
  "assistant-md overflow-x-auto text-[13px] leading-[1.7] text-foreground",
  "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
  "[&_a]:font-medium [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2",
  "[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-accent/60 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
  "[&_code]:rounded [&_code]:bg-background/80 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12px]",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[12px] [&_pre_code]:leading-relaxed",
  "[&_em]:italic",
  "[&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-[18px] [&_h1]:font-semibold [&_h1]:tracking-tight",
  "[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:tracking-tight",
  "[&_h3]:mb-1.5 [&_h3]:mt-3.5 [&_h3]:text-[14px] [&_h3]:font-semibold",
  "[&_h4]:mb-1.5 [&_h4]:mt-3 [&_h4]:text-[13px] [&_h4]:font-semibold",
  "[&_hr]:my-4 [&_hr]:border-border",
  "[&_li]:my-1 [&_li]:pl-1",
  "[&_li>p]:my-1",
  "[&_ol]:my-2.5 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_p]:my-2.5",
  "[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border/70 [&_pre]:bg-[#101b28] [&_pre]:p-3.5 [&_pre]:text-[#b9e7d9]",
  "[&_strong]:font-semibold",
  "[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:overflow-hidden [&_table]:rounded-md [&_table]:text-left [&_table]:text-[12px]",
  "[&_td]:align-top [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5",
  "[&_th]:border [&_th]:border-border [&_th]:bg-background/70 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:font-semibold",
  "[&_ul]:my-2.5 [&_ul]:list-disc [&_ul]:pl-5",
].join(" ");

const recommendationHeading =
  /(?:^|\n)\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*Next question recommendations\s*:?\s*(?:\*\*|__)?\s*(?:\n|$)/i;

function cleanRecommendationLine(line: string) {
  return line
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "")
    .replace(/^\*\*(.+)\*\*$/, "$1")
    .replace(/^__(.+)__$/, "$1")
    .replace(/^_(.+)_$/, "$1")
    .replace(/^`(.+)`$/, "$1")
    .trim();
}

function splitAnswerAndRecommendations(text: string): {
  answer: string;
  recommendations: string[];
} {
  const match = recommendationHeading.exec(text);
  if (!match || match.index === undefined) {
    return { answer: text, recommendations: [] };
  }

  const answer = text.slice(0, match.index).trimEnd();
  const block = text.slice(match.index + match[0].length);
  const recommendations = block
    .split("\n")
    .map(cleanRecommendationLine)
    .filter((line) => line.length > 0 && !recommendationHeading.test(line));

  return { answer, recommendations };
}

function renderAssistantMarkdown(text: string) {
  return DOMPurify.sanitize(markdownParser.render(text), {
    USE_PROFILES: { html: true },
  });
}

function AssistantMessage({
  text,
  onAsk,
  disabled,
}: {
  text: string;
  onAsk: (query: string) => void;
  disabled?: boolean;
}) {
  const { answer, recommendations } = useMemo(
    () => splitAnswerAndRecommendations(text),
    [text],
  );
  const html = useMemo(() => renderAssistantMarkdown(answer), [answer]);

  return (
    <div className="space-y-3">
      <div
        className={assistantMarkdownClass}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {recommendations.length > 0 && (
        <div className="border-t border-border/70 pt-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
            Next question recommendations
          </p>
          <div className="flex flex-col gap-2">
            {recommendations.map((item, index) => (
              <button
                type="button"
                key={`${item}-${index}`}
                onClick={() => onAsk(item)}
                disabled={disabled}
                data-testid={`button-recommendation-${index}`}
                className="rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-left text-[12px] text-foreground transition-colors hover:border-accent hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const suggested = [
  "What is the deal size and settlement date?",
  "What are the top investor risk considerations flagged in this supplement?",
  "List the classes and their original balances.",
];

function downloadChatPdf(messages: Message[], dealLabel: string) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const marginX = 48;
  const maxWidth = 516;
  let y = 56;

  const ensureSpace = (needed: number) => {
    if (y + needed > 742) {
      doc.addPage();
      y = 56;
    }
  };

  const writeWrapped = (
    value: string,
    options: { fontSize?: number; fontStyle?: "normal" | "bold"; color?: [number, number, number]; gap?: number } = {},
  ) => {
    const fontSize = options.fontSize ?? 11;
    const fontStyle = options.fontStyle ?? "normal";
    const color = options.color ?? [30, 41, 59];
    const gap = options.gap ?? 8;
    doc.setFont("helvetica", fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(value, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(fontSize + 4);
      doc.text(line, marginX, y);
      y += fontSize + 4;
    }
    y += gap;
  };

  writeWrapped("REMIC Analyst Assistant", {
    fontSize: 18,
    fontStyle: "bold",
    gap: 4,
  });
  writeWrapped(`Deal context: ${dealLabel}`, {
    fontSize: 10,
    color: [100, 116, 139],
    gap: 2,
  });
  writeWrapped(`Exported ${new Date().toLocaleString()}`, {
    fontSize: 10,
    color: [100, 116, 139],
    gap: 16,
  });

  if (messages.length === 0) {
    writeWrapped("No messages in this thread.");
  } else {
    messages.forEach((message, index) => {
      const label = message.role === "user" ? "You" : "Assistant";
      writeWrapped(`${index + 1}. ${label}`, {
        fontSize: 12,
        fontStyle: "bold",
        gap: 4,
      });
      writeWrapped(message.text.replace(/\s+\n/g, "\n").trim(), {
        fontSize: 11,
        gap: 14,
      });
    });
  }

  doc.save(`remic-chat-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export default function Assistant() {
  const dealsQuery = useQuery({ queryKey: ["deals"], queryFn: listDeals });
  const deals = dealsQuery.data ?? [];
  const [dealId, setDealId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chat = useMutation({
    mutationFn: ({
      query,
      dealId,
      history,
    }: {
      query: string;
      dealId?: string;
      history: { role: "user" | "assistant"; content: string }[];
    }) => postChat(query, dealId, history),
  });

  const selectedDeal = useMemo(
    () => deals.find((deal) => deal.deal_id === dealId),
    [dealId, deals],
  );

  const dealOptions = useMemo(
    () =>
      deals.map((deal) => ({
        id: deal.deal_id,
        label: deal.deal_name ?? deal.deal_id,
      })),
    [deals],
  );

  const dealLabel = selectedDeal
    ? (selectedDeal.deal_name ?? selectedDeal.deal_id)
    : "All indexed transactions";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, chat.isPending]);

  function ask(rawQuery?: string, event?: FormEvent) {
    event?.preventDefault();
    const trimmed = (typeof rawQuery === "string" ? rawQuery : question).trim();
    if (!trimmed || chat.isPending) return;
    const history = messages.map((message) => ({
      role: message.role,
      content: message.text,
    }));
    setMessages((current) => [...current, { role: "user", text: trimmed }]);
    setQuestion("");
    chat.mutate(
      { query: trimmed, dealId: dealId || undefined, history },
      {
        onSuccess: (response) =>
          setMessages((current) => [
            ...current,
            {
              role: "assistant",
              text: response.answer,
              dealIds: response.deal_ids,
              model: response.model,
            },
          ]),
        onError: (error) =>
          setMessages((current) => [
            ...current,
            {
              role: "assistant",
              text:
                error instanceof Error
                  ? `Chat failed: ${error.message}`
                  : "Chat failed.",
            },
          ]),
      },
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      ask();
    }
  }

  if (dealsQuery.isLoading) return <LoadingBlock rows={4} />;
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
    <div className="flex h-[calc(100dvh-76px-3rem)] min-h-0 flex-col lg:h-[calc(100dvh-76px-4rem)]">
      <div className="flex shrink-0 items-center justify-between gap-3 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
            <Bot size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold">REMIC assistant</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {selectedDeal
                ? `Scoped to ${selectedDeal.deal_name ?? selectedDeal.deal_id}`
                : "Scoped to all indexed transactions"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => downloadChatPdf(messages, dealLabel)}
            disabled={messages.length === 0}
            data-testid="button-download-chat"
            className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={14} /> Download PDF
          </button>
          <button
            type="button"
            onClick={() => setMessages([])}
            data-testid="button-clear-chat"
            className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
          >
            <RotateCcw size={14} /> New thread
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="grid min-h-[360px] place-items-center">
            <div className="max-w-md text-center">
              <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
                <Lightbulb size={22} />
              </div>
              <p className="display text-xl font-semibold">
                Start with a deal question
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
                Choose a deal context in the composer below, then ask about
                classes, collateral, or payment rules.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {suggested.map((item, index) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => ask(item)}
                    disabled={chat.isPending}
                    data-testid={`button-suggestion-${index}`}
                    className="rounded-md border border-border bg-background px-3 py-2 text-left text-[11px] text-muted-foreground hover:border-accent hover:text-foreground disabled:opacity-50"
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
                {message.role === "assistant" ? (
                  <AssistantMessage
                    text={message.text}
                    onAsk={ask}
                    disabled={chat.isPending}
                  />
                ) : (
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                    {message.text}
                  </p>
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
        {!deals.length && (
          <EmptyBlock
            title="No deals loaded"
            detail="Load the database before chatting."
          />
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={(event) => ask(undefined, event)} className="shrink-0 border-t border-border pt-4">
        <div className="rounded-md border border-border bg-background focus-within:border-accent">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-[.12em] text-muted-foreground">
              Deal context
            </span>
            <select
              value={dealId}
              onChange={(event) => setDealId(event.target.value)}
              data-testid="select-assistant-deal"
              className="h-8 min-w-[220px] flex-1 rounded-md border border-border bg-card px-2.5 text-[11px] outline-none focus:border-accent"
            >
              <option value="">All Deals</option>
              {dealOptions.map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.label}
                </option>
              ))}
            </select>
            {selectedDeal && (
              <span className="mono text-[9px] text-muted-foreground">
                {selectedDeal.tranche_count ?? 0} classes ·{" "}
                {formatDate(selectedDeal.loaded_at ?? undefined)}
              </span>
            )}
          </div>
          <div className="flex items-end gap-2 p-2">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={onKeyDown}
              data-testid="input-assistant-question"
              rows={2}
              className="min-h-[52px] flex-1 resize-none bg-transparent px-2 py-1 text-[12px] outline-none placeholder:text-muted-foreground"
              placeholder="Ask about classes, collateral, distributions, or payment rules..."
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
        </div>
      </form>
    </div>
  );
}
