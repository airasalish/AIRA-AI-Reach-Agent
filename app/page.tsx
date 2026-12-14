"use client";

/**
 * AIRA — AI Reach Agent
 * Main application page.
 *
 * Flow:
 * 1. User types a natural-language campaign goal
 * 2. Client POSTs to /api/agent/run (→ server fakes AI reasoning)
 * 3. Agent thinking panel animates through steps in real-time (SSE-ready,
 * currently polls via optimistic UI with local step progression)
 * 4. Results appear: audience segment, message variants, chosen channel
 * 5. User approves → POST /api/campaigns/launch → analytics surface
 */

import { useState, useRef, useCallback, useEffect, Fragment } from "react";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import TelemetryDashboard from "@/components/TelemetryDashboard";
import { GuidedDemoSystem } from "@/components/GuidedDemoSystem";
import BusinessOnboardingPortal from "@/components/BusinessOnboardingPortal";
import TopCustomerSpotlight from "@/components/TopCustomerSpotlight";
import {
  AboutBuilderSection,
  AIRoadmapSection,
  KnownLimitationsSection,
  DemoScopeSection,
  MegaFooter,
} from "@/components/AiraShowcaseSections";
import { SEED_SUGGESTIONS, type CampaignSuggestion } from "@/lib/campaign-suggestions";
import {
  Sparkles,
  Brain,
  Users,
  MessageSquare,
  Radio,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Zap,
  TrendingUp,
  ArrowRight,
  Copy,
  RefreshCw,
  BarChart3,
  Send,
  Phone,
  Mail,
  Bell,
  Terminal as TerminalIcon,
  ChevronDown,
} from "lucide-react";
import { cn, formatINR, formatPct } from "@/lib/utils";
import type {
  Campaign,
  AgentStep,
  MessageVariant,
  CampaignChannel,
  CampaignAnalytics,
} from "@/lib/types";
import CallbackTerminal from "@/components/CallbackTerminal";
import { DemoNote } from "@/components/DemoNote";


// ─── Types ────────────────────────────────────────────────────────────────────

type AppPhase =
  | "idle"          // waiting for goal input
  | "thinking"       // agent running
  | "review"         // agent done, awaiting approval
  | "launching"      // campaign being launched
  | "results";       // analytics shown

// Local step animation — mirrors AgentThinkingStep on the server
const THINKING_STEPS: Omit<AgentStep, "status" | "startedAt" | "completedAt">[] = [
  {
    id: "parsing_goal",
    label: "Parsing campaign goal",
    detail: "Extracting intent, target behaviour, and success criteria from your input…",
  },
  {
    id: "analyzing_customers",
    label: "Analysing customer base",
    detail: "Scanning 250 customers × purchase history, engagement scores, and recency signals…",
  },
  {
    id: "building_segment",
    label: "Building audience segment",
    detail: "Applying RFM filters and behavioural tags to surface the highest-value cohort…",
  },
  {
    id: "drafting_messages",
    label: "Drafting message variants",
    detail: "Generating three channel-specific copy variants with tone and CTA optimisation…",
  },
  {
    id: "selecting_channel",
    label: "Selecting optimal channel",
    detail: "Comparing open-rate priors across Email / SMS / WhatsApp / Push for this segment…",
  },
  {
    id: "finalizing",
    label: "Finalising campaign brief",
    detail: "Packaging audience, message, channel, and confidence score into a launch-ready plan…",
  },
];

// Step durations in ms — intentionally visible for demo effect
const STEP_DURATIONS = [1200, 1800, 1600, 2000, 1400, 1000];

const CHANNEL_ICONS: Record<CampaignChannel, React.ElementType> = {
  email: Mail,
  sms: Phone,
  whatsapp: Send,
  push: Bell,
};

const CHANNEL_COLORS: Record<CampaignChannel, string> = {
  email: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  sms: "text-green-400 bg-green-400/10 border-green-400/20",
  whatsapp: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  push: "text-orange-400 bg-orange-400/10 border-orange-400/20",
};

// Example goal prompts for quick-fill
const EXAMPLE_GOALS: { label: string; text: string }[] = [
  { label: "Win-back lapsed customers", text: "Re-engage customers who haven't bought in 90+ days with a personalized discount" },
  { label: "VIP early access", text: "Drive repeat purchases from our Gold-tier members with an exclusive early access offer" },
  { label: "Convert first-timers", text: "Convert first-time buyers into loyal customers by highlighting our loyalty programme" },
  { label: "Platinum win-back", text: "Win back lapsed platinum customers before the end-of-season sale" },
];

interface PipelineChannelCard {
  type: "email" | "whatsapp" | "sms";
  message: string;
  productLabel: string;
}

interface PipelineData {
  dossier: {
    name: string;
    avatar: string;
    location: string;
    ltv: string;
    preferredChannels: string;
    tiers: string[];
    insight: string;
    path: string;
  };
  insights: string[];
  timeline: { label: string; time: string }[];
  channels: PipelineChannelCard[];
  engineStatus: string;
}

// ─── Subcomponents ────────────────────────────────────────────────────────────

function ThinkingDots() {
  return (
    <span className="ml-2 text-xs text-slate-500">
      <span>Working</span>
    </span>
  );
}

function StepIndicator({
  step,
  index,
  currentIndex,
}: {
  step: Omit<AgentStep, "status" | "startedAt" | "completedAt">;
  index: number;
  currentIndex: number;
}) {
  const isDone = index < currentIndex;
  const isActive = index === currentIndex;
  const isPending = index > currentIndex;

  return (
    <div
      className={cn(
        "flex items-start gap-3 py-3.5 px-4 rounded-xl transition-all duration-500 border",
        isActive
          ? "bg-indigo-950/10 border-indigo-500/30"
          : "border-transparent",
        isDone && "opacity-60",
        isPending && "opacity-25"
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-all duration-300 border",
          isDone && "bg-emerald-950/40 border-emerald-500/30 text-emerald-400",
          isActive && "bg-indigo-950/80 border-indigo-400/50 text-indigo-300",
          isPending && "bg-slate-950/40 border-slate-900 text-slate-600"
        )}
      >
        {isDone ? (
          <CheckCircle2 size={13} />
        ) : isActive ? (
          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
        ) : (
          <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
        )}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0 pt-0.5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "text-sm transition-colors",
              isActive ? "text-white" : isDone ? "text-slate-300" : "text-slate-500"
            )}
          >
            {step.label}
          </span>
          {isActive && <ThinkingDots />}
        </div>
        {isActive && step.detail && (
          <p className="text-sm text-slate-400 mt-1 leading-relaxed animate-fade-in">
            {step.detail}
          </p>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  color = "accent",
  delay = 0,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: "accent" | "success" | "warning";
  delay?: number;
}) {
  const colorMap = {
    accent: "text-white",
    success: "text-white",
    warning: "text-white",
  };
  return (
    <div
      className={cn(
        "glass-panel rounded-xl p-4 animate-slide-up",
        `delay-${delay}`
      )}
    >
      <p className="text-xs font-medium text-slate-500 mb-2">{label}</p>
      <p className={cn("text-2xl font-semibold tracking-tight tabular-nums", colorMap[color])}>{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

const TONE_CONFIG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
  friendly:      { color: "text-sky-400",    bg: "bg-sky-500/10",    border: "border-sky-500/20",    dot: "bg-sky-400" },
  urgent:        { color: "text-rose-400",   bg: "bg-rose-500/10",   border: "border-rose-500/20",   dot: "bg-rose-400" },
  exclusive:     { color: "text-amber-400",  bg: "bg-amber-500/10",  border: "border-amber-500/20",  dot: "bg-amber-400" },
  informational: { color: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20", dot: "bg-indigo-400" },
};

function VariantCard({
  variant,
  isChosen,
  onSelect,
  previewName,
}: {
  variant: MessageVariant;
  isChosen: boolean;
  onSelect: () => void;
  previewName?: string;
}) {
  const ChannelIcon = CHANNEL_ICONS[variant.channel];
  const tone = TONE_CONFIG[variant.tone] ?? TONE_CONFIG.informational;
  const firstName = previewName?.trim().split(/\s+/)[0] || "{{first_name}}";
  const previewSubject = variant.subject?.replace(/\{\{first_name\}\}/g, firstName);
  const previewBody = variant.body.replace(/\{\{first_name\}\}/g, firstName);

  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full text-left rounded-xl border transition-colors relative overflow-hidden group",
        isChosen
          ? "border-indigo-500/60 bg-indigo-500/[0.05] ring-1 ring-indigo-500/30"
          : "border-white/10 bg-[#11131c] hover:border-white/20"
      )}
    >

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            {isChosen ? (
              <div className="w-5 h-5 rounded-full bg-indigo-500/30 border border-indigo-400/80 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={11} className="text-indigo-300" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-slate-700 group-hover:border-indigo-500/60 flex-shrink-0 transition-colors" />
            )}
            <div>
              <span className="text-sm font-medium text-white block">{variant.label}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-xs text-slate-400 capitalize">{variant.tone}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <span className="text-xs px-2 py-0.5 rounded-md border border-white/10 text-slate-300 capitalize flex items-center gap-1">
              <ChannelIcon size={9} />
              {variant.channel}
            </span>
            <span className="text-xs text-slate-400 tabular-nums" title="Predicted click-through rate, estimated by the model">
              {formatPct(variant.predictedCtr)} predicted CTR
            </span>
          </div>
        </div>

        {/* Subject line */}
        {variant.subject && (
          <div className="text-sm px-3 py-2 rounded-lg mb-3 border border-white/10 bg-white/[0.02] flex gap-1.5 items-start">
            <span className="text-slate-500 flex-shrink-0 mt-px">Subject:</span>
            <span className="font-medium leading-snug text-slate-200">{previewSubject}</span>
          </div>
        )}

        {/* Body preview */}
        <p className="text-sm text-slate-300 leading-relaxed line-clamp-4">
          {previewBody}
        </p>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
          {isChosen ? (
            <span className="text-xs text-indigo-300 flex items-center gap-1.5">
              <CheckCircle2 size={11} />
              Selected variant
            </span>
          ) : (
            <span className="text-xs text-slate-500 group-hover:text-slate-300 transition-colors">
              Click to select
            </span>
          )}

        </div>
      </div>
    </button>
  );
}

function AnalyticsPanel({ analytics }: { analytics: CampaignAnalytics }) {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <MetricCard
          label="Targeted"
          value={analytics.totalTargeted.toString()}
          sub="customers in audience"
          delay={100}
        />
        <MetricCard
          label="Delivered"
          value={analytics.delivered.toString()}
          sub={formatPct(analytics.deliveryRate) + " delivery rate"}
          color="success"
          delay={200}
        />
        <MetricCard
          label="Open rate"
          value={formatPct(analytics.openRate)}
          sub={`${analytics.opened} opened`}
          color="accent"
          delay={300}
        />
        <MetricCard
          label="Clicks"
          value={analytics.clicked.toString()}
          sub={formatPct(analytics.clickRate) + " click rate"}
          color="warning"
          delay={400}
        />
        <MetricCard
          label="Attributed orders"
          value={analytics.ordersCalculated ? analytics.ordersCalculated.toString() : "0"}
          sub="Assumes 10% of clicks convert"
          color="success"
          delay={500}
        />
      </div>

      {/* Estimated revenue */}
      <div className="glass-panel rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">Estimated revenue uplift</p>
          <p className="text-2xl font-semibold text-white tabular-nums">{formatINR(analytics.estimatedRevenue)}</p>
          <p className="text-xs text-slate-500 mt-1">Attributed orders × the audience&apos;s average order value</p>
        </div>
        <TrendingUp size={20} className="text-slate-500" />
      </div>

      {/* Channel breakdown */}
      {analytics.channelBreakdown.length > 0 && (
        <div className="glass-panel rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 mb-3">Delivery rate by channel</p>
          <div className="space-y-2">
            {analytics.channelBreakdown.map((row) => {
              const ChannelIcon = CHANNEL_ICONS[row.channel];
              const deliveryPct = row.sent > 0 ? row.delivered / row.sent : 0;
              return (
                <div
                  key={row.channel}
                  className="flex items-center gap-3"
                >
                  <span
                    className={cn(
                      "text-xs px-2 py-0.5 rounded border flex items-center gap-1 w-28 flex-shrink-0",
                      CHANNEL_COLORS[row.channel]
                    )}
                  >
                    <ChannelIcon size={10} />
                    {row.channel}
                  </span>
                  <div className="flex-1 h-1.5 bg-surface-3 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-1000"
                      style={{ width: `${deliveryPct * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-text-muted w-12 text-right">
                    {formatPct(deliveryPct)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DYNAMIC CUSTOMER MATCHING (With Safe Fallback Dataset)
// ============================================================


// ============================================================================
// ACTIVE SEGMENT ROUTING PIPELINE SIMULATION
// ============================================================================
function SegmentRoutingPipelineSimulation({
  importResult,
  selectedCustomer,
  goalText,
}: {
  importResult: any;
  selectedCustomer: any;
  goalText: string;
}) {
  const allCustomers: any[] = importResult?.importedCustomers || importResult?.preview || [];
  const activeCustomer = selectedCustomer || allCustomers[0] || null;
  const totalCustomersCount = importResult?.customersAdded ?? importResult?.totalCustomers ?? allCustomers.length ?? 0;
  const totalOrdersCount = importResult?.ordersAdded ?? importResult?.totalOrders ?? 0;

  const displayName = activeCustomer?.name || "—";
  const getAvatar = (name: string) =>
    name.split(/\s+/).map((w: string) => w[0]).join("").slice(0, 2).toUpperCase() || "??";
  const avatar = activeCustomer ? getAvatar(displayName) : "—";

  // ── Derive all display values from REAL customer attributes ─────────────────
  const tier = (activeCustomer?.tier || "bronze").toLowerCase();
  const custStatus = (activeCustomer?.status || "active").toLowerCase();
  const engScore: number = activeCustomer?.engagementScore ?? 50;
  const preferredCh = (activeCustomer?.preferredChannel || "email").toLowerCase();

  // Days since last order
  const daysSince = activeCustomer?.lastOrderDate
    ? Math.floor((Date.now() - new Date(activeCustomer.lastOrderDate).getTime()) / 86_400_000)
    : 0;

  // Tier insight
  const tierInsight =
    tier === "platinum" ? "Platinum tier — top 5% LTV cohort" :
    tier === "gold"     ? "Gold tier — high-value repeat buyer" :
    tier === "silver"   ? "Silver tier — growing engagement" :
                          "Bronze tier — early lifecycle stage";

  // Recency insight
  const recencyInsight =
    daysSince > 90 ? `Dormancy alert: ${daysSince}d since last order` :
    daysSince > 45 ? `Re-engagement window: ${daysSince}d inactive` :
    daysSince > 14 ? `Moderate recency: last order ${daysSince}d ago` :
    daysSince > 0  ? `Active buyer: ordered ${daysSince}d ago` :
                     "No prior order on record";

  // Engagement insight
  const engInsight =
    engScore >= 70 ? `High engagement index: ${engScore}/100` :
    engScore >= 45 ? `Moderate engagement: ${engScore}/100` :
                     `Low signal — nurture flow eligible: ${engScore}/100`;

  const insights = activeCustomer
    ? [tierInsight, recencyInsight, engInsight]
    : ["Ingest customer data to activate insights", "Routing engine will populate automatically", "Persona and LTV signals pending"];

  // Timeline from real dates
  const lastOrderLabel = activeCustomer?.lastOrderDate
    ? new Date(activeCustomer.lastOrderDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const joinedRaw = activeCustomer?.joinedDate || activeCustomer?.joinDate;
  const joinedLabel = joinedRaw
    ? new Date(joinedRaw).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
    : null;

  const timeline = activeCustomer ? [
    ...(joinedLabel ? [{ label: "Customer since", time: joinedLabel }] : []),
    ...(lastOrderLabel ? [{ label: "Last order date", time: lastOrderLabel }] : []),
    { label: `${daysSince > 45 ? "Re-engagement" : "Broadcast"} segment match`, time: "Now" },
  ] : [
    { label: "Awaiting data ingestion", time: "—" },
  ];

  const channels = [
    { key: "whatsapp", label: "WhatsApp", provider: "WhatsApp Business API" },
    { key: "email", label: "Email", provider: "Transactional email (SES / SendGrid)" },
    { key: "sms", label: "SMS", provider: "SMS gateway (Twilio)" },
  ];
  const recommendation = !activeCustomer
    ? "Load customer data to see a recommendation."
    : daysSince > 90
    ? "Win-back message on the customer's preferred channel."
    : daysSince > 45
    ? "Re-engagement message on the customer's preferred channel."
    : tier === "platinum" || tier === "gold"
    ? "Priority VIP message on the customer's preferred channel."
    : "Standard broadcast on the customer's preferred channel.";

  const rupees = (activeCustomer?.totalSpend || activeCustomer?.totalSpent || 0).toLocaleString("en-IN");

  return (
    <section data-tour="pipeline-diagram" className="w-full mb-12">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white tracking-tight">Channel routing</h3>
          <p className="text-sm text-slate-400 mt-1">
            How AIRA would reach the selected customer, based on their tier, recency and channel preference.
          </p>
        </div>
        <p className="text-sm text-slate-500 tabular-nums">
          {totalCustomersCount} customers · {totalOrdersCount} orders loaded
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 rounded-xl border border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10 bg-[#11131c]">
        {/* Customer */}
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 mb-4">Customer</p>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-sm font-medium text-slate-200 flex-shrink-0">
              {avatar}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-white truncate">{displayName}</p>
              <p className="text-xs text-slate-500 truncate">
                {activeCustomer?.email || "—"}
                {activeCustomer?.city ? ` · ${activeCustomer.city}` : ""}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Lifetime value</dt>
              <dd className="mt-0.5 text-slate-100 tabular-nums">₹{rupees}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Orders</dt>
              <dd className="mt-0.5 text-slate-100 tabular-nums">{activeCustomer?.orderCount || 0}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tier</dt>
              <dd className="mt-0.5 text-slate-100 capitalize">{tier}</dd>
            </div>
          </dl>
          <p className="mt-5 text-xs text-slate-500">Change the customer in Top customers above.</p>
        </div>

        {/* Signals */}
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 mb-4">Signals</p>
          <ul className="space-y-2.5">
            {insights.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-slate-300">
                <CheckCircle2 size={14} className="text-slate-500 flex-shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {activeCustomer && (
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span>Engagement score</span>
                <span className="tabular-nums text-slate-300">{engScore}/100</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${engScore}%` }} />
              </div>
            </div>
          )}
          <ol className="mt-5 space-y-1.5 text-xs text-slate-500">
            {timeline.map((tick) => (
              <li key={tick.label} className="flex justify-between gap-3">
                <span>{tick.label}</span>
                <span className="tabular-nums text-slate-400">{tick.time}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Channel decision */}
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 mb-4">Channel</p>
          <ul className="space-y-2">
            {channels.map((ch) => {
              const chosen = !!activeCustomer && ch.key === preferredCh;
              return (
                <li
                  key={ch.key}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm",
                    chosen ? "border-indigo-500/50 bg-indigo-500/[0.06]" : "border-white/10",
                  )}
                >
                  <div>
                    <p className={chosen ? "text-white" : "text-slate-300"}>{ch.label}</p>
                    <p className="text-xs text-slate-500">{ch.provider}</p>
                  </div>
                  {chosen && <span className="text-xs font-medium text-indigo-300">Selected</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-slate-400">{recommendation}</p>
        </div>
      </div>

      <DemoNote className="mt-3" title="No messaging providers are connected">
        The channel choice is real: it comes from each customer&apos;s stored preference and activity. The providers
        listed are where a production setup would send messages. Connecting them would need business accounts and API
        keys, so this demo hands messages to a delivery simulator instead.
      </DemoNote>
    </section>
  );
}

// ─── Builder Dossier (collapsible) ───────────────────────────────────────────

function BuilderDossier() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-slate-800/60 overflow-hidden bg-gradient-to-b from-slate-900/50 to-slate-950/80">
      {/* Toggle header */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-4 text-left group hover:bg-slate-800/20 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
            <Users size={13} className="text-indigo-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">About the builder · Aira K. Salish</p>
            <p className="text-xs text-slate-500 mt-0.5">Background and contact</p>
          </div>
        </div>
        <ChevronDown
          size={16}
          className={cn("text-slate-500 transition-transform duration-300 flex-shrink-0", open && "rotate-180")}
        />
      </button>

      {/* Collapsible content */}
      {open && (
        <div className="px-6 pb-8 border-t border-slate-800/50 animate-slide-up">
          <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Avatar + tags */}
            <div className="lg:col-span-3 flex flex-col items-center text-center gap-4">
              <div className="relative group">
                <div className="absolute -inset-1.5 bg-gradient-to-r from-indigo-600 via-indigo-600 to-indigo-500 rounded-3xl blur opacity-25 group-hover:opacity-50 transition duration-500" />
                <div className="relative w-28 h-28 rounded-3xl overflow-hidden shadow-2xl border border-white/5">
                  <img src="/aira-new.jpg" alt="Aira K. Salish" className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[11px] bg-indigo-950/50 border border-indigo-800/40 text-indigo-300 px-2.5 py-0.5 rounded-full font-medium block">
                  AI/ML Student
                </span>
                <p className="text-[10px] font-mono text-slate-500">SRMIST · CSE (AI/ML)</p>
                <p className="text-[10px] font-mono text-slate-600">RA2311026011017</p>
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center">
                {[
                  { label: "linkedin", href: "https://linkedin.com/in/airasalish" },
                  { label: "github", href: "https://github.com/ayerahh" },
                  { label: "instagram", href: "https://instagram.com/aira.kivy" },
                ].map((l) => (
                  <a
                    key={l.label}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 border border-slate-800 bg-slate-950/60 hover:text-indigo-400 hover:border-indigo-500/30 transition-all"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Bio */}
            <div className="lg:col-span-9 space-y-5">
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">Aira K. Salish</h2>
                <p className="text-xs font-mono text-indigo-400 mt-1">Builder of AIRA · Xeno Engineering Internship Applicant 2026</p>
              </div>

              <ul className="space-y-2.5 font-mono text-xs text-slate-300 leading-relaxed">
                {[
                  { label: "Academic Track", value: <>B.Tech CSE student specializing in <span className="text-emerald-400">AI &amp; ML</span> at SRMIST.</> },
                  { label: "Leadership", value: <>Technical Lead (AI/ML) at <span className="text-rose-400">ACM Women (ACMW)</span>.</> },
                  { label: "Industry", value: <>Former Prompt Engineering Intern at <span className="text-emerald-400">BabyBillion Pvt. Ltd.</span></> },
                  { label: "Mentorship", value: <>Worked under <span className="text-emerald-400">Dinesh Godara</span> — former VP at Unacademy, founder of BabyBillion.</> },
                  { label: "Shipped", value: <><span className="text-rose-400">Generative AI Researcher</span> for the Spotted app (founded by Amit Baradia).</> },
                  { label: "Open Source", value: <>GSSoC contributor · Graduate of <span className="text-emerald-400">CitiBridge</span> Program 2026 by Citibank.</> },
                ].map((item) => (
                  <li key={item.label} className="flex items-start gap-2">
                    <span className="text-indigo-500 font-bold mt-0.5 flex-shrink-0">▪</span>
                    <span><strong className="text-slate-200">{item.label}:</strong> {item.value}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-slate-800/50 text-[11px] font-mono text-slate-400 space-y-1">
                <div><span className="text-slate-600 mr-2">→</span><strong className="text-slate-300">Focus:</strong> Autonomous AI agents, intelligent automation, and failsafe tech layers.</div>
                <div><span className="text-slate-600 mr-2">→</span><strong className="text-slate-300">Vision:</strong> Engineering abstract concepts into products with real-world impact.</div>
              </div>

              <blockquote className="border-l-2 border-indigo-500 bg-indigo-950/10 rounded-r-xl px-4 py-2.5 italic text-xs text-slate-400 font-mono">
                &ldquo;Building AI agents and systems that bridge the gap between abstract innovation and deterministic execution.&rdquo;
              </blockquote>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [phase, setPhase] = useState<AppPhase>("idle");
  const [goalText, setGoalText] = useState("");
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<CampaignAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownMatches, setDropdownMatches] = useState<CampaignSuggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [debouncedText, setDebouncedText] = useState("");
  const [userName, setUserName] = useState("");
  const [guidedDemo, setGuidedDemo] = useState(false);

  // Ingestion portal states
  const [importType, setImportType] = useState<"beauty-brand" | "fitness-brand">("beauty-brand");
  const [importCustomerCount, setImportCustomerCount] = useState<number>(50);
  const [importOrdersPerCustomer, setImportOrdersPerCustomer] = useState<number>(5);
  const [isImporting, setIsImporting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [importResult, setImportResult] = useState<any>(null);
  const [dynamicSuggestions, setDynamicSuggestions] = useState<CampaignSuggestion[]>([]);

  // New States for Observability drawer and spotlight customer cycle
  const [isObservabilityOpen, setIsObservabilityOpen] = useState(false);
  const [selectedSpotlightCustomer, setSelectedSpotlightCustomer] = useState<any>(null);
  const [pastCampaigns, setPastCampaigns] = useState<Campaign[]>([]);
  const importCount: number =
    importResult?.importedCustomers?.length ?? importResult?.customersAdded ?? 0;
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Fetch data-driven campaign suggestions whenever the customer base changes
  useEffect(() => {
    if (!importResult) return;
    fetch("/api/campaigns/suggestions")
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          setDynamicSuggestions(data.suggestions);
        }
      })
      .catch(() => {});
  }, [importResult]);

  // Auto-seed demo data if guided tour starts and no data is loaded yet
  useEffect(() => {
    if (guidedDemo && !importResult) {
      const autoSeed = async () => {
        try {
          const response = await fetch("/api/import", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              type: "beauty-brand",
              customerCount: 50,
              ordersPerCustomer: 5,
            }),
          });
          const data = await response.json();
          if (response.ok && data.success) {
            setImportResult(data);
          }
        } catch (err) {
          console.error("Failed to auto-seed demo data for guided tour:", err);
        }
      };
      autoSeed();
    }
  }, [guidedDemo, importResult]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleImport = async () => {
    setIsImporting(true);
    setToast(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 15000);

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: importType,
          customerCount: importCustomerCount,
          ordersPerCustomer: importOrdersPerCustomer,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();
      if (response.ok && data.success) {
        setToast({
          type: "success",
          message: `Imported ${data.customersAdded} customers and ${data.ordersAdded} orders. (${data.duplicatesSkipped} duplicates skipped).`,
        });
      } else {
        setToast({
          type: "error",
          message: data.error || "Failed to import customers.",
        });
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        setToast({
          type: "error",
          message: "Import process timed out (exceeded 15 seconds).",
        });
      } else {
        setToast({
          type: "error",
          message: err.message || "An unexpected error occurred during import.",
        });
      }
    } finally {
      setIsImporting(false);
    }
  };

  // Session Operator Name States
  const [isEditingName, setIsEditingName] = useState(false);

  // First-Time Welcome Demo Modal State
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeRunIdRef = useRef(0);
  // ANTIGRAVITY REF FIX:
  const reviewSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem("aira_user_name");
    if (stored) setUserName(stored);
  }, []);

  useEffect(() => {
    const hasSeen = localStorage.getItem("aira_has_seen_welcome");
    if (!hasSeen) {
      setShowWelcomeModal(true);
    }
  }, []);

  // Session Operator Name - Save to localStorage whenever userName changes
  useEffect(() => {
    if (userName) {
      localStorage.setItem("aira_user_name", userName);
    }
  }, [userName]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedText(goalText), 150);
    return () => clearTimeout(timer);
  }, [goalText]);

  useEffect(() => {
    const lower = debouncedText.toLowerCase().trim();
    if (!lower) {
      setDropdownMatches([]);
      setShowDropdown(false);
      setSelectedIndex(0);
      return;
    }
    const tokens = lower.split(/\s+/).filter((t) => t.length > 1);
    // Dynamic suggestions (data-driven) appear first, seed list fills the rest
    const allSuggestions = [...dynamicSuggestions, ...SEED_SUGGESTIONS];
    const filtered = allSuggestions.filter((suggestion) => {
      const haystack = `${suggestion.label} ${suggestion.text}`.toLowerCase();
      const prefixMatch =
        haystack.startsWith(lower) ||
        suggestion.label.toLowerCase().startsWith(lower);
      const keywordMatch = tokens.some((token) => haystack.includes(token));
      return prefixMatch || keywordMatch;
    })
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base', numeric: true }))
    .slice(0, 20);
    setDropdownMatches(filtered);
    setShowDropdown(filtered.length > 0);
    setSelectedIndex(0);
  }, [debouncedText]);

  const handleTextareaChange = (value: string) => {
    setGoalText(value);
  };

  const getProfileIdentity = () => {
    const trimmed = userName.trim();
    const displayName = trimmed || "Session Profile";
    const firstName = trimmed.split(/\s+/)[0] || "there";
    const avatar = trimmed
      ? trimmed
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "SP";
    return { displayName, firstName, avatar };
  };

  const getDynamicPipelineData = (): PipelineData => {
    const lower = goalText.toLowerCase();
    const { displayName, firstName, avatar } = getProfileIdentity();

    if (/churn|90\s*days?|win.?back|lapsed|inactive|re-engage/.test(lower)) {
      return {
        dossier: {
          name: displayName,
          avatar,
          location: "Pune, India",
          ltv: "₹7,650",
          preferredChannels: "Email, WhatsApp",
          tiers: ["High Value", "Loyal Customer"],
          insight: "Likely to Churn",
          path: "Email/WhatsApp",
        },
        insights: [
          "High Engagement",
          "Frequent Shopper",
          "Tier Reactivation Candidate",
        ],
        timeline: [
          { label: "Last Purchase", time: "94 days ago" },
          { label: "Viewed Win-back Page", time: "2h ago" },
          { label: "Tier Reward Eligible", time: "Now" },
        ],
        channels: [
          {
            type: "email",
            message:
              `${firstName}, your exclusive 15% tier reward expires in 48h — we've reserved your personalised comeback offer.`,
            productLabel: "Velour Linen Collection",
          },
          {
            type: "whatsapp",
            message:
              `Hi ${firstName} — we miss you at Velour. Your Platinum-tier reward is loaded. Tap to claim before Sunday.`,
            productLabel: "Premium Apparel Drop",
          },
          {
            type: "sms",
            message:
              `VELour: ${firstName}, ₹500 store credit awaits. Reactivate your account today.`,
            productLabel: "Win-back Voucher",
          },
        ],
        engineStatus: "Win-back routing matrix active",
      };
    }

    if (/cart|abandon|₹2,?499|recovery|drop.?off|mumbai/.test(lower)) {
      return {
        dossier: {
          name: displayName,
          avatar,
          location: "Pune, India",
          ltv: "₹7,650",
          preferredChannels: "SMS, WhatsApp",
          tiers: ["High Cart Value", "Recovery Target"],
          insight: "High Cart Value",
          path: "SMS/WhatsApp Gateway",
        },
        insights: [
          "Abandoned Cart Detected",
          "Premium Basket Value",
          "48h Recovery Window",
        ],
        timeline: [
          { label: "Viewed Product", time: "2h ago" },
          { label: "Added to Cart", time: "3h ago" },
          { label: "Cart Abandoned", time: "48m ago" },
        ],
        channels: [
          {
            type: "sms",
            message:
              `${firstName}, your ₹2,499 cart is reserved for 2h. Complete checkout for ₹250 wallet credit.`,
            productLabel: "Urban Streetwear Set",
          },
          {
            type: "whatsapp",
            message:
              "Meera, 3 items in your Mumbai cart are selling fast. Tap to recover with free shipping.",
            productLabel: "Minimalist Apparel Bundle",
          },
          {
            type: "email",
            message:
              "Your premium cart is waiting — exclusive recovery voucher applied at checkout.",
            productLabel: "Cart Recovery Offer",
          },
        ],
        engineStatus: "Cart recovery gateway engaged",
      };
    }

    if (/apparel|streetwear|arrival|drop|collection|minimalist/.test(lower)) {
      return {
        dossier: {
          name: displayName,
          avatar,
          location: "Pune, India",
          ltv: "₹7,650",
          preferredChannels: "WhatsApp, Email",
          tiers: ["Style Affinity", "Early Access"],
          insight: "High Style Affinity",
          path: "WhatsApp Drop",
        },
        insights: [
          "Streetwear Affinity",
          "Catalog Drop Interest",
          "Sizing Queue Eligible",
        ],
        timeline: [
          { label: "Browsed Streetwear", time: "1h ago" },
          { label: "Saved Drop Preview", time: "3h ago" },
          { label: "Sizing Queue Open", time: "Now" },
        ],
        channels: [
          {
            type: "whatsapp",
            message:
              `${firstName}, the minimalist streetwear drop opens in 6h. Reserve your size before the queue closes.`,
            productLabel: "Urban Drop S/S '26",
          },
          {
            type: "email",
            message:
              "Early sizing reservation is live for the new apparel collection — lock your fit now.",
            productLabel: "Catalog Preview",
          },
          {
            type: "sms",
            message:
              "VELour Drop Alert: Your streetwear size block is held for 24h. Confirm to secure.",
            productLabel: "Size Reservation",
          },
        ],
        engineStatus: "Apparel drop routing pipeline live",
      };
    }

    if (/vip|loyalty|spender|exclusive|flash.?sale|top\s*5/.test(lower)) {
      return {
        dossier: {
          name: displayName,
          avatar,
          location: "Pune, India",
          ltv: "₹7,650",
          preferredChannels: "Email, WhatsApp",
          tiers: ["VIP Tier", "Top 5% Spender"],
          insight: "Priority Access Eligible",
          path: "VIP Early Access Lane",
        },
        insights: [
          "Top 5% LTV Cohort",
          "Repeat Spender",
          "Flash-sale Priority",
        ],
        timeline: [
          { label: "Tier Upgrade", time: "12d ago" },
          { label: "Flash Pass Issued", time: "1h ago" },
          { label: "Weekend Volume Slot", time: "Reserved" },
        ],
        channels: [
          {
            type: "email",
            message:
              `${firstName}, your exclusive early-access flash-sale pass is active — shop 48h before public launch.`,
            productLabel: "VIP Flash Pass",
          },
          {
            type: "whatsapp",
            message:
              "Priority lane unlocked: weekend volume metrics boost with your VIP loyalty lift matrix.",
            productLabel: "Loyalty Lift Bundle",
          },
          {
            type: "sms",
            message:
              "VELour VIP: Your early-access window opens Friday 6AM. Maximize lifetime metrics now.",
            productLabel: "Priority Access",
          },
        ],
        engineStatus: "VIP loyalty lift matrix routing",
      };
    }

    return {
      dossier: {
        name: displayName,
        avatar,
        location: "Pune, India",
        ltv: "₹7,650",
        preferredChannels: "Email, WhatsApp",
        tiers: ["Monitoring", "Active Profile"],
        insight: "Ready — import your customers and describe your goal",
        path: "Waiting for campaign input…",
      },
      insights: [
        "Session Active",
        "Intent Capture Pending",
        "Channel Routing Standby",
      ],
      timeline: [
        { label: "Browsing urban styles", time: "Live" },
        { label: "Cart active", time: "Monitoring" },
        { label: "Standing by", time: "Idle" },
      ],
      channels: [
        {
          type: "email",
          message: "Awaiting campaign goal — describe what you want to do and AIRA will route this channel.",
          productLabel: "No SKU bound",
        },
        {
          type: "whatsapp",
          message: "Standing by for campaign intent routing configuration.",
          productLabel: "Channel idle",
        },
        {
          type: "sms",
          message: "Standby — channel activates once you run a campaign.",
          productLabel: "Gateway standby",
        },
      ],
      engineStatus: "Neutral monitoring state",
    };
  };

  // ── Run the agent (POST → /api/agent/run) ──────────────────────────────────

  const runAgent = useCallback(async (overrideText?: string) => {
    const text = (overrideText ?? goalText).trim();
    if (!text || phase !== "idle") return;

    setError(null);
    setPhase("thinking");
    setCurrentStepIndex(0);
    setCampaign(null);
    setAnalytics(null);
    setShowDropdown(false);

    const runId = ++activeRunIdRef.current;
    const startTime = Date.now();

    // Animate through local thinking steps while the server works
    let stepIdx = 0;
    const advanceStep = () => {
      if (runId !== activeRunIdRef.current) return;
      stepIdx++;
      if (stepIdx < THINKING_STEPS.length) {
        setCurrentStepIndex(stepIdx);
        setTimeout(advanceStep, STEP_DURATIONS[stepIdx] ?? 1200);
      }
    };
    setTimeout(advanceStep, STEP_DURATIONS[0]);

    try {
      const res = await fetch("/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goalText: text }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Agent failed to process your goal.");
      }

      // Wait until UI finishes last step animation
      const totalAnimTime = STEP_DURATIONS.reduce((a, b) => a + b, 0);
      const remaining = totalAnimTime - (Date.now() - startTime);
      await new Promise((r) => setTimeout(r, Math.max(0, remaining)));

      setCampaign(data.campaign);
      setSelectedVariantId(data.campaign.chosenVariantId);

      // Small pause before revealing results
      await new Promise((r) => setTimeout(r, 400));
      setCurrentStepIndex(THINKING_STEPS.length); // mark all done
      await new Promise((r) => setTimeout(r, 300));
      setPhase("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("idle");
    }
  }, [goalText, phase]);

  // ── Launch the campaign ────────────────────────────────────────────────────

  const launchCampaign = useCallback(async () => {
    if (!campaign || phase !== "review") return;

    setPhase("launching");

    try {
      const res = await fetch("/api/campaigns/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: campaign.id,
          chosenVariantId: selectedVariantId ?? campaign.chosenVariantId,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Launch failed.");
      }

      setAnalytics(data.analytics);
      setCampaign(data.campaign);
      setPhase("results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Launch failed.");
      setPhase("review");
    }
  }, [campaign, phase, selectedVariantId]);

  // ── Reset everything ───────────────────────────────────────────────────────

  const reset = useCallback(() => {
    setPhase("idle");
    setGoalText("");
    setCampaign(null);
    setAnalytics(null);
    setError(null);
    setCurrentStepIndex(0);
    setSelectedVariantId(null);
    setShowDropdown(false);
    setDropdownMatches([]);
    setSelectedIndex(0);
    setTimeout(() => textareaRef.current?.focus(), 100);
  }, []);

  // ── Live analytics polling while campaign is in results phase ─────────────
  useEffect(() => {
    if (phase !== "results" || !campaign) return;
    const id = campaign.id;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/campaigns/${id}`);
        if (!res.ok || !active) return;
        const data = await res.json();
        if (data.analytics) setAnalytics(data.analytics);
        if (data.campaign) setCampaign((prev) => prev?.id === id ? data.campaign : prev);
      } catch {}
    };
    const interval = setInterval(poll, 2500);
    return () => { active = false; clearInterval(interval); };
  }, [phase, campaign?.id]);

  // ── Refresh campaign history whenever a campaign is launched ───────────────
  useEffect(() => {
    if (phase !== "results") return;
    fetch("/api/campaigns")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setPastCampaigns(data); })
      .catch(() => {});
  }, [phase]);

  // ── Copy message body ──────────────────────────────────────────────────────

  const copyMessage = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  // ── First-time user welcome modal actions ──────────────────────────────────

  const handleStartDemo = useCallback(() => {
    localStorage.setItem("aira_has_seen_welcome", "true");
    setShowWelcomeModal(false);
    const demoGoal = "Launch a high-conversion email campaign for active customers with a special 20% discount code.";
    setGoalText(demoGoal);
    // Trigger runAgent after a short timeout so state update finishes
    setTimeout(() => {
      runAgent(demoGoal);
    }, 200);
  }, [runAgent]);

  const handleCloseWelcome = useCallback(() => {
    localStorage.setItem("aira_has_seen_welcome", "true");
    setShowWelcomeModal(false);
  }, []);

  // ============================================================================
  // ANTIGRAVITY VIEWPORT CONTROLLER (POST-LAYOUT SHIFT STABLE)
  // ============================================================================
  useEffect(() => {
    if (phase === "review") {
      // 350ms delay accommodates both your new upper search bar placement 
      // and the CSS expand animations before running position calculations
      const handleVisualScrollHandoff = setTimeout(() => {
        if (reviewSectionRef.current) {
          reviewSectionRef.current.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }
      }, 350);

      return () => clearTimeout(handleVisualScrollHandoff);
    }
  }, [phase]);

  // ─── Derived values ──────────────────────────────────────────────────────

  const isThinking = phase === "thinking";
  const isReview = phase === "review";
  const isLaunching = phase === "launching";
  const isResults = phase === "results";
  const isIdle = phase === "idle";

  const chosenVariant = campaign?.messageVariants.find(
    (v) => v.id === (selectedVariantId ?? campaign.chosenVariantId)
  );

  const ChosenChannelIcon = chosenVariant
    ? CHANNEL_ICONS[chosenVariant.channel]
    : Radio;

  const pipeline = getDynamicPipelineData();

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-canvas relative overflow-x-clip">
      <div id="top" />
      <header className="sticky top-0 z-50 w-full header-glass">
        <div className="max-w-6xl mx-auto h-14 px-6 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white text-sm font-semibold">A</span>
          <span className="font-semibold text-white tracking-tight">AIRA</span>
          <span className="hidden sm:inline text-sm text-slate-500">Reach Agent</span>
        </a>

        <div className="flex items-center gap-4">
        <a href="#about-this-demo" className="hidden md:inline text-sm text-slate-400 hover:text-white transition-colors">
          About this demo
        </a>
      {/* Header controls: decision log and campaign history */}
        <div data-tour="control-toolbar" className="flex items-center gap-2">
          {/* What AIRA Did Trigger */}
          <button
            type="button"
            onClick={() => setIsObservabilityOpen(!isObservabilityOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-white/10 text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-colors group"
            title="See every decision AIRA made — segment picked, channel chosen, messages written"
          >
            <TerminalIcon size={14} className={cn("text-indigo-400 transition-transform", isObservabilityOpen && "animate-pulse")} />
            <span className="hidden lg:inline">Decision log</span>
          </button>

          {/* Campaign History Trigger */}
          <button
            type="button"
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className={cn(
              "flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-sm transition-colors group",
              pastCampaigns.length > 0
                ? "border-white/10 text-slate-200 hover:text-white hover:bg-white/5"
                : "border-white/10 text-slate-400 hover:text-white hover:bg-white/5"
            )}
            title="View all past campaigns"
          >
            <BarChart3 size={14} className={cn("transition-transform", pastCampaigns.length > 0 ? "text-emerald-400" : "text-slate-500")} />
            <span className="hidden lg:inline">Campaign History</span>
            {pastCampaigns.length > 0
              ? <span className="text-xs bg-white/10 text-slate-200 rounded px-1.5 tabular-nums">{pastCampaigns.length}</span>
              : <span className="text-xs text-slate-500 tabular-nums">0</span>
            }
          </button>

        </div>

        {/* Session Operator Name - with edit capability and persistence */}
        <div className="flex items-center gap-2">
          {isEditingName ? (
            <div className="flex items-center gap-2">
              <input
  type="text"
  value={userName}
  onChange={(e) => setUserName(e.target.value)}
  onKeyDown={(e) => {
    if (e.key === 'Enter') {
      setIsEditingName(false);
    }
  }}
  onBlur={() => setIsEditingName(false)}
  placeholder="Enter your name"

  className="text-sm bg-white border border-indigo-500/50 rounded-lg px-3 py-1.5 text-slate-900 outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
  autoFocus
/>
              <button
                onClick={() => setIsEditingName(false)}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                save
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {userName.trim().length > 1 ? (
                <>
                  <span className="text-sm text-text-secondary flex items-center gap-1.5 font-mono">
                    <Users size={12} className="inline text-slate-400" />
                    <span>{userName.trim()}</span>
                  </span>
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="text-[10px] text-slate-500 hover:text-indigo-400 transition-colors font-mono"
                    title="Edit name"
                  >
                    edit
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditingName(true)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors whitespace-nowrap"
                  title="Set your name"
                >
                  <Users size={12} /> <span className="hidden sm:inline">Set your name</span>
                </button>
              )}
            </div>
          )}
        </div>
        </div>
        </div>
      </header>

      {/* Hero */}
      <section data-tour="platform-takeover" className="relative z-10 border-b border-white/5">
        <div className="max-w-4xl mx-auto px-6 pt-20 md:pt-28 pb-14 text-center">
          <p className="text-sm font-medium text-indigo-300">AI campaign builder for customer outreach</p>
          <h1 className="mt-4 text-4xl md:text-6xl font-semibold tracking-tight text-white leading-[1.08]">
            From a campaign goal to a launched campaign
          </h1>
          <p className="mt-6 text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Describe what you want in plain English. AIRA selects the audience, drafts message variants,
            chooses the channel, and tracks delivery.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => document.getElementById("app-console")?.scrollIntoView({ behavior: "smooth" })}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-colors"
            >
              Open the console
              <ArrowRight size={16} />
            </button>
            <a
              href="https://github.com/airasalish/AIRA-AI-Reach-Agent"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center h-11 px-5 rounded-lg border border-white/10 text-sm font-medium text-slate-200 hover:bg-white/5 transition-colors"
            >
              View source
            </a>
          </div>
        </div>

        <dl className="max-w-5xl mx-auto px-6 pb-16 grid grid-cols-2 md:grid-cols-4 gap-y-4">
          {[
            {
              label: "Audience",
              value: importCount > 0 ? `${importCount.toLocaleString()} customers` : "No data loaded",
              sub: importCount > 0 ? "Ready to segment" : "Load a demo dataset to begin",
            },
            { label: "Model", value: "Llama 3.3 70B", sub: "Served by Groq" },
            { label: "Channels", value: "WhatsApp, email, SMS", sub: "Delivery is simulated" },
            {
              label: "This session",
              value: `${pastCampaigns.length} campaign${pastCampaigns.length === 1 ? "" : "s"}`,
              sub: pastCampaigns.length > 0 ? "Open history to review" : "None launched yet",
            },
          ].map((item) => (
            <div key={item.label} className="px-4 md:border-l md:first:border-l-0 border-white/10 text-left">
              <dt className="text-xs font-medium text-slate-500">{item.label}</dt>
              <dd className="mt-1 text-sm font-medium text-slate-100">{item.value}</dd>
              <dd className="text-xs text-slate-500">{item.sub}</dd>
            </div>
          ))}
        </dl>
      </section>



<div id="app-console" className="relative z-10 max-w-5xl mx-auto px-4 scroll-mt-14">

  <div className="pt-20 pb-8 text-center">
    <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">Build a campaign</h2>
    <p className="mt-2 text-slate-400">Load customers, describe a goal, review what AIRA proposes, then launch.</p>
  </div>

  <ol className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px mb-10 rounded-xl overflow-hidden border border-white/10 bg-white/10">
    {[
      "Load customer data",
      "Describe your goal",
      "Audience is selected",
      "Messages are drafted",
      "Channel is chosen",
      "Delivery is tracked",
    ].map((label, i) => (
      <li key={label} className="bg-canvas px-4 py-3">
        <span className="text-xs text-slate-500 tabular-nums">Step {i + 1}</span>
        <p className="mt-0.5 text-sm text-slate-200">{label}</p>
      </li>
    ))}
  </ol>

  {/* ============================================================
      AI BUSINESS ONBOARDING PORTAL (Inputs, Intelligence Report)
      ============================================================ */}
  <div data-tour="onboarding-portal">
    <BusinessOnboardingPortal
      importResult={importResult}
      onImportSuccess={setImportResult}
    />
  </div>

  {importResult && (
    <div data-tour="customer-spotlight">
      <TopCustomerSpotlight
        importResult={importResult}
        onCustomerChange={setSelectedSpotlightCustomer}
      />
    </div>
  )}

  {/* ============================================================
      ACTIVE SEGMENT ROUTING PIPELINE EXPLORER
      ============================================================ */}
  {importResult && (
    <SegmentRoutingPipelineSimulation
      importResult={importResult}
      selectedCustomer={selectedSpotlightCustomer}
      goalText={goalText}
    />
  )}

{/* ——— VIEWPORT 3: Goal Input Section ——— */}
{(isIdle || isThinking) && (
  <section data-tour="goal-input" className="mb-8 animate-slide-up delay-100">
    
    <div className="text-center mb-6">
      <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">Describe your campaign goal</h2>
      <p className="mt-2 text-slate-400">
        Plain English works. AIRA decides who to reach, what to say and which channel to use.
      </p>
    </div>

    {/* Goal input */}
    {/* Main Input Text Box - BIGGER & MORE PROMINENT */}
    <div className={cn(
      "relative rounded-2xl border-2 transition-all duration-300 bg-slate-950/60 p-6",
      isThinking
        ? "border-indigo-500/60"
        : "border-indigo-500/30 hover:border-indigo-500/60"
    )}>
      
      <div className="flex items-center gap-2.5 text-xs text-indigo-400 font-medium mb-3">
        <Brain size={13} className="text-indigo-400" />
        <span>Campaign goal</span>
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse ml-1" />
      </div>

      <textarea
        ref={textareaRef}
        value={goalText}
        onChange={(e) => handleTextareaChange(e.target.value)}
        placeholder="e.g. Re-engage customers who haven't bought in 90 days with a 20% off win-back offer"
        className="w-full min-h-[160px] bg-slate-900/60 border-2 border-slate-700 rounded-xl p-5 text-base text-white placeholder-slate-500 outline-none focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20 resize-none transition-all relative z-10"
        onKeyDown={(e) => {
          if (showDropdown && dropdownMatches.length > 0) {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSelectedIndex((i) => (i < dropdownMatches.length - 1 ? i + 1 : 0));
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSelectedIndex((i) => (i > 0 ? i - 1 : dropdownMatches.length - 1));
              return;
            }
            if (e.key === "Escape") {
              setShowDropdown(false);
              return;
            }
            if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              const selected = dropdownMatches[selectedIndex];
              if (selected) {
                setGoalText(selected.text);
                setShowDropdown(false);
                setTimeout(() => runAgent(selected.text), 100);
              }
              return;
            }
          }
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            runAgent();
          }
        }}
      />

      {/* Footer Row Inside Textarea Area */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-850">
        <div className="flex gap-2 flex-wrap">
          {isIdle &&
            EXAMPLE_GOALS.slice(0, 3).map((eg, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleTextareaChange(eg.text)}
                className="text-xs text-slate-400 hover:text-indigo-300 border border-slate-800/80 bg-slate-900/40 hover:bg-slate-900/80 rounded-full px-3 py-1.5 transition-all flex items-center gap-1.5"
              >
                <Sparkles size={10} className="text-indigo-500/60" />
                <span>{eg.label}</span>
              </button>
            ))}
        </div>
        <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px]">⌘</kbd>
          <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px]">↵</kbd>
          <span className="ml-1">to run</span>
        </span>
      </div>

    </div>

    {/* Error Banner */}
    {error && (
      <div className="mt-4 flex items-center gap-2 text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-xl px-4 py-3 animate-fade-in">
        <AlertCircle size={16} />
        {error}
      </div>
    )}

    {/* Run Button - BIGGER & GLOWING */}
    <div className="mt-6">
      <ShimmerButton
        onClick={() => runAgent()}
        disabled={!goalText.trim() || isThinking}
        background={goalText.trim() && !isThinking ? "rgba(99, 102, 241, 0.9)" : "rgba(30, 41, 59, 0.6)"}
        shimmerColor={goalText.trim() && !isThinking ? "#ffffff" : "rgba(255, 255, 255, 0.05)"}
        borderRadius="14px"
        className={cn(
          "w-full font-bold text-lg transition-all duration-200",
          "flex items-center justify-center gap-3 h-16 border border-white/15",
          goalText.trim() && !isThinking
            ? "text-white"
            : "text-slate-400 cursor-not-allowed"
        )}
      >
        {isThinking ? (
          <>
            <span className="inline-flex gap-1.5 mr-2">
              {[0, 1, 2].map((i) => (
                <span key={i} className="thinking-dot w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse" />
              ))}
            </span>
            <span className="text-base">Thinking…</span>
          </>
        ) : (
          <>
            <Zap size={22} className="text-indigo-300" />
            <span className="text-base">Build Campaign</span>
            <ArrowRight size={18} className="text-indigo-300" />
          </>
        )}
      </ShimmerButton>
    </div>

    {/* Autocomplete Suggestions */}
    {showDropdown && dropdownMatches.length > 0 && !isThinking && (
      <div className="w-full mt-4 bg-slate-950 border border-indigo-500/30 rounded-xl shadow-2xl max-h-64 overflow-y-auto custom-scrollbar divide-y divide-indigo-900/30 animate-fade-in">
        <div className="bg-indigo-950/30 px-4 py-2.5 text-xs text-indigo-300 font-medium flex items-center gap-2">
          <Sparkles size={12} />
          {dropdownMatches.length} suggestion{dropdownMatches.length !== 1 ? "s" : ""} · ↑ ↓ to navigate · Enter to use
        </div>
        {dropdownMatches.map((suggestion, idx) => (
          <button
            key={`${suggestion.label}-${idx}`}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setGoalText(suggestion.text);
              setShowDropdown(false);
              setTimeout(() => runAgent(suggestion.text), 100);
            }}
            className={cn(
              "w-full text-left px-4 py-3 hover:bg-indigo-500/10 transition-all border-b border-indigo-500/5 block font-mono",
              idx === selectedIndex && "bg-indigo-500/10 border-l-2 border-l-indigo-500 pl-3.5"
            )}
          >
            <div className="font-bold text-sm text-white mb-0.5 tracking-tight">
              ✦ {suggestion.label}
            </div>
            <div className="text-[11px] text-slate-400 truncate max-w-2xl">
              {suggestion.text}
            </div>
          </button>
        ))}
      </div>
    )}

  </section>
)}

        {/* ── Agent Thinking Panel ─────────────────────────────────────────── */}
        {(isThinking || isReview || isLaunching || isResults) && (
          <section className="mb-8">
            <div className="bg-surface border border-border rounded-2xl overflow-hidden">
              {/* Panel header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-surface-2">
                <div
                  className={cn(
                    "w-8 h-8 rounded-xl flex items-center justify-center",
                    isThinking
                      ? "bg-accent/20"
                      : "bg-success/20"
                  )}
                >
                  {isThinking ? (
                    <Brain size={16} className="text-accent-bright" />
                  ) : (
                    <CheckCircle2 size={16} className="text-success" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    {isThinking ? "Planning the campaign" : "Plan ready"}
                  </p>
                  <p className="text-xs text-text-muted">
                    {isThinking
                      ? `Step ${Math.min(currentStepIndex + 1, THINKING_STEPS.length)} of ${THINKING_STEPS.length}`
                      : `${campaign?.agentReasoning.generatedBy === "rules" ? "Rule-based planner" : "Llama 3.3 via Groq"} · ${
                          campaign?.agentReasoning.processingTimeMs
                            ? `${(campaign.agentReasoning.processingTimeMs / 1000).toFixed(1)}s`
                            : "done"
                        }`}
                  </p>
                </div>

                {campaign && !isThinking && (
                  <div
                    className="ml-auto text-right text-xs text-slate-500"
                    title="Self-reported by the planner, not a calibrated probability"
                  >
                    <p className="text-slate-300 tabular-nums">{Math.round(campaign.agentReasoning.confidence * 100)}%</p>
                    <p>confidence</p>
                  </div>
                )}
              </div>

              {/* Steps list */}
              <div className="p-3 space-y-1">
                {THINKING_STEPS.map((step, i) => (
                  <StepIndicator
                    key={step.id}
                    step={step}
                    index={i}
                    currentIndex={
                      isThinking ? currentStepIndex : THINKING_STEPS.length
                    }
                  />
                ))}
              </div>

              {campaign && !isThinking && campaign.agentReasoning.generatedBy === "rules" && (
                <DemoNote className="mx-3 mb-3" title="Written by the rule-based planner, not the language model">
                  The Groq API key isn&apos;t configured for this deployment (or the call failed), so AIRA used its
                  built-in templates and rules to pick the audience, write the messages and choose the channel. The
                  flow is the same either way. With a <code className="text-xs text-slate-300">GROQ_API_KEY</code> set,
                  Llama 3.3 writes the copy and the reasoning instead.
                </DemoNote>
              )}

              {/* Reasoning summary — shown once thinking is done */}
              {campaign && !isThinking && (
                <div className="mx-3 mb-3 p-4 bg-surface-2 rounded-xl border border-border animate-fade-in">
                  <p className="text-xs font-medium text-slate-500 mb-2">Summary</p>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {campaign.agentReasoning.goalSummary}
                  </p>
                  {campaign.agentReasoning.riskFlags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {campaign.agentReasoning.riskFlags.map((flag, i) => (
                        <span
                          key={i}
                          className="text-xs text-warning bg-warning/10 border border-warning/20 rounded-full px-2.5 py-0.5"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}



<div className="h-8 w-full" />


        {/* ── Review Sections (Audience + Messages + Channel) ───────────────── */}
        {(isReview || isLaunching || isResults) && campaign && (
          <>
            {/* ── Suggested Audience ─────────────────────────────────────── */}
            <section ref={reviewSectionRef} className="mb-6 animate-slide-up scroll-mt-12">
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-lg font-semibold text-white tracking-tight">Suggested audience</h2>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-base font-bold text-text-primary mb-1">
                      {campaign.audience.name}
                    </h3>
                    <p className="text-sm text-text-secondary">
                      {campaign.audience.description}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-2xl font-bold text-accent-bright">
                      {campaign.audience.estimatedSize}
                    </p>
                    <p className="text-xs text-text-muted">customers</p>
                  </div>
                </div>

                {importCount > 0 && campaign.audience.estimatedSize > importCount && (
                  <DemoNote className="mb-4" title="Audience is larger than the data you loaded">
                    The server starts with a built-in set of sample customers, and imported customers are added to it
                    rather than replacing it, so audiences can include sample customers. On the hosted demo your import
                    may also be held by a different server instance, because data is kept in memory rather than in a
                    shared database.
                  </DemoNote>
                )}

                {/* Rationale */}
                <p className="text-xs text-text-muted leading-relaxed mb-4 italic border-l-2 border-accent/30 pl-3">
                  {campaign.agentReasoning.segmentRationale}
                </p>

                {/* Filters */}
                <div className="flex flex-wrap gap-2">
                  {campaign.audience.filters.map((f, i) => (
                    <span
                      key={i}
                      className="text-xs bg-surface-3 border border-border text-text-secondary rounded-full px-3 py-1 flex items-center gap-1"
                    >
                      <ChevronRight size={10} className="text-accent-bright" />
                      {f.label}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* ── Message Variants ───────────────────────────────────────── */}
            <section className="mb-6 animate-slide-up delay-100">
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-lg font-semibold text-white tracking-tight">Message variants</h2>
                <span className="ml-auto text-xs text-text-muted">
                  Pick one to send
                </span>
              </div>

              <div className="space-y-3">
                {campaign.messageVariants.map((variant) => (
                  <VariantCard
                    key={variant.id}
                    variant={variant}
                    isChosen={
                      variant.id ===
                      (selectedVariantId ?? campaign.chosenVariantId)
                    }
                    onSelect={() => setSelectedVariantId(variant.id)}
                    previewName={selectedSpotlightCustomer?.name}
                  />
                ))}
              </div>

              {/* Copy body button */}
              {chosenVariant && (
                <button
                  onClick={() => copyMessage(chosenVariant.body)}
                  className="mt-2 text-xs text-text-muted hover:text-text-secondary flex items-center gap-1 ml-auto transition-colors"
                >
                  <Copy size={11} />
                  {copied ? "Copied!" : "Copy selected message"}
                </button>
              )}
            </section>

            {/* ── Chosen Channel ─────────────────────────────────────────── */}
            <section className="mb-8 animate-slide-up delay-200">
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-lg font-semibold text-white tracking-tight">Channel</h2>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5">
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center border",
                      chosenVariant
                        ? CHANNEL_COLORS[chosenVariant.channel]
                        : "bg-surface-3 border-border"
                    )}
                  >
                    <ChosenChannelIcon size={22} />
                  </div>
                  <div>
                    <p className="text-base font-bold text-text-primary capitalize">
                      {chosenVariant?.channel ?? campaign.chosenChannel}
                    </p>
                    <p className="text-sm text-text-secondary">
                      {campaign.agentReasoning.channelRationale}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* ── Launching spinner ────────────────────────────────────── */}
            {isLaunching && (
              <div className="flex flex-col items-center gap-4 py-8 animate-fade-in">
                <div className="relative w-14 h-14">
                  <div className="absolute inset-0 rounded-full border-2 border-accent/20" />
                  <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-accent animate-spin" />
                  <div className="absolute inset-2 rounded-full bg-accent/10 flex items-center justify-center">
                    <Send size={16} className="text-accent-bright" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-text-primary mb-1">
                    Dispatching campaign…
                  </p>
                  <p className="text-xs text-text-muted">
                    Creating records · routing to channel service · awaiting delivery callbacks
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Analytics & Live Telemetry Results ───────────────────────────── */}
        {isResults && analytics && (
          <section className="space-y-6 animate-slide-up">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white tracking-tight">Campaign results</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Messages go to a separate channel service, which reports delivery, open and click events back to
                  <code className="mx-1 text-xs text-slate-300 bg-white/5 px-1 py-0.5 rounded">/api/receipts</code>
                  the way providers like Twilio and SendGrid use webhooks.
                </p>
              </div>
              <span className="flex-shrink-0 text-xs text-emerald-400 border border-emerald-500/20 rounded-md px-2 py-1">Launched</span>
            </div>

            <CallbackTerminal
              isCampaignActive={isResults}
              campaignId={campaign?.id ?? null}
              matchedCustomerIds={campaign?.audience?.matchedCustomerIds || []}
            />

            {analytics.delivered === 0 && (
              <DemoNote title="Why the delivery numbers below may stay at zero">
                To keep the project self-contained there is no database: campaign data lives in server memory. On
                Vercel, each request can be handled by a different server instance, so the channel service&apos;s
                delivery callbacks often reach an instance that doesn&apos;t hold this campaign. Run the app locally
                (<code className="text-xs text-slate-300">npm run dev</code>, plus{" "}
                <code className="text-xs text-slate-300">node channel-service/index.js</code>) to see the counts update.
                The event list above is generated in the browser to show what the flow looks like. Adding a shared
                store such as Postgres or Redis would fix this in production.
              </DemoNote>
            )}

            {/* Structured Analytics Metric Panes */}
            <div className="w-full space-y-3">
              <AnalyticsPanel analytics={analytics} />
              {analytics.computedAt && (
                <p className="text-xs text-slate-500 text-right">
                  Last updated {new Date(analytics.computedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </p>
              )}
            </div>

          </section>
                )}

      {/* ── Campaign Cycle Control Panel (above TelemetryDashboard) ── */}
      {(isReview || isResults) && (
        <section className="mb-8 mt-12 space-y-4 animate-slide-up">
          {isReview && (
            <button
              type="button"
              onClick={launchCampaign}
              className="w-full py-4 rounded-xl font-semibold text-base bg-gradient-to-r from-accent via-indigo-500 to-indigo-600 hover:from-accent-bright hover:via-indigo-400 hover:to-indigo-500 text-white transition-all duration-200 flex items-center justify-center gap-2 border border-white/10 shadow-lg text-sm uppercase tracking-wide"
            >
              Launch Campaign
              <ArrowRight size={16} className="animate-pulse" />
            </button>
          )}
          {isReview && campaign && (
            <div className="flex items-center justify-center gap-4 text-xs text-text-muted font-mono">
              <span>
                Campaign:{" "}
                <span className="text-text-secondary font-medium">{campaign.name}</span>
              </span>
              <span>·</span>
              <span>
                Audience:{" "}
                <span className="text-accent-bright font-medium">
                  {campaign.audience.estimatedSize} customers
                </span>
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={reset}
            className="w-full py-3 rounded-xl text-sm font-medium border border-indigo-800/50 bg-indigo-950/30 hover:bg-indigo-900/40 text-indigo-300 hover:text-indigo-100 transition-all flex items-center justify-center gap-2 uppercase tracking-wide"
          >
            <RefreshCw size={14} />
            Start a New Campaign
          </button>
        </section>
      )}

      <div data-tour="observability-stack">
        <TelemetryDashboard 
          currentCampaign={campaign}
          currentAnalytics={analytics}
          isOpen={isObservabilityOpen}
          setIsOpen={setIsObservabilityOpen}
          onRestoreSnapshot={(savedCampaign, savedAnalytics) => {
            setCampaign(savedCampaign);
            setAnalytics(savedAnalytics);
            setPhase(savedAnalytics ? "results" : "review");
            setSelectedVariantId(savedCampaign.chosenVariantId);
          }}
        />
      </div>
              </div>

      {/* ============================================================
          DEMO SCOPE, ROADMAP, BUILDER AND KNOWN LIMITATIONS
          ============================================================ */}
      <div data-tour="showcase-sections" className="w-full space-y-12 mt-12 animate-fade-in">
        <DemoScopeSection />
        <AIRoadmapSection />

        {/* ── About the Builder (collapsible) ── */}
        <BuilderDossier />

        <KnownLimitationsSection />
      </div>





      {/* ============================================================
          CAMPAIGN HISTORY DRAWER
          ============================================================ */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-black/95 border-l border-emerald-500/30 shadow-2xl z-50 transition-transform duration-300 ease-out ${
          isHistoryOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-5 border-b border-emerald-500/30 bg-gradient-to-r from-emerald-950/50 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center">
              <BarChart3 size={15} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Campaign History</h3>
              <p className="text-[10px] text-emerald-400">{pastCampaigns.length} campaigns launched this session</p>
            </div>
          </div>
          <button
            onClick={() => setIsHistoryOpen(false)}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-center text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
        <div className="h-[calc(100%-80px)] overflow-y-auto p-4 space-y-3">
          {pastCampaigns.map((c, idx) => {
            const isActive = c.id === campaign?.id;
            const a = c.analytics;
            return (
              <div
                key={c.id}
                className={cn(
                  "rounded-xl border p-4 transition-all",
                  isActive
                    ? "border-emerald-500/40 bg-emerald-950/30"
                    : "border-slate-800/70 bg-slate-900/40"
                )}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white truncate">{c.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">{c.goalText}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {isActive && (
                      <span className="text-[11px] bg-emerald-950/60 text-emerald-300 border border-emerald-700/50 px-1.5 py-0.5 rounded">Live</span>
                    )}
                    <span className={cn(
                      "text-[11px] px-1.5 py-0.5 rounded border",
                      CHANNEL_COLORS[c.chosenChannel]
                    )}>{c.chosenChannel}</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {[
                    { label: "Targeted", value: c.audience.estimatedSize },
                    { label: "Delivered", value: a?.delivered ?? "—" },
                    { label: "Opened", value: a?.opened ?? "—" },
                    { label: "Clicked", value: a?.clicked ?? "—" },
                  ].map(({ label, value }) => (
                    <div key={label} className="text-center">
                      <p className="text-[11px] text-slate-500">{label}</p>
                      <p className="text-sm font-bold text-white mt-0.5">{value}</p>
                    </div>
                  ))}
                </div>
                {a && (
                  <div className="mt-2.5 h-1 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700"
                      style={{ width: `${Math.round(a.deliveryRate * 100)}%` }}
                    />
                  </div>
                )}
                <p className="text-[10px] text-slate-600 font-mono mt-1.5">
                  {new Date(c.createdAt).toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}
                  {a ? ` · ${Math.round(a.deliveryRate * 100)}% delivery` : ""}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Welcome modal for first-time visitors */}
      {showWelcomeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 transition-all duration-300 animate-fade-in">
          <div className="relative w-full max-w-lg mx-4 bg-slate-950 border border-white/10 rounded-2xl p-8 animate-slide-up">
            
            <div className="flex flex-col items-center text-center relative z-10">
              {/* Brand mark */}
              <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center mb-6">
                <span className="text-xl font-semibold text-white">A</span>
              </div>
              
              <h2 className="text-2xl font-semibold text-white tracking-tight mb-3">
                Welcome to AIRA
              </h2>

              
              <p className="text-slate-300 text-sm leading-relaxed mb-8 max-w-sm">
                Type a campaign goal in plain English. AIRA picks the right customers, writes the messages, routes them through the best channel, and tracks (simulated) delivery.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 w-full">
              <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem("aira_has_seen_welcome", "true");
                    setShowWelcomeModal(false);
                    setGuidedDemo(true);
                  }}
                  className="flex-1 py-3 px-5 rounded-xl font-semibold text-sm bg-gradient-to-r from-indigo-600 to-indigo-600 hover:from-indigo-500 hover:to-indigo-500 text-white transition-all duration-200 shadow-lg flex items-center justify-center gap-2"
                >
                  Take the tour
                </button>
                <button
                  onClick={() => {
                    localStorage.setItem("aira_has_seen_welcome", "true");
                    setShowWelcomeModal(false);
                  }}
                  className="flex-1 py-3 px-5 rounded-xl font-semibold text-sm border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-200 transition-all hover:bg-slate-900/60"
                >
                  Skip for now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <MegaFooter />

      {/* ===== GUIDED DEMO SYSTEM ===== */}
      <GuidedDemoSystem
        isActive={guidedDemo}
        onStart={() => setGuidedDemo(true)}
        onClose={() => setGuidedDemo(false)}
        onDemoComplete={() => {
          setGuidedDemo(false);
          localStorage.setItem("aira_demo_seen", "true");
          localStorage.setItem("aira_has_seen_welcome", "true");
        }}
      />

      {/* Toast Notification Container in top right */}
      {toast && (
        <div className={cn(
          "fixed top-6 right-6 z-[100] flex items-center gap-3 p-4 rounded-xl border shadow-2xl transition-all duration-300 animate-fade-in max-w-sm",
          toast.type === "success"
            ? "bg-emerald-950/80 border-emerald-500/30 text-emerald-100"
            : "bg-rose-950/80 border-rose-500/30 text-rose-100"
        )}>
          <div className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center font-bold text-base flex-shrink-0",
            toast.type === "success" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
          )}>
            {toast.type === "success" ? "✓" : "✕"}
          </div>
          <div className="flex-1 min-w-0 pr-2">
            <p className="text-xs font-semibold tracking-tight font-mono">
              {toast.type === "success" ? "Import Successful" : "Import Failed"}
            </p>
            <p className="text-[11px] text-slate-300 font-sans mt-0.5 leading-relaxed">
              {toast.message}
            </p>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white transition-colors text-xs font-bold leading-none p-1"
          >
            ✕
          </button>
        </div>
      )}
      
    </div>
  );
}