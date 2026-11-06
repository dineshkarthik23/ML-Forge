"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart2,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FlaskConical,
  FolderKanban,
  Info,
  Loader2,
  RefreshCw,
  Tag,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type {
  Dataset,
  Experiment,
  ExperimentConfig,
  ExperimentMetrics,
  Project,
} from "@/types";

// ─────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────

const MODEL_LABELS: Record<string, string> = {
  logistic_regression: "Logistic Regression",
  random_forest: "Random Forest",
  xgboost: "XGBoost",
};

const METRIC_KEYS: (keyof ExperimentMetrics)[] = [
  "accuracy",
  "precision",
  "recall",
  "f1",
  "roc_auc",
];
const METRIC_LABELS: Record<string, string> = {
  accuracy: "Accuracy",
  precision: "Precision",
  recall: "Recall",
  f1: "F1 Score",
  roc_auc: "ROC AUC",
};

// Colour ramp for metric bars
const METRIC_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fmtPct(val?: number | null): string {
  if (val == null) return "—";
  return `${(val * 100).toFixed(2)}%`;
}

function modelLabel(model: string) {
  return MODEL_LABELS[model] ?? model.replace(/_/g, " ");
}

function metricColorClass(val: number | null | undefined) {
  if (val == null) return "text-slate-400";
  if (val >= 0.8) return "text-emerald-600";
  if (val >= 0.6) return "text-amber-600";
  return "text-red-500";
}

// ─────────────────────────────────────────────────────────────────
// Status badge
// ─────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
          <CheckCircle2 size={14} />Completed
        </span>
      );
    case "RUNNING":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
          <Loader2 size={14} className="animate-spin" />Running
        </span>
      );
    case "FAILED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700">
          <XCircle size={14} />Failed
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600">
          <Clock size={14} />Pending
        </span>
      );
  }
}

// ─────────────────────────────────────────────────────────────────
// Section card wrapper
// ─────────────────────────────────────────────────────────────────

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4 text-sm font-semibold text-slate-700">
        <span className="text-indigo-500">{icon}</span>
        {title}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Stat block
// ─────────────────────────────────────────────────────────────────

function StatBlock({
  label,
  value,
  valueClass,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  valueClass?: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-center">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`mt-1.5 text-2xl font-bold ${valueClass ?? "text-slate-800"}`}>
        {value}
      </p>
      {sub && <p className="mt-0.5 text-[10px] text-slate-400">{sub}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// ROC Curve approximation chart
// ─────────────────────────────────────────────────────────────────

function RocCurveChart({ aucScore }: { aucScore: number }) {
  // We don't have the actual curve points from the backend, so we show
  // a visual approximation using the AUC score to shape a Bezier-like curve.
  // This is clearly labelled as an approximation.
  const data = useMemo(() => {
    const pts: { fpr: number; tpr: number; random: number }[] = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const fpr = i / steps;
      // Approximate TPR using a power curve calibrated to the AUC value
      // AUC = integral of TPR over [0,1] FPR → power = ln(2/(2*AUC-1+ε)) heuristic
      const exp = Math.max(0.05, 2 - 2 * aucScore);
      const tpr = Math.min(1, Math.pow(fpr, exp));
      pts.push({ fpr: parseFloat(fpr.toFixed(2)), tpr: parseFloat(tpr.toFixed(3)), random: fpr });
    }
    return pts;
  }, [aucScore]);

  return (
    <div>
      <div className="mb-1 flex items-center gap-2 text-xs text-slate-400">
        <Info size={12} />
        Approximated ROC curve based on AUC score (actual curve points not stored by backend)
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="fpr"
            label={{ value: "False Positive Rate", position: "insideBottom", offset: -2, fontSize: 11, fill: "#94a3b8" }}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            domain={[0, 1]}
            tickFormatter={(v) => v.toFixed(1)}
          />
          <YAxis
            domain={[0, 1]}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            tickFormatter={(v) => v.toFixed(1)}
            label={{ value: "True Positive Rate", angle: -90, position: "insideLeft", offset: 10, fontSize: 11, fill: "#94a3b8" }}
          />
          <Tooltip
            formatter={(value, name) =>
              typeof value === "number"
                ? [value.toFixed(3), name === "tpr" ? "TPR (model)" : "Random"]
                : [String(value ?? ""), String(name ?? "")]
            }
            contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 11 }}
          />
          <Line
            type="monotone"
            dataKey="random"
            stroke="#cbd5e1"
            strokeDasharray="4 4"
            dot={false}
            strokeWidth={1.5}
            name="Random"
          />
          <Line
            type="monotone"
            dataKey="tpr"
            stroke="#6366f1"
            dot={false}
            strokeWidth={2.5}
            name="Model"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Metrics bar chart
// ─────────────────────────────────────────────────────────────────

function MetricsBarChart({ metrics }: { metrics: ExperimentMetrics }) {
  const data = METRIC_KEYS
    .map((k) => ({
      name: METRIC_LABELS[k],
      value:
        metrics[k] != null
          ? parseFloat(((metrics[k] as number) * 100).toFixed(2))
          : null,
    }))
    .filter((d) => d.value != null);

  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fontSize: 11, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}%`}
        />
        <Tooltip
          formatter={(v) => typeof v === "number" ? [`${v.toFixed(2)}%`] : [String(v ?? "")]}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Score">
          {data.map((_, i) => (
            <Cell key={i} fill={METRIC_COLORS[i % METRIC_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─────────────────────────────────────────────────────────────────
// Sibling experiments comparison chart (within same dataset)
// ─────────────────────────────────────────────────────────────────

function SiblingComparisonChart({
  current,
  siblings,
}: {
  current: Experiment;
  siblings: Experiment[];
}) {
  const all = [current, ...siblings.filter((s) => s.id !== current.id)];
  const completed = all.filter(
    (e) => e.status === "COMPLETED" && e.metricsJson
  );
  if (completed.length < 2) return null;

  const chartData = METRIC_KEYS.map((k) => {
    const entry: Record<string, string | number> = { metric: METRIC_LABELS[k] };
    completed.forEach((e) => {
      const v = (e.metricsJson as ExperimentMetrics)?.[k];
      entry[modelLabel(e.model)] =
        v != null ? parseFloat((v * 100).toFixed(2)) : 0;
    });
    return entry;
  });

  const barColors = ["#6366f1", "#10b981", "#f59e0b"];

  return (
    <div>
      <p className="mb-3 text-xs text-slate-400">
        All completed models trained on the same dataset — {all[0].datasetId}
      </p>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="metric"
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            formatter={(v) => typeof v === "number" ? [`${v.toFixed(2)}%`] : [String(v ?? "")]}
            contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          {completed.map((e, i) => (
            <Bar
              key={e.id}
              dataKey={modelLabel(e.model)}
              fill={barColors[i % barColors.length]}
              radius={[3, 3, 0, 0]}
              opacity={e.id === current.id ? 1 : 0.65}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Classification report table (derived from stored metrics)
// ─────────────────────────────────────────────────────────────────

function ClassificationReport({ metrics }: { metrics: ExperimentMetrics }) {
  // The backend stores weighted-average metrics only (not per-class breakdown),
  // so we present a summary report with weighted averages.
  const rows = [
    { label: "Weighted Avg", ...metrics },
  ];

  return (
    <div className="overflow-x-auto">
      <p className="mb-3 text-xs text-slate-400">
        Weighted-average metrics stored from training (per-class breakdown not stored by backend).
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-left">
            <th className="pb-3 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Class</th>
            <th className="pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Precision</th>
            <th className="pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Recall</th>
            <th className="pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">F1 Score</th>
            <th className="pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Accuracy</th>
            <th className="pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">ROC AUC</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-slate-50">
              <td className="py-3 pr-4 font-semibold text-slate-700">{r.label}</td>
              <td className={`px-4 py-3 font-mono font-semibold ${metricColorClass(r.precision)}`}>
                {fmtPct(r.precision)}
              </td>
              <td className={`px-4 py-3 font-mono font-semibold ${metricColorClass(r.recall)}`}>
                {fmtPct(r.recall)}
              </td>
              <td className={`px-4 py-3 font-mono font-semibold ${metricColorClass(r.f1)}`}>
                {fmtPct(r.f1)}
              </td>
              <td className={`px-4 py-3 font-mono font-semibold ${metricColorClass(r.accuracy)}`}>
                {fmtPct(r.accuracy)}
              </td>
              <td className={`px-4 py-3 font-mono font-semibold ${metricColorClass(r.roc_auc)}`}>
                {fmtPct(r.roc_auc)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────

export default function ExperimentDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const experimentId = Number(params.id);
  const projectId = Number(searchParams.get("projectId"));
  const datasetId = Number(searchParams.get("datasetId"));

  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [siblings, setSiblings] = useState<Experiment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchData() {
    if (!projectId || !datasetId || !experimentId) {
      setError(
        "Missing projectId or datasetId. Open this experiment from the Experiments list."
      );
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [projectRes, datasetRes, experimentsRes] = await Promise.all([
        api.get<Project>(`/projects/${projectId}`),
        api.get<Dataset>(`/projects/${projectId}/datasets/${datasetId}`),
        api.get<Experiment[]>(
          `/projects/${projectId}/datasets/${datasetId}/experiments`
        ),
      ]);

      setProject(projectRes.data);
      setDataset(datasetRes.data);

      const all = experimentsRes.data;
      const found = all.find((e) => e.id === experimentId);
      if (!found) {
        setError(`Experiment #${experimentId} not found in this dataset.`);
        return;
      }
      setExperiment(found);
      setSiblings(all.filter((e) => e.id !== experimentId));
    } catch {
      setError(
        "Could not load experiment. The API may be unavailable or the experiment may not exist."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experimentId, projectId, datasetId]);

  const metrics = experiment?.metricsJson as ExperimentMetrics | null | undefined;
  const config = experiment?.configJson as ExperimentConfig | null | undefined;
  const hasMetrics = metrics && Object.values(metrics).some((v) => v != null);

  // ── Render: loading ────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8fc]">
        <Sidebar />
        <div className="min-h-screen pl-64">
          <Topbar pageTitle="Experiment Details" breadcrumb="Workspace / Experiments / Detail" />
          <main className="flex min-h-96 items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 size={28} className="animate-spin text-indigo-500" />
              <p className="text-sm text-slate-500">Loading experiment…</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // ── Render: error ──────────────────────────────────────────────

  if (error || !experiment) {
    return (
      <div className="min-h-screen bg-[#f7f8fc]">
        <Sidebar />
        <div className="min-h-screen pl-64">
          <Topbar pageTitle="Experiment Details" breadcrumb="Workspace / Experiments / Detail" />
          <main className="mx-auto max-w-7xl px-8 py-9">
            <Link
              href="/experiments"
              className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft size={15} />
              Back to Experiments
            </Link>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-6 py-5 text-red-700">
              <AlertCircle size={20} />
              <div>
                <p className="font-semibold">Could not load experiment</p>
                <p className="mt-1 text-sm">{error || "Experiment not found."}</p>
              </div>
              <button
                onClick={fetchData}
                className="ml-auto flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-sm hover:bg-red-100"
              >
                <RefreshCw size={13} />Retry
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // ── Render: main ───────────────────────────────────────────────

  const resultJson = experiment.resultJson as { testSamples?: number; error?: string } | null;
  const datasetStats = config?.dataset;
  const hyperparams = config?.model?.hyperparameters;

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />
      <div className="min-h-screen pl-64">
        <Topbar
          pageTitle={modelLabel(experiment.model)}
          breadcrumb={`Workspace / Experiments / #${experiment.id}`}
        />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">

          {/* Back + header */}
          <section>
            <Link
              href="/experiments"
              className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft size={15} />
              Back to Experiments
            </Link>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                    <FlaskConical size={22} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      {modelLabel(experiment.model)}
                    </h1>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Experiment #{experiment.id}
                      {experiment.name && (
                        <span className="ml-2 text-slate-400">· {experiment.name}</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Context breadcrumb */}
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                  {project && (
                    <Link
                      href={`/projects/${project.id}`}
                      className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium border border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
                    >
                      <FolderKanban size={13} />
                      {project.name}
                    </Link>
                  )}
                  {dataset && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-600">
                      <Database size={13} />
                      {dataset.name}
                    </div>
                  )}
                  {config?.targetColumn && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-600">
                      <Tag size={13} />
                      Target: <span className="ml-1 font-mono">{config.targetColumn}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <StatusBadge status={experiment.status} />
                <button
                  onClick={fetchData}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw size={14} />Refresh
                </button>
              </div>
            </div>
          </section>

          {/* Failed error message */}
          {experiment.status === "FAILED" && resultJson?.error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
              <XCircle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Training failed</p>
                <p className="mt-1 font-mono text-sm">{resultJson.error}</p>
              </div>
            </div>
          )}

          {/* Pending / Running banner */}
          {(experiment.status === "PENDING" || experiment.status === "RUNNING") && (
            <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-5 py-4 text-blue-700">
              <Loader2 size={18} className="animate-spin shrink-0" />
              <div>
                <p className="font-semibold">
                  {experiment.status === "RUNNING" ? "Training in progress…" : "Waiting to start…"}
                </p>
                <p className="mt-0.5 text-sm">
                  Metrics and results will appear once training completes. Refresh to check status.
                </p>
              </div>
            </div>
          )}

          {/* Top metrics grid */}
          {hasMetrics && (
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {METRIC_KEYS.map((k) => {
                const v = metrics?.[k];
                return (
                  <StatBlock
                    key={k}
                    label={METRIC_LABELS[k]}
                    value={v != null ? `${(v * 100).toFixed(1)}%` : "—"}
                    valueClass={metricColorClass(v)}
                  />
                );
              })}
            </section>
          )}

          {/* Training summary */}
          {datasetStats && (
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatBlock
                label="Train Samples"
                value={(datasetStats.trainSamples ?? "—").toLocaleString()}
              />
              <StatBlock
                label="Test Samples"
                value={(datasetStats.testSamples ?? "—").toLocaleString()}
              />
              <StatBlock
                label="Features"
                value={(datasetStats.featureCount ?? "—").toLocaleString()}
              />
              <StatBlock
                label="Problem Type"
                value={config?.problemType ?? "—"}
                valueClass="text-indigo-600 capitalize"
              />
            </section>
          )}

          {/* Two-column: Configuration + Metrics Chart */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

            {/* Configuration */}
            <Card title="Configuration" icon={<Cpu size={16} />}>
              <dl className="space-y-3 text-sm">
                <Row label="Model" value={modelLabel(experiment.model)} />
                <Row label="Problem Type" value={config?.problemType ?? "—"} />
                <Row
                  label="Target Column"
                  value={
                    <span className="font-mono">{config?.targetColumn ?? "—"}</span>
                  }
                />
                {config?.split && (
                  <>
                    <Row
                      label="Test Split"
                      value={`${((config.split.testSize ?? 0.2) * 100).toFixed(0)}%`}
                    />
                    <Row
                      label="Random State"
                      value={String(config.split.randomState ?? 42)}
                    />
                    <Row
                      label="Stratified"
                      value={config.split.stratified ? "Yes" : "No"}
                    />
                  </>
                )}
                {config?.preprocessing && (
                  <>
                    <div className="border-t border-slate-100 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Preprocessing
                    </div>
                    <Row
                      label="Numeric Imputation"
                      value={config.preprocessing.numeric?.imputation ?? "—"}
                    />
                    <Row
                      label="Numeric Scaling"
                      value={config.preprocessing.numeric?.scaling ?? "—"}
                    />
                    <Row
                      label="Categorical Imputation"
                      value={config.preprocessing.categorical?.imputation ?? "—"}
                    />
                    <Row
                      label="Categorical Encoding"
                      value={config.preprocessing.categorical?.encoding ?? "—"}
                    />
                  </>
                )}
                <div className="border-t border-slate-100 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Timestamps
                </div>
                <Row label="Created" value={fmtDate(experiment.createdAt)} />
                <Row label="Completed" value={fmtDate(experiment.completedAt)} />
              </dl>
            </Card>

            {/* Metrics chart */}
            <Card title="Metrics Overview" icon={<BarChart2 size={16} />}>
              {hasMetrics ? (
                <MetricsBarChart metrics={metrics!} />
              ) : (
                <div className="flex h-48 items-center justify-center text-sm text-slate-400">
                  No metrics available yet.
                </div>
              )}
            </Card>
          </div>

          {/* Hyperparameters */}
          {hyperparams && Object.keys(hyperparams).length > 0 && (
            <Card title="Hyperparameters" icon={<Zap size={16} />}>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
                {Object.entries(hyperparams).map(([k, v]) => (
                  <div key={k} className="flex items-baseline gap-2">
                    <span className="font-mono text-xs text-slate-400">{k}</span>
                    <span className="font-medium text-slate-700">
                      {v == null ? "null" : String(v)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Classification Report */}
          {hasMetrics && (
            <Card title="Classification Report" icon={<Info size={16} />}>
              <ClassificationReport metrics={metrics!} />
            </Card>
          )}

          {/* ROC Curve */}
          {metrics?.roc_auc != null && (
            <Card title="ROC Curve" icon={<BarChart2 size={16} />}>
              <div className="mb-3 flex items-center gap-3">
                <span className="text-sm font-medium text-slate-700">
                  AUC = {fmtPct(metrics.roc_auc)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    metrics.roc_auc >= 0.9
                      ? "bg-emerald-100 text-emerald-700"
                      : metrics.roc_auc >= 0.7
                        ? "bg-amber-100 text-amber-700"
                        : "bg-red-100 text-red-700"
                  }`}
                >
                  {metrics.roc_auc >= 0.9
                    ? "Excellent"
                    : metrics.roc_auc >= 0.8
                      ? "Good"
                      : metrics.roc_auc >= 0.7
                        ? "Fair"
                        : "Poor"}
                </span>
              </div>
              <RocCurveChart aucScore={metrics.roc_auc} />
            </Card>
          )}

          {/* Sibling model comparison */}
          {siblings.some((s) => s.status === "COMPLETED") && (
            <Card title="Dataset Model Comparison" icon={<BarChart2 size={16} />}>
              <SiblingComparisonChart current={experiment} siblings={siblings} />
            </Card>
          )}

          {/* Training result */}
          <Card title="Training Result" icon={<CheckCircle2 size={16} />}>
            <dl className="space-y-3 text-sm">
              <Row label="Status" value={<StatusBadge status={experiment.status} />} />
              <Row
                label="Test Samples"
                value={
                  resultJson?.testSamples != null
                    ? resultJson.testSamples.toLocaleString()
                    : "—"
                }
              />
              {resultJson?.error && (
                <Row
                  label="Error"
                  value={
                    <span className="font-mono text-xs text-red-600">
                      {resultJson.error}
                    </span>
                  }
                />
              )}
            </dl>
          </Card>

          {/* Dataset info */}
          {dataset && (
            <Card title="Dataset" icon={<Database size={16} />}>
              <dl className="space-y-3 text-sm">
                <Row label="Name" value={dataset.name} />
                <Row label="Dataset ID" value={`#${dataset.id}`} />
                <Row
                  label="Rows"
                  value={dataset.rows?.toLocaleString() ?? "—"}
                />
                <Row
                  label="Columns"
                  value={dataset.columns?.toLocaleString() ?? "—"}
                />
                <Row
                  label="Target Column"
                  value={
                    <span className="font-mono">{dataset.targetColumn ?? "—"}</span>
                  }
                />
                <Row label="Problem Type" value={dataset.problemType ?? "—"} />
              </dl>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Row helper
// ─────────────────────────────────────────────────────────────────

function Row({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <dt className="w-40 shrink-0 text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-800">{value}</dd>
    </div>
  );
}
