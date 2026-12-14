"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Cpu, CheckCircle2, Sparkles, Layers, Flag, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const BIGGEST_WINS = [
  { title: "Natural-language campaign planning", tag: "Core" },
  { title: "AI-powered audience segmentation", tag: "Core" },
  { title: "AI-generated message variants", tag: "Core" },
  { title: "Channel recommendation engine", tag: "Core" },
  { title: "Human-in-the-loop approval workflow", tag: "Shipped" },
  { title: "Asynchronous callback architecture", tag: "Shipped" },
  { title: "Webhook ingestion pipeline", tag: "Shipped" },
  { title: "Real-time analytics dashboard", tag: "Shipped" },
  { title: "Live telemetry and observability", tag: "Shipped" },
  { title: "Groq + Llama 3.3 integration", tag: "AI" },
  { title: "Successful Vercel deployment", tag: "Infra" },
  { title: "End-to-end AI marketing agent in 3 days", tag: "Milestone" },
];

const AI_ROADMAP = [
  {
    title: "Agentic Multi-Agent Workflows",
    status: "Prototype" as const,
    description:
      "Specialized segment, copy, channel, and analytics agents collaborate autonomously to plan and launch campaigns.",
  },
  {
    title: "Real-time Voice-to-Campaign",
    status: "Coming Soon" as const,
    description:
      "Speak campaign goals aloud — Groq Whisper + realtime APIs convert voice into live campaign briefs instantly.",
  },
  {
    title: "Reasoning Models for Strategy",
    status: "Planning" as const,
    description:
      "Chain-of-thought and tree-of-thought reasoning for deeper multi-step campaign strategy beyond single prompts.",
  },
  {
    title: "Self-Improving Feedback Loops",
    status: "Planning" as const,
    description:
      "Campaign results feed back into model tuning so each launch improves segmentation and copy quality.",
  },
  {
    title: "Autonomous A/B Testing",
    status: "Coming Soon" as const,
    description:
      "AI designs, runs, and declares test winners without manual intervention — faster creative iteration.",
  },
  {
    title: "Knowledge Graph Personalization",
    status: "Prototype" as const,
    description:
      "Semantic links between customers, products, and campaigns power real-time next-best-action recommendations.",
  },
];

const KNOWN_GAPS = [
  "No multi-modal input (text only)",
  "No voice interface for campaign creation",
  "No real-time collaboration (single user)",
  "No A/B testing automation",
  "No predictive send-time optimization",
  "No dynamic creative optimization (DCO)",
  "No cross-campaign learning / feedback loop",
  "No anomaly detection for campaign metrics",
  "No natural language search over customer data",
  "No explainable AI for segment decisions",
  "No automated cohort discovery",
  "No lookalike model training",
  "No real-time budget pacing",
  "No competitive intelligence ingestion",
];

const STATUS_STYLES = {
  Planning: "border-slate-700 bg-slate-900/60 text-slate-400",
  Prototype: "border-indigo-800/60 bg-indigo-950/40 text-indigo-300",
  "Coming Soon": "border-indigo-800/60 bg-indigo-950/40 text-indigo-300",
};


export function AchievementsSection() {
  return (
    <section className="w-full py-12 md:py-16 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-8">
          <p className="text-xs text-indigo-400 mb-2">
            Biggest Wins
          </p>
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            Built in 72 Hours
          </h2>
          <p className="text-slate-400 text-sm mt-2 max-w-2xl">
            Twelve milestones shipped by a single developer — from natural-language planning to live telemetry.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {BIGGEST_WINS.map((win, i) => {
            const isCore = win.tag === "Core";
            const isShipped = win.tag === "Shipped";
            const isAI = win.tag === "AI";
            const isInfra = win.tag === "Infra";
            
            const borderClass = isCore
              ? "border-l-2 border-l-indigo-500 hover:border-indigo-400"
              : isShipped
              ? "border-l-2 border-l-emerald-500 hover:border-emerald-400"
              : isAI
              ? "border-l-2 border-l-cyan-500 hover:border-cyan-400"
              : isInfra
              ? "border-l-2 border-l-orange-500 hover:border-orange-400"
              : "border-l-2 border-l-amber-500 hover:border-amber-400";

            const Icon = isCore
              ? Cpu
              : isShipped
              ? CheckCircle2
              : isAI
              ? Sparkles
              : isInfra
              ? Layers
              : Flag;

            const statusText = isCore
              ? "Platform"
              : isShipped
              ? "Active"
              : isAI
              ? "LLM Node"
              : isInfra
              ? "Vercel"
              : "Goal";

            const statusColor = isCore
              ? "text-indigo-400"
              : isShipped
              ? "text-emerald-400"
              : isAI
              ? "text-cyan-400"
              : isInfra
              ? "text-orange-400"
              : "text-amber-400";

            return (
              <div
                key={win.title}
                className={cn(
                  "group rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition-all duration-300 flex flex-col justify-between min-h-[110px]",
                  borderClass
                )}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[11px] px-2 py-0.5 rounded-full border border-slate-800 text-slate-500 bg-slate-950/40">
                    {win.tag}
                  </span>
                  <Icon size={12} className={statusColor} />
                </div>
                <p className="text-sm text-slate-200 font-medium leading-snug flex-1">
                  <span className="text-slate-600 font-mono text-xs mr-1.5">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {win.title}
                </p>
                <div className="flex justify-end mt-2 pt-1 border-t border-slate-900/30">
                  <span className={cn("text-[8.5px] uppercase tracking-wide", statusColor)}>
                    ● {statusText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function AboutBuilderSection() {
  const experience = [
    "Prompt Engineering Intern at BabyBillion Pvt. Ltd., Bangalore",
    "Contributor to the Spotted app",
    "Participant in GirlScript Summer of Code (GSSoC)",
    "Graduate of CitiBridge Training Program by Citibank",
  ];

  return (
    <section className="w-full py-12 md:py-16 border-t border-white/5 bg-slate-950/40">
      <div className="max-w-7xl mx-auto px-6">
        <div className="border border-slate-800 bg-slate-950/50 p-6 md:p-8 rounded-2xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-600 flex items-center justify-center shadow-xl mb-4">
                <Cpu className="w-10 h-10 text-white animate-pulse" />
              </div>
              <div className="flex flex-col gap-2 items-center md:items-start">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-950 bg-emerald-950/20 text-emerald-400 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  SYSTEM OPERATOR
                </span>
                <span className="text-[10px] font-mono text-slate-500 tracking-wider">
                  NODE ID: <span className="text-indigo-400">0x41697261</span>
                </span>
              </div>
            </div>
            <div className="md:col-span-8 space-y-5">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-2 font-sans tracking-tight">
                  Aira K. Salish
                </h2>
                <p className="text-slate-400 leading-relaxed font-sans text-sm md:text-base">
                  AI &amp; ML student and product builder passionate about creating
                  technology that delivers real-world impact.
                </p>
              </div>
              <ul className="space-y-2">
                {experience.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs md:text-sm text-slate-300 font-mono"
                  >
                    <span className="text-indigo-500 mt-0.5 flex-shrink-0 select-none">▸</span>
                    {item}
                  </li>
                ))}
              </ul>
              <blockquote className="border-l-2 border-indigo-500/50 pl-4 italic text-slate-400 text-sm leading-relaxed font-sans">
                &ldquo;Building AI agents and systems that bridge the gap between
                innovation and execution.&rdquo;
              </blockquote>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const DEMO_SCOPE: { feature: string; status: "Works" | "Simulated" | "Limited" | "Not included"; why: string }[] = [
  {
    feature: "Campaign planning",
    status: "Works",
    why: "Audience, message variants and channel are generated from your goal. Llama 3.3 (via Groq) writes them when an API key is configured; otherwise a rule-based planner does.",
  },
  {
    feature: "Customer import",
    status: "Works",
    why: "Paste customers as JSON or load a sample dataset. Imported customers are added to a built-in sample set.",
  },
  {
    feature: "File upload",
    status: "Not included",
    why: "Spreadsheet exports vary too much to import reliably without a column-mapping step, which was out of scope.",
  },
  {
    feature: "Message delivery",
    status: "Simulated",
    why: "Real WhatsApp, email and SMS sending needs provider accounts, verified senders and paid API keys. A separate channel service mimics a provider by sending delivery webhooks back.",
  },
  {
    feature: "Delivery analytics",
    status: "Limited",
    why: "Data is kept in server memory. On Vercel, requests can hit different server instances, so callbacks may not reach the campaign. It works when run locally with the channel service; a shared database would fix it on Vercel.",
  },
  {
    feature: "Revenue and opportunity figures",
    status: "Simulated",
    why: "Calculated with simple heuristics from the loaded data (for example, 15% of total spend). They illustrate the idea and are not forecasts.",
  },
  {
    feature: "Accounts and saved data",
    status: "Not included",
    why: "Single-user demo with no login. Data resets when the server restarts.",
  },
];

const STATUS_STYLE: Record<string, string> = {
  Works: "text-emerald-300 border-emerald-500/25",
  Simulated: "text-amber-300 border-amber-500/25",
  Limited: "text-amber-300 border-amber-500/25",
  "Not included": "text-slate-400 border-white/10",
};

export function DemoScopeSection() {
  return (
    <section id="about-this-demo" className="scroll-mt-14 w-full py-12 md:py-16 border-t border-white/5">
      <div className="max-w-5xl mx-auto px-6">
        <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">About this demo</h2>
        <p className="mt-2 text-slate-400 max-w-2xl">
          AIRA was built as an engineering take-home. The planning flow is real. A few parts are simulated or left
          out, and the reasons are listed below.
        </p>
        <div className="mt-8 rounded-xl border border-white/10 divide-y divide-white/10 text-sm">
          <div className="hidden md:grid grid-cols-[13rem_7.5rem_1fr] gap-4 px-4 py-3 bg-white/[0.03] text-xs font-medium text-slate-500">
            <span>Feature</span>
            <span>Status</span>
            <span>Why</span>
          </div>
          {DEMO_SCOPE.map((row) => (
            <div key={row.feature} className="grid grid-cols-1 md:grid-cols-[13rem_7.5rem_1fr] gap-x-4 gap-y-2 px-4 py-3">
              <div className="flex items-center justify-between gap-3 md:contents">
                <span className="text-slate-200">{row.feature}</span>
                <span>
                  <span className={cn("inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-xs", STATUS_STYLE[row.status])}>
                    {row.status}
                  </span>
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed">{row.why}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AIRoadmapSection() {
  return (
    <section className="w-full py-12 md:py-16 border-t border-white/5 relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-6 relative">
        <div className="mb-8">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">Roadmap</h2>
          <p className="text-slate-400 mt-2 max-w-2xl">
            Planned work, in rough order of priority.
          </p>
        </div>


        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
          {AI_ROADMAP.map((item) => {
            const isPlanning = item.status === "Planning";
            const isComing = item.status === "Coming Soon";
            const isProto = item.status === "Prototype";

            let badgeStyle = "";
            let cardStyle = "border-slate-800 bg-slate-950/50 hover:border-indigo-500/30";
            
            if (isPlanning) {
              badgeStyle = "border-dashed border-slate-700 bg-slate-900/30 text-slate-500";
              cardStyle = "border-slate-900 bg-slate-950/30 opacity-80 hover:opacity-100 hover:border-slate-700";
            } else if (isComing) {
              badgeStyle = "border-indigo-500/25 bg-indigo-950/40 text-indigo-300";
            } else if (isProto) {
              badgeStyle = "bg-gradient-to-r from-indigo-500/10 to-indigo-500/10 border-indigo-500/30 text-indigo-200";
            }

            return (
              <div
                key={item.title}
                className={cn(
                  "rounded-xl border p-5 transition-all duration-300 hover:-translate-y-0.5",
                  cardStyle
                )}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h3 className="text-sm font-bold text-slate-100 leading-snug font-sans">
                    {item.title}
                  </h3>
                  <span
                    className={cn(
                      "text-[11px] px-2 py-0.5 rounded border flex-shrink-0 flex items-center gap-1 font-medium",
                      badgeStyle
                    )}
                  >
                    {isComing && (
                      <span className="w-1 h-1 rounded-full bg-indigo-400 animate-pulse" />
                    )}
                    {item.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const LIMITATION_GROUPS = [
  {
    title: "Interaction Limitations",
    items: [
      { text: "No multi-modal input (text only)", roadmap: false },
      { text: "No voice interface for campaign creation", roadmap: true },
      { text: "No real-time collaboration (single user)", roadmap: true }
    ]
  },
  {
    title: "Intelligence Constraints",
    items: [
      { text: "No explainable AI for segment decisions", roadmap: false },
      { text: "No automated cohort discovery", roadmap: false },
      { text: "No lookalike model training", roadmap: false },
      { text: "No cross-campaign learning / feedback loop", roadmap: true },
      { text: "No anomaly detection for campaign metrics", roadmap: false }
    ]
  },
  {
    title: "Operational Gaps",
    items: [
      { text: "No A/B testing automation", roadmap: true },
      { text: "No predictive send-time optimization", roadmap: false },
      { text: "No dynamic creative optimization (DCO)", roadmap: false },
      { text: "No real-time budget pacing", roadmap: false },
      { text: "No competitive intelligence ingestion", roadmap: false }
    ]
  }
];

export function KnownLimitationsSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="w-full py-6 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-4 px-4 py-3 rounded-xl border border-slate-800/60 bg-transparent hover:bg-slate-900/30 transition-colors text-left"
        >
          <span className="text-xs text-slate-500 flex items-center gap-2">
            <span>Known Limitations</span>
            <span className="text-[10px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full text-slate-400">
              {LIMITATION_GROUPS.reduce((n, g) => n + g.items.length, 0)} items acknowledged
            </span>
          </span>
          {open ? (
            <ChevronUp size={14} className="text-slate-500 flex-shrink-0" />
          ) : (
            <ChevronDown size={14} className="text-slate-500 flex-shrink-0" />
          )}
        </button>
        {open && (
          <div className="mt-4 p-5 rounded-xl border border-slate-800/40 bg-slate-950/30 animate-fade-in space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {LIMITATION_GROUPS.map((group) => (
                <div key={group.title} className="space-y-3">
                  <h4 className="text-[11px] font-medium text-indigo-400 border-b border-slate-900 pb-1.5">
                    {group.title}
                  </h4>
                  <ul className="space-y-2">
                    {group.items.map((item) => (
                      <li
                        key={item.text}
                        className="text-xs text-slate-500 font-mono flex items-start justify-between gap-2 py-0.5"
                      >
                        <div className="flex gap-2 items-start">
                          <span className="text-slate-700 select-none">—</span>
                          <span className="leading-snug">{item.text}</span>
                        </div>
                        {item.roadmap && (
                          <span className="text-[10px] font-mono text-indigo-400 font-bold border border-indigo-900/40 bg-indigo-950/20 px-1.5 py-0.2 rounded shrink-0 whitespace-nowrap">
                            → Roadmap
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function MegaFooter() {
  return (
    <footer className="w-full border-t border-white/10 mt-16 relative z-30">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-sm text-slate-500">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center text-white text-xs font-semibold">
            A
          </span>
          <span className="font-medium text-slate-300">AIRA</span>
          <span>· Built by Aira K. Salish for the Xeno engineering take-home</span>
        </div>
        <nav className="flex items-center gap-6">
          <a
            href="https://github.com/airasalish/AIRA-AI-Reach-Agent"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-200 transition-colors"
          >
            Source
          </a>
          <a
            href="https://github.com/airasalish/AIRA-AI-Reach-Agent#readme"
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-200 transition-colors"
          >
            Documentation
          </a>
          <a href="#about-this-demo" className="hover:text-slate-200 transition-colors">About this demo</a>
        </nav>
      </div>
    </footer>
  );
}

export function AttributionBar() {
  return (
    <div className="w-full border-t border-slate-900 bg-slate-950/80">
      <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <span>AIRA · Import your own data or use the built-in demo datasets · campaign logic runs live, delivery is simulated</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-emerald-900/60 bg-emerald-950/30 text-emerald-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Groq Llama 3.3
          </span>
        </div>
      </div>
    </div>
  );
}