"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpDown,
  BarChart2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Download,
  FlaskConical,
  FolderKanban,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type { Dataset, Experiment, ExperimentMetrics, Project } from "@/types";

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

interface EnrichedExperiment extends Experiment {
  project: Project;
  dataset: Dataset;
}

type SortKey = "id" | "model" | "status" | "accuracy" | "f1" | "createdAt";
type SortDir = "asc" | "desc";
type Status = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
const ALL_STATUSES: Status[] = ["PENDING", "RUNNING", "COMPLETED", "FAILED"];
const PAGE_SIZES = [10, 25, 50] as const;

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
const BAR_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function fmtPct(val?: number | null): string {
  if (val == null) return "—";
  return `${(val * 100).toFixed(1)}%`;
}

function modelLabel(model: string) {
  return MODEL_LABELS[model] ?? model.replace(/_/g, " ");
}

function getMetric(exp: EnrichedExperiment, key: keyof ExperimentMetrics) {
  return (exp.metricsJson as ExperimentMetrics | null | undefined)?.[key] ?? null;
}

function metricColor(val: number | null) {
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
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={11} />Completed
        </span>
      );
    case "RUNNING":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
          <Loader2 size={11} className="animate-spin" />Running
        </span>
      );
    case "FAILED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
          <XCircle size={11} />Failed
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          <Clock size={11} />Pending
        </span>
      );
  }
}

// ─────────────────────────────────────────────────────────────────
// Comparison panel
// ─────────────────────────────────────────────────────────────────

function ComparisonPanel({
  selected,
  experiments,
  onClose,
}: {
  selected: Set<number>;
  experiments: EnrichedExperiment[];
  onClose: () => void;
}) {
  const exps = experiments.filter((e) => selected.has(e.id));

  // Best model per metric
  const bestPerMetric = useMemo(() => {
    const best: Record<string, number | null> = {};
    METRIC_KEYS.forEach((k) => {
      let max: number | null = null;
      exps.forEach((e) => {
        const v = getMetric(e, k);
        if (v != null && (max === null || v > max)) max = v;
      });
      best[k] = max;
    });
    return best;
  }, [exps]);

  // Overall best (by accuracy then f1)
  const overallBest = useMemo(() => {
    return exps.reduce<EnrichedExperiment | null>((best, e) => {
      if (!best) return e;
      const ba = getMetric(best, "accuracy") ?? 0;
      const ea = getMetric(e, "accuracy") ?? 0;
      if (ea > ba) return e;
      if (ea === ba) {
        const bf = getMetric(best, "f1") ?? 0;
        const ef = getMetric(e, "f1") ?? 0;
        return ef > bf ? e : best;
      }
      return best;
    }, null);
  }, [exps]);

  // Chart data
  const chartData = METRIC_KEYS.map((key) => {
    const entry: Record<string, string | number> = {
      metric: METRIC_LABELS[key],
    };
    exps.forEach((e) => {
      const v = getMetric(e, key);
      entry[modelLabel(e.model)] = v != null ? parseFloat((v * 100).toFixed(2)) : 0;
    });
    return entry;
  });

  return (
    <div className="rounded-xl border border-indigo-200 bg-white shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <BarChart2 size={16} className="text-indigo-500" />
          Comparing {exps.length} Experiments
          {overallBest && (
            <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              Best: {modelLabel(overallBest.model)}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Metrics table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left">
                <th className="pb-3 pr-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Metric
                </th>
                {exps.map((e) => (
                  <th
                    key={e.id}
                    className="pb-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    <div>{modelLabel(e.model)}</div>
                    <div className="mt-0.5 font-normal normal-case text-slate-400">
                      #{e.id} · {e.dataset.name}
                    </div>
                    {overallBest?.id === e.id && (
                      <span className="mt-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        BEST
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {METRIC_KEYS.map((key) => (
                <tr key={key}>
                  <td className="py-3 pr-4 font-medium text-slate-600">
                    {METRIC_LABELS[key]}
                  </td>
                  {exps.map((e) => {
                    const v = getMetric(e, key);
                    const isBest =
                      v != null && bestPerMetric[key] === v;
                    return (
                      <td key={e.id} className="px-4 py-3">
                        <span
                          className={`font-mono font-semibold ${metricColor(v)} ${isBest ? "underline decoration-dotted" : ""}`}
                        >
                          {fmtPct(v)}
                        </span>
                        {isBest && (
                          <span className="ml-1 text-[10px] text-emerald-500">
                            ↑
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-600">
                  Test Samples
                </td>
                {exps.map((e) => (
                  <td key={e.id} className="px-4 py-3 font-mono text-slate-700">
                    {e.resultJson?.testSamples?.toLocaleString() ?? "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bar chart */}
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Metric Comparison (%)
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={chartData}
              margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
            >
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
                formatter={(value) => typeof value === "number" ? [`${value.toFixed(1)}%`] : [String(value ?? "")]}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              />
              {exps.map((e, i) => (
                <Bar
                  key={e.id}
                  dataKey={modelLabel(e.model)}
                  fill={BAR_COLORS[i % BAR_COLORS.length]}
                  radius={[3, 3, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Sortable column header
// ─────────────────────────────────────────────────────────────────

function SortHeader({
  label,
  col,
  current,
  dir,
  onSort,
}: {
  label: string;
  col: SortKey;
  current: SortKey;
  dir: SortDir;
  onSort: (col: SortKey) => void;
}) {
  const active = current === col;
  return (
    <button
      onClick={() => onSort(col)}
      className={`flex items-center gap-1 text-xs font-semibold uppercase tracking-wide transition ${
        active ? "text-indigo-600" : "text-slate-500 hover:text-slate-700"
      }`}
    >
      {label}
      <ArrowUpDown
        size={11}
        className={active ? "text-indigo-500" : "text-slate-300"}
      />
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<EnrichedExperiment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState<number | "all">("all");
  const [datasetFilter, setDatasetFilter] = useState<number | "all">("all");
  const [modelFilter, setModelFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");

  // Sorting
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<10 | 25 | 50>(10);

  // Comparison
  const [compareMode, setCompareMode] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [showComparison, setShowComparison] = useState(false);

  // ── Fetch ──────────────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSelected(new Set());
      setShowComparison(false);

      const projectsRes = await api.get<Project[]>("/projects");
      const projects = projectsRes.data;
      if (projects.length === 0) {
        setExperiments([]);
        return;
      }

      const datasetResults = await Promise.allSettled(
        projects.map((project) =>
          api
            .get<Dataset[]>(`/projects/${project.id}/datasets`)
            .then((res) => ({ project, datasets: res.data }))
        )
      );

      const experimentFetches: Promise<EnrichedExperiment[]>[] = [];
      datasetResults.forEach((r) => {
        if (r.status !== "fulfilled") return;
        const { project, datasets } = r.value;
        datasets.forEach((dataset) => {
          experimentFetches.push(
            api
              .get<Experiment[]>(
                `/projects/${project.id}/datasets/${dataset.id}/experiments`
              )
              .then((res) =>
                res.data.map<EnrichedExperiment>((exp) => ({
                  ...exp,
                  project,
                  dataset,
                }))
              )
              .catch(() => [])
          );
        });
      });

      const groups = await Promise.all(experimentFetches);
      const merged = groups.flat();
      merged.sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime()
      );
      setExperiments(merged);
    } catch {
      setError(
        "Unable to load experiments. Check whether the backend API is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    setDatasetFilter("all");
  }, [projectFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, projectFilter, datasetFilter, modelFilter, statusFilter, sortKey, sortDir, pageSize]);

  // ── Derived ────────────────────────────────────────────────────

  const projects = useMemo(() => {
    const seen = new Map<number, Project>();
    experiments.forEach((e) => {
      if (!seen.has(e.project.id)) seen.set(e.project.id, e.project);
    });
    return Array.from(seen.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [experiments]);

  const datasetsForProject = useMemo(() => {
    const seen = new Map<number, Dataset>();
    experiments
      .filter((e) => projectFilter === "all" || e.project.id === projectFilter)
      .forEach((e) => {
        if (!seen.has(e.dataset.id)) seen.set(e.dataset.id, e.dataset);
      });
    return Array.from(seen.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [experiments, projectFilter]);

  const models = useMemo(() => {
    const seen = new Set<string>();
    experiments.forEach((e) => seen.add(e.model));
    return Array.from(seen).sort();
  }, [experiments]);

  const statusCounts = useMemo(() => {
    const c: Record<string, number> = {
      PENDING: 0, RUNNING: 0, COMPLETED: 0, FAILED: 0,
    };
    experiments.forEach((e) => {
      if (e.status in c) c[e.status]++;
    });
    return c;
  }, [experiments]);

  const filtered = useMemo(() => {
    let list = experiments.filter((e) => {
      if (projectFilter !== "all" && e.project.id !== projectFilter) return false;
      if (datasetFilter !== "all" && e.dataset.id !== datasetFilter) return false;
      if (modelFilter !== "all" && e.model !== modelFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        (e.name ?? "").toLowerCase().includes(q) ||
        e.model.toLowerCase().includes(q) ||
        e.project.name.toLowerCase().includes(q) ||
        e.dataset.name.toLowerCase().includes(q) ||
        e.status.toLowerCase().includes(q)
      );
    });

    // Sort
    list = [...list].sort((a, b) => {
      let va: string | number = 0;
      let vb: string | number = 0;
      switch (sortKey) {
        case "id":
          va = a.id; vb = b.id; break;
        case "model":
          va = a.model; vb = b.model; break;
        case "status":
          va = a.status; vb = b.status; break;
        case "accuracy":
          va = getMetric(a, "accuracy") ?? -1;
          vb = getMetric(b, "accuracy") ?? -1;
          break;
        case "f1":
          va = getMetric(a, "f1") ?? -1;
          vb = getMetric(b, "f1") ?? -1;
          break;
        case "createdAt":
          va = new Date(a.createdAt ?? 0).getTime();
          vb = new Date(b.createdAt ?? 0).getTime();
          break;
      }
      if (typeof va === "string") {
        return sortDir === "asc"
          ? va.localeCompare(vb as string)
          : (vb as string).localeCompare(va);
      }
      return sortDir === "asc" ? (va as number) - (vb as number) : (vb as number) - (va as number);
    });

    return list;
  }, [
    experiments, projectFilter, datasetFilter, modelFilter,
    statusFilter, search, sortKey, sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSlice = filtered.slice((page - 1) * pageSize, page * pageSize);

  const hasFilters =
    search !== "" ||
    projectFilter !== "all" ||
    datasetFilter !== "all" ||
    modelFilter !== "all" ||
    statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setProjectFilter("all");
    setDatasetFilter("all");
    setModelFilter("all");
    setStatusFilter("all");
  }

  function handleSort(col: SortKey) {
    if (sortKey === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col);
      setSortDir("desc");
    }
  }

  // ── Selection ──────────────────────────────────────────────────

  function toggleSelect(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const completedOnPage = pageSlice.filter((e) => e.status === "COMPLETED");
  const allPageCompleteSelected =
    completedOnPage.length > 0 &&
    completedOnPage.every((e) => selected.has(e.id));

  function toggleSelectAll() {
    if (allPageCompleteSelected) {
      setSelected((prev) => {
        const next = new Set(prev);
        completedOnPage.forEach((e) => next.delete(e.id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        completedOnPage.forEach((e) => next.add(e.id));
        return next;
      });
    }
  }

  // ── Export ─────────────────────────────────────────────────────

  function exportCSV() {
    const rows = filtered;
    const headers = [
      "ID", "Name", "Model", "Project", "Dataset",
      "Status", "Accuracy", "Precision", "Recall", "F1", "ROC_AUC",
      "Test Samples", "Created", "Completed",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((e) => {
        const m = e.metricsJson as ExperimentMetrics | null | undefined;
        return [
          e.id,
          `"${e.name ?? ""}"`,
          e.model,
          `"${e.project.name}"`,
          `"${e.dataset.name}"`,
          e.status,
          m?.accuracy?.toFixed(4) ?? "",
          m?.precision?.toFixed(4) ?? "",
          m?.recall?.toFixed(4) ?? "",
          m?.f1?.toFixed(4) ?? "",
          m?.roc_auc?.toFixed(4) ?? "",
          e.resultJson?.testSamples ?? "",
          e.createdAt ?? "",
          e.completedAt ?? "",
        ].join(",");
      }),
    ];
    download("experiments.csv", "text/csv", lines.join("\n"));
  }

  function exportJSON() {
    const rows = filtered.map((e) => ({
      id: e.id,
      name: e.name,
      model: e.model,
      project: e.project.name,
      projectId: e.project.id,
      dataset: e.dataset.name,
      datasetId: e.dataset.id,
      status: e.status,
      metrics: e.metricsJson,
      testSamples: e.resultJson?.testSamples,
      createdAt: e.createdAt,
      completedAt: e.completedAt,
    }));
    download(
      "experiments.json",
      "application/json",
      JSON.stringify(rows, null, 2)
    );
  }

  function download(filename: string, type: string, content: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Render ─────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />
      <div className="min-h-screen pl-64">
        <Topbar pageTitle="Experiments" breadcrumb="Workspace / Experiments" />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">

          {/* Header */}
          <section className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-sm font-medium text-indigo-600">EXPERIMENT TRACKER</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                All Experiments
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Training runs and evaluation results across all projects.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {!loading && !error && experiments.length > 0 && (
                <>
                  <button
                    onClick={() => {
                      setCompareMode((v) => {
                        if (v) {
                          setSelected(new Set());
                          setShowComparison(false);
                        }
                        return !v;
                      });
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium shadow-sm transition ${
                      compareMode
                        ? "border-indigo-400 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <BarChart2 size={15} />
                    {compareMode ? "Exit Compare" : "Compare"}
                  </button>
                  <div className="relative">
                    <button
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
                      onClick={(e) => {
                        const menu = (e.currentTarget.nextSibling as HTMLElement);
                        menu.classList.toggle("hidden");
                      }}
                    >
                      <Download size={15} />
                      Export
                      <ChevronDown size={13} />
                    </button>
                    <div className="hidden absolute right-0 top-full z-20 mt-1 w-36 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                      <button
                        onClick={() => { exportCSV(); }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Export CSV
                      </button>
                      <button
                        onClick={() => { exportJSON(); }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Export JSON
                      </button>
                    </div>
                  </div>
                </>
              )}
              <button
                onClick={fetchAll}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>
          </section>

          {/* Error */}
          {error && (
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span className="flex items-center gap-2">
                <AlertCircle size={15} />{error}
              </span>
              <button onClick={fetchAll} className="ml-4 rounded p-1 hover:bg-red-100">
                <RefreshCw size={14} />
              </button>
            </div>
          )}

          {/* Compare mode banner */}
          {compareMode && !showComparison && (
            <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-700">
              <span className="flex items-center gap-2">
                <BarChart2 size={15} />
                Select 2–5 <strong>Completed</strong> experiments to compare.
                {selected.size > 0 && (
                  <span className="ml-1 font-semibold">
                    {selected.size} selected
                  </span>
                )}
              </span>
              {selected.size >= 2 && (
                <button
                  onClick={() => setShowComparison(true)}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Zap size={13} />
                  Compare {selected.size} models
                </button>
              )}
            </div>
          )}

          {/* Comparison panel */}
          {showComparison && selected.size >= 2 && (
            <ComparisonPanel
              selected={selected}
              experiments={experiments}
              onClose={() => setShowComparison(false)}
            />
          )}

          {/* Status summary */}
          {!loading && !error && experiments.length > 0 && (
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {ALL_STATUSES.map((s) => {
                const count = statusCounts[s] ?? 0;
                const cfg = {
                  PENDING:   { bg: "bg-slate-50",   border: "border-slate-200",  text: "text-slate-600",   icon: <Clock size={16} className="text-slate-400" /> },
                  RUNNING:   { bg: "bg-blue-50",    border: "border-blue-200",   text: "text-blue-700",    icon: <Loader2 size={16} className="animate-spin text-blue-500" /> },
                  COMPLETED: { bg: "bg-emerald-50", border: "border-emerald-200",text: "text-emerald-700", icon: <CheckCircle2 size={16} className="text-emerald-500" /> },
                  FAILED:    { bg: "bg-red-50",     border: "border-red-200",    text: "text-red-700",     icon: <XCircle size={16} className="text-red-500" /> },
                }[s];
                return (
                  <button
                    key={s}
                    onClick={() => setStatusFilter((p) => (p === s ? "all" : s))}
                    className={`flex items-center justify-between rounded-xl border p-4 text-left transition hover:shadow-sm ${cfg.bg} ${cfg.border} ${
                      statusFilter === s ? "ring-2 ring-indigo-400" : ""
                    }`}
                  >
                    <div>
                      <p className={`text-2xl font-bold ${cfg.text}`}>{count}</p>
                      <p className="mt-0.5 text-xs font-medium capitalize text-slate-500">
                        {s.toLowerCase()}
                      </p>
                    </div>
                    {cfg.icon}
                  </button>
                );
              })}
            </section>
          )}

          {/* Filters */}
          {!loading && !error && (
            <section className="flex flex-wrap items-center gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
                <Search size={15} className="shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, model, project or dataset…"
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
                {search && (
                  <button onClick={() => setSearch("")} className="shrink-0 text-slate-400 hover:text-slate-600">
                    <X size={14} />
                  </button>
                )}
              </div>

              <select
                value={projectFilter === "all" ? "all" : String(projectFilter)}
                onChange={(e) =>
                  setProjectFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All projects</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>

              <select
                value={datasetFilter === "all" ? "all" : String(datasetFilter)}
                onChange={(e) =>
                  setDatasetFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All datasets</option>
                {datasetsForProject.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>

              <select
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All models</option>
                {models.map((m) => <option key={m} value={m}>{modelLabel(m)}</option>)}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as Status | "all")}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All statuses</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
                ))}
              </select>

              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-50"
                >
                  <X size={14} />Clear
                </button>
              )}
            </section>
          )}

          {/* Content */}
          {loading ? (
            <LoadingState />
          ) : experiments.length === 0 ? (
            <EmptyState />
          ) : filtered.length === 0 ? (
            <NoResultsState onClear={clearFilters} />
          ) : (
            <section className="space-y-4">
              {/* Count + page size */}
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {filtered.length === experiments.length
                    ? `${experiments.length} experiment${experiments.length !== 1 ? "s" : ""}`
                    : `${filtered.length} of ${experiments.length} experiments`}
                  {compareMode && selected.size > 0 && (
                    <span className="ml-2 font-semibold text-indigo-600">
                      · {selected.size} selected
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>Show</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value) as 10 | 25 | 50)}
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-sm outline-none"
                  >
                    {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <span>per page</span>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-left">
                      {compareMode && (
                        <th className="w-10 pl-4 py-4">
                          <input
                            type="checkbox"
                            checked={allPageCompleteSelected}
                            onChange={toggleSelectAll}
                            className="rounded border-slate-300"
                            title="Select all completed on this page"
                          />
                        </th>
                      )}
                      <th className="px-4 py-4">
                        <SortHeader label="ID" col="id" current={sortKey} dir={sortDir} onSort={handleSort} />
                      </th>
                      <th className="px-4 py-4">
                        <SortHeader label="Experiment" col="model" current={sortKey} dir={sortDir} onSort={handleSort} />
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Project</th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Dataset</th>
                      <th className="px-4 py-4">
                        <SortHeader label="Status" col="status" current={sortKey} dir={sortDir} onSort={handleSort} />
                      </th>
                      <th className="px-4 py-4">
                        <SortHeader label="Accuracy" col="accuracy" current={sortKey} dir={sortDir} onSort={handleSort} />
                      </th>
                      <th className="px-4 py-4">
                        <SortHeader label="F1" col="f1" current={sortKey} dir={sortDir} onSort={handleSort} />
                      </th>
                      <th className="px-4 py-4">
                        <SortHeader label="Created" col="createdAt" current={sortKey} dir={sortDir} onSort={handleSort} />
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageSlice.map((exp) => {
                      const isSelected = selected.has(exp.id);
                      const canSelect = exp.status === "COMPLETED";
                      const acc = getMetric(exp, "accuracy");
                      const f1 = getMetric(exp, "f1");
                      return (
                        <tr
                          key={exp.id}
                          className={`group transition ${
                            isSelected ? "bg-indigo-50" : "hover:bg-slate-50"
                          }`}
                        >
                          {compareMode && (
                            <td className="pl-4 py-4">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={!canSelect}
                                onChange={() => canSelect && toggleSelect(exp.id)}
                                className="rounded border-slate-300 disabled:opacity-30"
                                title={canSelect ? "Select for comparison" : "Only completed experiments can be compared"}
                              />
                            </td>
                          )}
                          <td className="px-4 py-4">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-500">
                              #{exp.id}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                <FlaskConical size={16} />
                              </div>
                              <div>
                                <p className="font-medium text-slate-900">
                                  {modelLabel(exp.model)}
                                </p>
                                <p className="text-xs text-slate-400 truncate max-w-[180px]">
                                  {exp.name ?? "—"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <Link
                              href={`/projects/${exp.project.id}`}
                              className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600"
                            >
                              <FolderKanban size={13} className="shrink-0 text-slate-400" />
                              <span className="max-w-[120px] truncate">{exp.project.name}</span>
                            </Link>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1.5 text-sm text-slate-600">
                              <Database size={13} className="shrink-0 text-slate-400" />
                              <span className="max-w-[120px] truncate">{exp.dataset.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge status={exp.status} />
                          </td>
                          <td className="px-4 py-4">
                            <span className={`font-mono text-sm font-semibold ${metricColor(acc)}`}>
                              {fmtPct(acc)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className={`font-mono text-sm font-semibold ${metricColor(f1)}`}>
                              {fmtPct(f1)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <Calendar size={12} className="shrink-0" />
                              {fmtDate(exp.createdAt)}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <Link
                              href={`/experiments/${exp.id}?projectId=${exp.project.id}&datasetId=${exp.dataset.id}`}
                              className="flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                            >
                              Open
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-slate-400">
                  Page {page} of {totalPages} · {filtered.length} results
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    const pg = totalPages <= 7 ? i + 1 : (
                      page <= 4 ? i + 1 :
                      page >= totalPages - 3 ? totalPages - 6 + i :
                      page - 3 + i
                    );
                    return (
                      <button
                        key={pg}
                        onClick={() => setPage(pg)}
                        className={`min-w-[32px] rounded-md border px-2 py-1.5 text-xs transition ${
                          page === pg
                            ? "border-indigo-500 bg-indigo-600 font-semibold text-white"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {pg}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Sub-states
// ─────────────────────────────────────────────────────────────────

function LoadingState() {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white shadow-sm">
      <Loader2 size={28} className="animate-spin text-indigo-500" />
      <p className="text-sm text-slate-500">Loading experiments…</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <FlaskConical size={25} />
      </div>
      <div>
        <h3 className="font-semibold text-slate-900">No experiments yet</h3>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Upload a dataset, set a target column and run training from a project workspace.
        </p>
      </div>
      <Link
        href="/projects"
        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
      >
        <FolderKanban size={15} />
        Go to Projects
      </Link>
    </div>
  );
}

function NoResultsState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
      <Search size={22} className="text-slate-400" />
      <div>
        <h3 className="font-semibold text-slate-900">No experiments match your filters</h3>
        <p className="mt-1 text-sm text-slate-500">Try adjusting your search or clearing the filters.</p>
      </div>
      <button
        onClick={onClear}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
      >
        <X size={14} />Clear filters
      </button>
    </div>
  );
}
