"use client";

import { useMemo, useState } from "react";
import {
  sampleGuide,
  sampleIncidents,
} from "../lib/sample-data";
import {
  runAgentWorkflow,
} from "../lib/agent";
import type { AgentRunResult, GuideStep, Incident } from "../lib/types";
import { parseGuideWorkbook } from "../lib/xlsx";

const formatTimestamp = (timestamp: number) =>
  new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);

const severityColors: Record<string, string> = {
  critical: "bg-red-500/10 text-red-600 border-red-500/30",
  major: "bg-orange-500/10 text-orange-600 border-orange-500/30",
  minor: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30",
  warning: "bg-sky-500/10 text-sky-600 border-sky-500/30",
};

const Pill = ({ label, tone }: { label: string; tone: string }) => (
  <span
    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${tone}`}
  >
    {label}
  </span>
);

const Section = ({
  title,
  eyebrow,
  description,
  children,
}: {
  title: string;
  eyebrow: string;
  description: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-3xl border border-zinc-200 bg-white/80 p-8 shadow-lg shadow-zinc-200/40 backdrop-blur-sm">
    <div className="mb-6 flex flex-col gap-3">
      <span className="text-sm font-semibold uppercase tracking-widest text-sky-600">
        {eyebrow}
      </span>
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-3xl font-semibold text-zinc-900">{title}</h2>
        <p className="max-w-xl text-sm text-zinc-600 lg:text-right">
          {description}
        </p>
      </div>
    </div>
    {children}
  </section>
);

const IncidentSummary = ({
  incident,
  isActive,
  onSelect,
}: {
  incident: Incident;
  isActive: boolean;
  onSelect: () => void;
}) => (
  <button
    type="button"
    onClick={onSelect}
    className={`w-full rounded-2xl border p-4 text-left transition ${
      isActive
        ? "border-sky-500/40 bg-sky-50 shadow-md shadow-sky-200"
        : "border-zinc-200 hover:border-sky-300/80 hover:bg-sky-50/60"
    }`}
  >
    <div className="flex items-center justify-between">
      <span className="text-sm font-semibold text-zinc-700">{incident.id}</span>
      <Pill
        label={incident.severity}
        tone={severityColors[incident.severity] ?? severityColors.warning}
      />
    </div>
    <h3 className="mt-2 text-lg font-semibold text-zinc-900">
      {incident.title}
    </h3>
    <p className="mt-2 text-sm text-zinc-600 line-clamp-3">
      {incident.description}
    </p>
    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
      <span className="rounded-full bg-zinc-100 px-3 py-1 font-medium text-zinc-700">
        Node: {incident.node}
      </span>
      {incident.controllers.map((ctrl) => (
        <span
          key={ctrl}
          className="rounded-full bg-zinc-100 px-3 py-1 font-medium text-zinc-700"
        >
          Controller: {ctrl}
        </span>
      ))}
    </div>
  </button>
);

const GuideTable = ({ guide }: { guide: GuideStep[] }) => (
  <div className="overflow-hidden rounded-2xl border border-zinc-200">
    <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
      <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
        <tr>
          <th className="px-4 py-3">Step</th>
          <th className="px-4 py-3">Symptom Pattern</th>
          <th className="px-4 py-3">Command</th>
          <th className="px-4 py-3">Success Cue</th>
          <th className="px-4 py-3">Failure Cue</th>
          <th className="px-4 py-3">Next</th>
          <th className="px-4 py-3">Automation</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-200 bg-white text-xs">
        {guide.map((step) => (
          <tr key={step.id} className="hover:bg-sky-50/40">
            <td className="px-4 py-3 font-semibold text-zinc-700">
              {step.id}
            </td>
            <td className="px-4 py-3 text-zinc-600">
              <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px]">
                {step.symptomPattern}
              </code>
            </td>
            <td className="px-4 py-3 font-mono text-[11px] text-zinc-700">
              {step.command}
            </td>
            <td className="px-4 py-3 text-green-600">{step.successCue}</td>
            <td className="px-4 py-3 text-rose-600">{step.failureCue ?? "-"}</td>
            <td className="px-4 py-3 text-zinc-600">
              <div className="flex flex-col gap-1">
                <span className="text-xs">
                  ✅ {step.onSuccess ?? "—"}
                </span>
                <span className="text-xs">
                  ⚠️ {step.onFailure ?? "—"}
                </span>
              </div>
            </td>
            <td className="px-4 py-3 text-zinc-600">
              {step.automationHint ?? step.notes ?? "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const AgentLog = ({ result }: { result: AgentRunResult | null }) => {
  if (!result) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-10 text-center text-sm text-zinc-500">
        Run the agent to see the decision trail, command execution output, and suggested verdict.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-sky-50 to-white p-6">
        <h3 className="text-lg font-semibold text-zinc-900">Final Verdict</h3>
        <p className="mt-2 text-sm text-zinc-700">{result.finalVerdict}</p>
        {result.remediationPlan.length > 0 && (
          <div className="mt-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Remediation bundle
            </span>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-600">
              {result.remediationPlan.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <ol className="relative ml-4 border-l border-zinc-200">
        {result.logs.map((log, index) => (
          <li key={log.timestamp + log.stepId} className="mb-6 ml-6">
            <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-sky-500 text-xs font-bold text-white shadow">
              {index + 1}
            </span>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-zinc-800">
                  {log.stepId}
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span>{formatTimestamp(log.timestamp)}</span>
                  <Pill
                    label={log.decision}
                    tone={
                      log.decision === "success"
                        ? "bg-green-500/10 text-green-600 border-green-500/30"
                        : log.decision === "failure"
                          ? "bg-rose-500/10 text-rose-600 border-rose-500/30"
                          : "bg-slate-500/10 text-slate-600 border-slate-500/30"
                    }
                  />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Command
                </span>
                <pre className="mt-1 overflow-x-auto rounded-xl bg-black/90 px-3 py-2 text-xs text-lime-300">
{log.command}
                </pre>
              </div>
              <div className="mt-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Output
                </span>
                <pre className="mt-1 overflow-x-auto rounded-xl bg-zinc-900 px-3 py-2 text-xs text-zinc-100">
{log.output}
                </pre>
              </div>
              <p className="mt-3 text-xs text-zinc-600">
                {log.rationale}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};

const AzureBlueprint = () => (
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    {[
      {
        title: "Incident Ingestion",
        description:
          "Azure Event Grid + Logic Apps capture new incidents. Payload normalized and pushed into the agent orchestrator.",
        icon: "📥",
      },
      {
        title: "Knowledge Fabric",
        description:
          "Store troubleshooting playbooks in Azure Cosmos DB with vector indexes for semantic retrieval via Azure OpenAI embeddings.",
        icon: "🧠",
      },
      {
        title: "MCP Connectors",
        description:
          "Declarative Machine Control Plane connectors execute commands on SDN controllers and fabric nodes with just-in-time credentials.",
        icon: "🔌",
      },
      {
        title: "Decision Orchestrator",
        description:
          "Azure Functions durable orchestrations loop through playbook steps, calling Azure OpenAI GPT-4o for reasoning and next-action selection.",
        icon: "🧭",
      },
      {
        title: "Observation Lake",
        description:
          "Push command output, telemetry snapshots, and verdicts into Azure Data Explorer for analytics and model fine-tuning.",
        icon: "📊",
      },
      {
        title: "Autonomous Actions",
        description:
          "Terraform-backed feature flags control which steps run automatically. Azure Policy and Defender enforce guardrails.",
        icon: "🤖",
      },
    ].map((card) => (
      <div
        key={card.title}
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-200/70"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">{card.icon}</span>
          <h3 className="text-lg font-semibold text-zinc-900">{card.title}</h3>
        </div>
        <p className="mt-3 text-sm text-zinc-600">{card.description}</p>
      </div>
    ))}
  </div>
);

export default function Home() {
  const [incidents] = useState<Incident[]>(sampleIncidents);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    sampleIncidents[0]?.id ?? "",
  );
  const [guide, setGuide] = useState<GuideStep[]>(sampleGuide);
  const [agentResult, setAgentResult] = useState<AgentRunResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const selectedIncident = useMemo(
    () => incidents.find((inc) => inc.id === selectedIncidentId) ?? null,
    [incidents, selectedIncidentId],
  );

  const handleUpload = async (file: File) => {
    try {
      setIsUploading(true);
      const parsed = await parseGuideWorkbook(file);
      setGuide(parsed);
    } catch (err) {
      console.error(err);
      alert("Unable to parse guide. Ensure the Excel headers match the template.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunAgent = () => {
    if (!selectedIncident) return;
    const result = runAgentWorkflow(selectedIncident, guide);
    setAgentResult(result);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pb-24 text-zinc-950">
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.35),_rgba(2,6,23,0))]" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-10 px-6 pb-16 pt-20 text-zinc-100 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-sky-200">
              Agentic MCP Playbooks
            </div>
            <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-white md:text-5xl">
              Autonomous triage for software-defined data center incidents
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-200">
              Load playbooks from your troubleshooting guide, reason over incidents with LLM co-pilots,
              and orchestrate guard-railed remediation across SDN controllers and fabric nodes — ready
              for Azure-native deployment.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4 text-sm text-slate-200/90">
              <span className="rounded-full bg-slate-800/80 px-3 py-1">
                🔐 MCP governed actions
              </span>
              <span className="rounded-full bg-slate-800/80 px-3 py-1">
                📚 Excel → Playbook ingestion
              </span>
              <span className="rounded-full bg-slate-800/80 px-3 py-1">
                🧭 LLM reasoning traces
              </span>
            </div>
          </div>
          <div className="flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-sky-200/30 bg-white/10 p-6 shadow-lg shadow-sky-900/30 backdrop-blur">
            <h2 className="text-lg font-semibold text-white">Upload Excel Playbook</h2>
            <p className="text-sm text-slate-200">
              Map columns like <code className="rounded bg-black/40 px-1">Symptom</code>,{" "}
              <code className="rounded bg-black/40 px-1">Command</code>,{" "}
              <code className="rounded bg-black/40 px-1">Success Cue</code>, and optional{" "}
              <code className="rounded bg-black/40 px-1">OnSuccess</code> /{" "}
              <code className="rounded bg-black/40 px-1">OnFailure</code>.
            </p>
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-sky-300/40 bg-slate-900/40 p-6 text-center text-sm text-slate-200 transition hover:border-sky-200 hover:bg-slate-900/60">
              <span>{isUploading ? "Parsing workbook…" : "Drop Excel workbook (.xlsx)"}</span>
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void handleUpload(file);
                    event.target.value = "";
                  }
                }}
              />
            </label>
            <span className="text-xs text-slate-400">
              Missing columns fall back to sensible defaults so you can iterate quickly.
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-[-4rem] flex max-w-6xl flex-col gap-12 px-6">
        <Section
          eyebrow="Step 01"
          title="Ingest incidents and choose the triage focus"
          description="We pull SDN telemetry, incident metadata, and contextual notes to ground the agent before executing any playbook steps."
        >
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="grid gap-4 md:grid-cols-2">
              {incidents.map((incident) => (
                <IncidentSummary
                  key={incident.id}
                  incident={incident}
                  onSelect={() => setSelectedIncidentId(incident.id)}
                  isActive={incident.id === selectedIncidentId}
                />
              ))}
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-200/70">
              <h3 className="text-lg font-semibold text-zinc-900">
                Incident details
              </h3>
              {selectedIncident ? (
                <div className="mt-3 space-y-3 text-sm text-zinc-600">
                  <div>
                    <span className="font-semibold text-zinc-700">Created</span>
                    <p>
                      {new Date(selectedIncident.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-700">
                      Controllers
                    </span>
                    <p>{selectedIncident.controllers.join(", ")}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-700">Node</span>
                    <p>{selectedIncident.node}</p>
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-700">
                      Description
                    </span>
                    <p className="whitespace-pre-line">
                      {selectedIncident.description}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-zinc-500">
                  Select an incident card to load its context.
                </p>
              )}
            </div>
          </div>
        </Section>

        <Section
          eyebrow="Step 02"
          title="Zero-trust knowledge base with Excel ingestion"
          description="Bring your troubleshooting guide and per-controller runbooks into a single source of truth. You can extend this with Azure Cosmos DB or share via MCP connectors."
        >
          <GuideTable guide={guide} />
        </Section>

        <Section
          eyebrow="Step 03"
          title="Run the agentic workflow"
          description="The sandboxed reasoning engine selects the right step, executes the command through MCP, inspects the output, and follows the playbook graph until it reaches a conclusion."
        >
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900">
                  Launch simulation
                </h3>
                <p className="text-sm text-zinc-600">
                  We trace every decision so you can export an audit-ready timeline into your incident system.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunAgent}
                className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/30 transition hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-300"
              >
                Execute playbook
              </button>
            </div>
            <AgentLog result={agentResult} />
          </div>
        </Section>

        <Section
          eyebrow="Step 04"
          title="Reference architecture for Azure & MCP"
          description="Blend Azure-native services, MCP governance, and LLM reasoning to ship safely-operating auto-triage agents."
        >
          <AzureBlueprint />
        </Section>

        <Section
          eyebrow="Next"
          title="Operational hardening roadmap"
          description="Key engineering threads to close the loop between human, agentic, and MCP automation."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {[
              {
                title: "Incident updates & autofill",
                bullets: [
                  "Integrate with Azure DevOps Service Management API to push final verdicts.",
                  "Attach structured `AgentRunResult` objects as markdown or JSON.",
                  "Gate auto-close actions behind risk tags (severity ≤ major).",
                ],
              },
              {
                title: "Live command execution",
                bullets: [
                  "Wrap SDN controller CLI in Azure Container Apps with identity federation.",
                  "Use MCP envelopes to require dual-approval before risky commands.",
                  "Replay command transcripts to ensure audit compliance.",
                ],
              },
              {
                title: "LLM reasoning guardrails",
                bullets: [
                  "Employ Azure OpenAI function calling to keep actions deterministic.",
                  "Pair GPT-4o with a rules engine (Durable Functions) for branching logic.",
                  "Monitor hallucinations via red-team prompts stored in Data Explorer.",
                ],
              },
              {
                title: "Continuous knowledge refresh",
                bullets: [
                  "Sync Excel sources into Cosmos DB and auto-build embeddings nightly.",
                  "Run MCP cron agent to flag outdated steps or missing success cues.",
                  "Leverage feedback loops from closure notes to retrain heuristics.",
                ],
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm shadow-zinc-200/70"
              >
                <h3 className="text-lg font-semibold text-zinc-900">
                  {card.title}
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-600">
                  {card.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      </main>
    </div>
  );
}
