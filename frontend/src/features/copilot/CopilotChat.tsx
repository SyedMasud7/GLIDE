import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Activity, ArrowRight, Bot, Send, Sparkles, Trash2, User } from "lucide-react";
import { Link } from "react-router-dom";
import {
  clearCopilotState,
  generateId,
  loadCopilotState,
  saveCopilotState,
  type CopilotMessage,
} from "../../lib/data/copilot";

interface CopilotChatProps {
  /** Keeps the conversation of each account apart. */
  storageId: string;
  title: string;
  subtitle: string;
  greeting: string;
  introduction: string;
  prompts: string[];
  notice?: string | null;
  /** Answers a question, given the messages before it. */
  answer: (question: string, history: CopilotMessage[]) => Promise<CopilotMessage>;
  /** Shows a message in its own way; return nothing for the usual text. */
  renderMessage?: (message: CopilotMessage) => React.ReactNode;
}

const createMessage = (role: CopilotMessage["role"], content: string): CopilotMessage => ({
  id: generateId(),
  role,
  content,
  timestamp: Date.now(),
});

/** The chat window that both portals share. */
export function CopilotChat({
  storageId,
  title,
  subtitle,
  greeting,
  introduction,
  prompts,
  notice,
  answer,
  renderMessage,
}: CopilotChatProps) {
  const [messages, setMessages] = useState(() => loadCopilotState(storageId).messages);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change or loading state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const show = (next: CopilotMessage[]) => {
    setMessages(next);
    saveCopilotState(storageId, { messages: next });
  };

  const handleClear = () => {
    clearCopilotState(storageId);
    setMessages([]);
  };

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const asked = [...messages, createMessage("user", text)];
    show(asked);
    setInputValue("");
    setIsLoading(true);
    try {
      show([...asked, await answer(text, messages)]);
    } catch (e) {
      console.error(e);
      show([
        ...asked,
        createMessage("assistant", "I encountered an error processing your request. Please try again."),
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend(inputValue);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto h-[calc(100vh-4rem)] flex flex-col relative z-0">
      {/* Background Depth */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 blur-[150px] rounded-full pointer-events-none -z-10" />

      <header className="mb-6 shrink-0 text-center flex flex-col items-center relative">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 mb-4 shadow-sm relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-primary/10 animate-pulse" />
          <Sparkles className="w-5 h-5 text-primary relative z-10" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl font-bold tracking-tight mb-2"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground text-sm max-w-md"
        >
          {subtitle}
        </motion.p>
        {notice && (
          <p className="text-xs text-amber-600 mt-2" role="status">
            {notice}
          </p>
        )}

        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="absolute right-0 top-0 p-2 text-muted-foreground hover:text-destructive transition-colors rounded-lg hover:bg-destructive/10"
            title="Clear Conversation"
            aria-label="Clear Conversation"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </header>

      <div className="flex-1 w-full mx-auto flex flex-col min-h-0">
        {/* Chat Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex-1 level-3 rounded-[2rem] rounded-b-none border border-border border-b-0 overflow-hidden flex flex-col relative"
        >
          <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 relative z-10 scroll-smooth">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground max-w-md mx-auto space-y-4">
                <Bot className="w-12 h-12 text-primary/40 mb-2" />
                <h3 className="text-lg font-semibold text-foreground">{greeting}</h3>
                <p className="text-sm">{introduction}</p>
              </div>
            ) : (
              messages.map((msg, index) => (
                <Message key={msg.id} role={msg.role} delay={0.1}>
                  {renderMessage?.(msg) || <FormattedText content={msg.content} />}
                  {msg.link && (
                    <Link
                      to={msg.link.to}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      {msg.link.label} <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  {msg.suggestions && index === messages.length - 1 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {msg.suggestions.map((text) => (
                        <PromptChip key={text} text={text} onClick={() => handleSend(text)} />
                      ))}
                    </div>
                  )}
                </Message>
              ))
            )}

            {/* Typing Indicator */}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3 text-muted-foreground text-xs font-mono px-4 mt-8"
              >
                <Activity className="w-3 h-3 animate-pulse text-primary" />
                <span>Copilot is typing…</span>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </motion.div>

        {/* Input Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="level-3 border border-border border-t-0 rounded-[2rem] rounded-t-none p-4 z-20 pb-6"
        >
          {/* Suggested Prompts */}
          <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar px-2">
            {prompts.map((text) => (
              <PromptChip key={text} text={text} onClick={() => handleSend(text)} />
            ))}
          </div>

          <div className="relative group px-2">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-emerald-500/20 rounded-2xl blur-md opacity-0 group-focus-within:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative flex items-center bg-background rounded-2xl overflow-hidden border border-border focus-within:border-primary/50 transition-colors shadow-sm">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                aria-label="Message Copilot"
                placeholder="Message Copilot..."
                className="w-full pl-6 pr-16 py-4 bg-transparent border-none focus:outline-none focus:ring-0 text-foreground placeholder:text-muted-foreground text-sm"
              />
              <button
                onClick={() => handleSend(inputValue)}
                disabled={!inputValue.trim() || isLoading}
                aria-label="Send message"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm group/btn"
              >
                <Send className="w-4 h-4 translate-x-[-1px] translate-y-[1px] group-hover/btn:translate-x-[1px] group-hover/btn:translate-y-[-1px] transition-transform" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Message({
  role,
  children,
  delay,
}: {
  role: "user" | "assistant";
  children: React.ReactNode;
  delay: number;
}) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 300, damping: 25 }}
      className={`flex gap-4 max-w-[85%] md:max-w-[75%] ${isUser ? "ml-auto flex-row-reverse" : ""}`}
    >
      <div
        className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 border shadow-sm relative overflow-hidden mt-1 ${
          isUser ? "bg-muted border-border text-foreground" : "bg-primary/10 border-primary/20 text-primary"
        }`}
      >
        {!isUser && <div className="absolute inset-0 bg-primary/5 animate-pulse" />}
        {isUser ? (
          <User className="w-4 h-4 md:w-5 md:h-5 relative z-10" />
        ) : (
          <Bot className="w-4 h-4 md:w-5 md:h-5 relative z-10" />
        )}
      </div>
      <div
        className={`p-5 rounded-2xl text-[13px] md:text-sm leading-relaxed shadow-sm ${
          isUser
            ? "bg-foreground text-background rounded-tr-sm border border-foreground/10"
            : "bg-card text-foreground/90 border border-border rounded-tl-sm"
        }`}
      >
        {children}
      </div>
    </motion.div>
  );
}

/** Shows **bold** and *italic* text. */
function FormattedText({ content }: { content: string }) {
  const parts = content.split(/(\*\*.*?\*\*|\*.*?\*)/g);

  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="text-foreground">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return part;
      })}
    </p>
  );
}

function PromptChip({ text, icon, onClick }: { text: string; icon?: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="whitespace-nowrap px-4 py-2 bg-muted/30 border border-border rounded-full text-xs font-medium text-foreground/70 hover:text-foreground hover:bg-muted hover:border-border/80 transition-all flex items-center gap-2"
    >
      {icon}
      {text}
    </button>
  );
}
