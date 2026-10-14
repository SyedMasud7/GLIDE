import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { Sparkles, Send, User, Bot, Command, Target, BookOpen, ArrowRight, Trash2, Activity } from "lucide-react"
import { Link } from "react-router-dom"
import { useAuth } from "../lib/useAuth"
import type { UserProfile } from "../lib/auth"
import { careerService } from "../lib/api/services/careerService"
import { marketService } from "../lib/api/services/marketService"

import { 
  loadCopilotState, 
  saveCopilotState, 
  clearCopilotState, 
  generateId, 
  simulateCopilotResponse,
  type CopilotMessage,
  type CopilotState,
  type CopilotContext
} from "../lib/data/copilot"

export function AICopilot() {
  const { profile, individualSession } = useAuth()
  const userProfile = (profile as UserProfile) || {}
  const targetCareer = userProfile.targetCareer || ""
  const targetCareerLabel = targetCareer || "your selected career"
  const userDomain = userProfile.careerDomain || ""
  const userDomainLabel = userDomain || "your current domain"
  const accountId = individualSession?.accountId || "demo"

  const [copilotState, setCopilotState] = useState<CopilotState>(() => loadCopilotState(accountId))
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [careerMatchScore, setCareerMatchScore] = useState<number | null>(null)
  const [marketProviderStatus, setMarketProviderStatus] = useState<string | undefined>(undefined)
  const [copilotContext, setCopilotContext] = useState<CopilotContext>({})
  const [contextError, setContextError] = useState<string | null>(null)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when messages change or loading state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [copilotState.messages, isLoading])

  useEffect(() => {
    let cancelled = false
    if (!userProfile.targetCareer) {
      return () => { cancelled = true }
    }

    const context = { targetCareer, careerDomain: userDomain, skills: userProfile.skills || [] }
    Promise.allSettled([
      careerService.getCareerRecommendations(context),
      careerService.getSkillGaps(context),
      careerService.getNextBestMoves(context),
      careerService.getLearningRoadmap(context),
      careerService.getProjectTemplates(context),
    ]).then(([careersResult, gapsResult, movesResult, roadmapResult, projectsResult]) => {
      if (cancelled) return
      const careers = careersResult.status === 'fulfilled' ? careersResult.value : []
      const target = careers.find((career) => (career.role || career.title || '').toLowerCase() === targetCareer.toLowerCase())
      setCareerMatchScore(target?.matchScore ?? null)
      setCopilotContext({
        loading: false,
        skillGaps: gapsResult.status === 'fulfilled' ? gapsResult.value : [],
        nextBestMoves: movesResult.status === 'fulfilled' ? movesResult.value : [],
        roadmapRecommendations: roadmapResult.status === 'fulfilled' ? roadmapResult.value.recommendations : [],
        projectRecommendations: projectsResult.status === 'fulfilled' ? projectsResult.value : [],
      })
      if ([careersResult, gapsResult, movesResult, roadmapResult, projectsResult].some((result) => result.status === 'rejected')) {
        setContextError('Some profile intelligence is unavailable; responses will use the data that loaded successfully.')
      }
    })

    if (userProfile.location) {
      marketService.getMarketPulse({ city: userProfile.location, career: targetCareer, domain: userDomain })
        .then((market) => {
        if (!cancelled) setMarketProviderStatus(market.providerStatus)
        })
        .catch(() => {
          if (!cancelled) setMarketProviderStatus('no_data')
        })
    }

    return () => { cancelled = true }
  }, [targetCareer, userDomain, userProfile.targetCareer, userProfile.location, userProfile.skills])

  const handleClear = () => {
    clearCopilotState(accountId)
    setCopilotState({ messages: [] })
  }

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: CopilotMessage = {
      id: generateId(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    const newMessages = [...copilotState.messages, userMessage];
    const newState = { messages: newMessages };
    
    setCopilotState(newState);
    saveCopilotState(accountId, newState);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await simulateCopilotResponse(text, userDomainLabel, targetCareerLabel, copilotContext);
      const finalMessages = [...newMessages, response];
      const finalState = { messages: finalMessages };
      setCopilotState(finalState);
      saveCopilotState(accountId, finalState);
    } catch (e) {
      console.error(e);
      // fallback error message
      const errorMsg: CopilotMessage = {
        id: generateId(),
        role: 'assistant',
        content: "I encountered an error processing your request. Please try again.",
        timestamp: Date.now()
      };
      const finalMessages = [...newMessages, errorMsg];
      const finalState = { messages: finalMessages };
      setCopilotState(finalState);
      saveCopilotState(accountId, finalState);
    } finally {
      setIsLoading(false);
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend(inputValue);
    }
  }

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
          Career Copilot
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground text-sm max-w-md"
        >
          Conversational access to your profile evidence, recommendations and source-labelled market context.
        </motion.p>
        {copilotContext.loading && <p className="text-xs text-muted-foreground mt-2">Loading your profile context…</p>}
        {contextError && <p className="text-xs text-amber-600 mt-2" role="status">{contextError}</p>}
        
        {copilotState.messages.length > 0 && (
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
            
            {copilotState.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground max-w-md mx-auto space-y-4">
                <Bot className="w-12 h-12 text-primary/40 mb-2" />
                <h3 className="text-lg font-semibold text-foreground">How can I help you today?</h3>
                <p className="text-sm">I can analyze your skill gaps, suggest learning sprints, review your portfolio, or help you understand your career match.</p>
              </div>
            ) : (
              copilotState.messages.map((msg) => (
                <Message 
                  key={msg.id}
                  role={msg.role}
                  delay={0.1}
                >
                  <MessageContent content={msg.content} targetCareer={targetCareerLabel} matchScore={userProfile.targetCareer ? careerMatchScore : null} marketProviderStatus={userProfile.location ? marketProviderStatus : 'no_data'} />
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
                <span>Copilot is analyzing context...</span>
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
            <PromptChip text={`Analyze my skill gap for ${targetCareerLabel}`} onClick={() => handleSend(`Analyze my skill gap for ${targetCareerLabel}`)} icon={<Command className="w-3 h-3" />} />
            <PromptChip text="Generate SQL Learning Sprint" onClick={() => handleSend("Generate SQL Learning Sprint")} />
            <PromptChip text="Suggest my next move" onClick={() => handleSend("Suggest my next move")} />
            <PromptChip text="Review my portfolio" onClick={() => handleSend("Review my portfolio")} />
          </div>

          <div className="relative group px-2">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-emerald-500/20 rounded-2xl blur-md opacity-0 group-focus-within:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative flex items-center bg-background rounded-2xl overflow-hidden border border-border focus-within:border-primary/50 transition-colors shadow-sm">
              <input 
                type="text" 
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message Copilot..." 
                className="w-full pl-6 pr-16 py-4 bg-transparent border-none focus:outline-none focus:ring-0 text-foreground placeholder:text-muted-foreground text-sm"
              />
              <button 
                onClick={() => handleSend(inputValue)}
                disabled={!inputValue.trim() || isLoading}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm group/btn"
              >
                <Send className="w-4 h-4 translate-x-[-1px] translate-y-[1px] group-hover/btn:translate-x-[1px] group-hover/btn:translate-y-[-1px] transition-transform" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function Message({ role, children, delay }: { role: 'user' | 'assistant', children: React.ReactNode, delay: number }) {
  const isUser = role === 'user'
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 300, damping: 25 }}
      className={`flex gap-4 max-w-[85%] md:max-w-[75%] ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
    >
      <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 border shadow-sm relative overflow-hidden mt-1 ${
        isUser 
          ? 'bg-muted border-border text-foreground' 
          : 'bg-primary/10 border-primary/20 text-primary'
      }`}>
        {!isUser && <div className="absolute inset-0 bg-primary/5 animate-pulse" />}
        {isUser ? <User className="w-4 h-4 md:w-5 md:h-5 relative z-10" /> : <Bot className="w-4 h-4 md:w-5 md:h-5 relative z-10" />}
      </div>
      <div className={`p-5 rounded-2xl text-[13px] md:text-sm leading-relaxed shadow-sm ${
        isUser 
          ? 'bg-foreground text-background rounded-tr-sm border border-foreground/10' 
          : 'bg-card text-foreground/90 border border-border rounded-tl-sm'
      }`}>
        {children}
      </div>
    </motion.div>
  )
}

function MessageContent({ content, targetCareer, matchScore, marketProviderStatus }: { content: string, targetCareer: string, matchScore: number | null, marketProviderStatus?: string }) {
  // Parse special tokens
  if (content.includes("[CARD:TARGET_CAREER]")) {
    const textPart = content.replace("[CARD:TARGET_CAREER]", "").trim();
    return (
      <div className="flex flex-col gap-4">
        <p className="whitespace-pre-wrap">{textPart}</p>
        <div className="p-4 rounded-xl bg-background border border-border/50 shadow-sm flex flex-col sm:flex-row items-center gap-4 hover:border-border transition-colors">
            <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Target className="w-6 h-6" />
            </div>
            <div className="flex-1 text-left">
              <h4 className="font-bold text-sm">{targetCareer}</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {matchScore == null ? 'Profile match unavailable' : `${Math.round(matchScore)}% Profile Match`} • {marketStatusLabel(marketProviderStatus)}
              </p>
            </div>
            <Link to="/app/careers" className="px-4 py-2 bg-foreground text-background text-xs font-semibold rounded-lg shrink-0 w-full sm:w-auto text-center hover:bg-foreground/90 transition-colors">
              View Vector
            </Link>
        </div>
      </div>
    )
  }

  if (content.includes("[CARD:LEARNING_SPRINT]")) {
    const textPart = content.replace("[CARD:LEARNING_SPRINT]", "").trim();
    return (
      <div className="flex flex-col gap-4">
        <p className="whitespace-pre-wrap">{textPart}</p>
        <div className="p-5 rounded-2xl bg-gradient-to-br from-primary/5 to-emerald-500/5 border border-primary/10 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-background shadow-sm border border-border flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div>
                  <h4 className="font-bold text-sm">Advanced Skill Sprint</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">14 Days • 2 Hrs/Day • Interview Prep</p>
              </div>
            </div>
            <div className="w-full bg-background rounded-full h-1.5 overflow-hidden">
              <div className="w-[10%] h-full bg-primary rounded-full" />
            </div>
            <button className="w-full py-2.5 bg-background border border-border hover:border-primary/50 text-foreground text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all group">
              Start Sprint <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform text-muted-foreground" />
            </button>
        </div>
      </div>
    )
  }
  
  // Basic markdown-like rendering for bold text (limited demo parsing)
  const parts = content.split(/(\*\*.*?\*\*|\*.*?\*)/g);
  
  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="text-foreground">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return <em key={i}>{part.slice(1, -1)}</em>;
        }
        return part;
      })}
    </p>
  )
}

function marketStatusLabel(status?: string): string {
  if (status === 'verified_live') return 'Verified market provider'
  if (status === 'mixed') return 'Mixed provider/reference data'
  if (status) return 'Reference/simulation market data'
  return 'Market status unavailable'
}

function PromptChip({ text, icon, onClick }: { text: string, icon?: React.ReactNode, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="whitespace-nowrap px-4 py-2 bg-muted/30 border border-border rounded-full text-xs font-medium text-foreground/70 hover:text-foreground hover:bg-muted hover:border-border/80 transition-all flex items-center gap-2"
    >
      {icon}
      {text}
    </button>
  )
}
