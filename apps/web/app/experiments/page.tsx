"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  FlaskConical,
  FolderKanban,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
  X,
  Zap,
} from "lucide-react";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type {
  Dataset,
  Experiment,
  ExperimentMetrics,
  Project,
} from "@/types";

// ─────────────────────────────────────────────────────────────────
// Enriched type
// ─────────────────────────────────────────────────────────────────

interface EnrichedExperiment extends Experiment {
  project: Project;
  dataset: Dataset;
}

// ─────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────

const ALL_STATUSES = ["PENDING", "RUNNING", "COMPLETED", "FAILED"] as const;
type Status = (typeof ALL_STATUSES)[number];

const MODEL_LABELS: Record<string, string> = {
  logistic_regression: "Logistic Regression",
  random_forest: "Random Forest",
  xgboost: "XGBoost",
};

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

// ─────────────────────────────────────────────────────────────────
// Status badge
// ─────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={11} />
          Completed
        </span>
      );
    case "RUNNING":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
          <Loader2 size={11} className="animate-spin" />
          Running
        </span>
      );
    case "FAILED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
          <XCircle size={11} />
          Failed
        </span>
      );
    default: // PENDING
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          <Clock size={11} />
          Pending
        </span>
      );
  }
}

// ─────────────────────────────────────────────────────────────────
// Metric pill
// ─────────────────────────────────────────────────────────────────

function MetricPill({
  label,
  value,
}: {
  label: string;
  value?: number | null;
}) {
  if (value == null) return null;
  const pct = value * 100;
  const color =
    pct >= 80
      ? "bg-emerald-50 text-emerald-700"
      : pct >= 60
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-red-700";
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${color}`}>
      {label} {pct.toFixed(1)}%
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────
// Expandable experiment row
// ─────────────────────────────────────────────────────────────────

function ExperimentRow({ exp }: { exp: EnrichedExperiment }) {
  const [expanded, setExpanded] = useState(false);
  const metrics = exp.metricsJson as ExperimentMetrics | null | undefined;
  const hasMetrics = metrics && Object.values(metrics).some((v) => v != null);
  const workspaceHref = `/projects/${exp.project.id}`;

  return (
    <>
      <tr
        className="group cursor-pointer transition hover:bg-slate-50"
        onClick={() => setExpanded((p) => !p)}
      >
        {/* Expand chevron */}
        <td className="w-8 pl-4 pr-2 py-4 text-slate-400">
          {expanded ? (
            <ChevronDown size={15} />
          ) : (
            <ChevronRight size={15} />
          )}
        </td>

        {/* Experiment name / ID */}
        <td className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
              <FlaskConical size={16} />
            </div>
            <div>
              <p className="font-medium text-slate-900">
                {exp.name ?? modelLabel(exp.model)}
              </p>
              <p className="text-xs text-slate-400">ID #{exp.id}</p>
            </div>
          </div>
        </td>

        {/* Project */}
        <td className="px-4 py-4">
          <Link
            href={workspaceHref}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-indigo-600"
          >
            <FolderKanban size={13} className="shrink-0 text-slate-400" />
            {exp.project.name}
          </Link>
        </td>

        {/* Dataset */}
        <td className="px-4 py-4">
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Database size={13} className="shrink-0 text-slate-400" />
            <span className="max-w-[140px] truncate">{exp.dataset.name}</span>
          </div>
        </td>

        {/* Model */}
        <td className="px-4 py-4">
          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
            {modelLabel(exp.model)}
          </span>
        </td>

        {/* Status */}
        <td className="px-4 py-4">
          <StatusBadge status={exp.status} />
        </td>

        {/* Key metric (accuracy) */}
        <td className="px-4 py-4">
          {hasMetrics && metrics?.accuracy != null ? (
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-sm font-semibold text-slate-800">
                {fmtPct(metrics.accuracy)}
              </span>
              <span className="text-[10px] text-slate-400">accuracy</span>
            </div>
          ) : exp.status === "COMPLETED" ? (
            <span className="text-xs text-slate-400">No metrics</span>
          ) : (
            <span className="text-slate-300">—</span>
          )}
        </td>

        {/* Created */}
        <td className="px-4 py-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar size={12} className="shrink-0" />
            {fmtDate(exp.createdAt)}
          </div>
        </td>

        {/* Open action */}
        <td
          className="px-4 py-4"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            href={workspaceHref}
            className="flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
          >
            Open
          </Link>
        </td>
      </tr>

      {/* ── Expanded detail row ── */}
      {expanded && (
        <tr className="bg-slate-50">
          <td colSpan={9} className="px-6 pb-5 pt-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Zap size={15} className="text-indigo-500" />
                Experiment Details
              </div>

              <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
                {/* Config */}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Configuration
                  </p>
                  <dl className="space-y-1 text-sm">
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-slate-400">Model</dt>
                      <dd className="font-medium text-slate-800">
                        {modelLabel(exp.model)}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-slate-400">Target</dt>
                      <dd className="font-mono text-slate-800">
                        {exp.configJson?.targetColumn ?? "—"}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-slate-400">Problem</dt>
                      <dd className="text-slate-800">
                        {exp.configJson?.problemType ?? "—"}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-slate-400">Completed</dt>
                      <dd className="text-slate-800">
                        {fmtDate(exp.completedAt ?? undefined)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Metrics */}
                <div className="col-span-2">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Evaluation Metrics
                  </p>
                  {hasMetrics ? (
                    <div className="grid grid-cols-5 gap-3">
                      {(
                        [
                          ["Accuracy", metrics?.accuracy],
                          ["Precision", metrics?.precision],
                          ["Recall", metrics?.recall],
                          ["F1 Score", metrics?.f1],
                          ["ROC AUC", metrics?.roc_auc],
                        ] as [string, number | null | undefined][]
                      ).map(([label, val]) => (
                        <div
                          key={label}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-center"
                        >
                          <p className="text-xs text-slate-400">{label}</p>
                          <p
                            className={`mt-1 text-lg font-bold ${
                              val == null
                                ? "text-slate-300"
                                : val >= 0.8
                                  ? "text-emerald-600"
                                  : val >= 0.6
                                    ? "text-amber-600"
                                    : "text-red-500"
                            }`}
                          >
                            {val != null ? `${(val * 100).toFixed(1)}%` : "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      {exp.status === "PENDING" || exp.status === "RUNNING"
                        ? "Metrics will appear once training completes."
                        : "No metrics available."}
                    </p>
                  )}
                </div>

                {/* Result */}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Training Result
                  </p>
                  <dl className="space-y-1 text-sm">
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-slate-400">Test Samples</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {exp.resultJson?.testSamples != null
                          ? exp.resultJson.testSamples.toLocaleString()
                          : "—"}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-28 shrink-0 text-slate-400">Status</dt>
                      <dd>
                        <StatusBadge status={exp.status} />
                      </dd>
                    </div>
                  </dl>
                  {hasMetrics && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      <MetricPill label="Acc" value={metrics?.accuracy} />
                      <MetricPill label="F1" value={metrics?.f1} />
                      <MetricPill label="AUC" value={metrics?.roc_auc} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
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
  const [modelFilter, setModelFilter] = useState<string | "all">("all");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");

  // ── Fetch ──────────────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      // 1. All projects
      const projectsRes = await api.get<Project[]>("/projects");
      const projects = projectsRes.data;
      if (projects.length === 0) {
        setExperiments([]);
        return;
      }

      // 2. All datasets per project (parallel)
      const datasetResults = await Promise.allSettled(
        projects.map((project) =>
          api
            .get<Dataset[]>(`/projects/${project.id}/datasets`)
            .then((res) => ({ project, datasets: res.data }))
        )
      );

      // 3. All experiments per dataset (parallel)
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
              .catch(() => [] as EnrichedExperiment[]) // graceful per-dataset failure
          );
        });
      });

      const experimentGroups = await Promise.all(experimentFetches);
      const merged = experimentGroups.flat();

      // Sort: newest first
      merged.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });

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

  // Reset dataset filter when project filter changes
  useEffect(() => {
    setDatasetFilter("all");
  }, [projectFilter]);

  // ── Derived data ───────────────────────────────────────────────

  const projects = useMemo(() => {
    const seen = new Map<number, Project>();
    experiments.forEach((e) => {
      if (!seen.has(e.project.id)) seen.set(e.project.id, e.project);
    });
    return Array.from(seen.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [experiments]);

  const datasetsForProject = useMemo(() => {
    const seen = new Map<number, Dataset>();
    experiments
      .filter(
        (e) =>
          projectFilter === "all" || e.project.id === projectFilter
      )
      .forEach((e) => {
        if (!seen.has(e.dataset.id)) seen.set(e.dataset.id, e.dataset);
      });
    return Array.from(seen.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [experiments, projectFilter]);

  const models = useMemo(() => {
    const seen = new Set<string>();
    experiments.forEach((e) => seen.add(e.model));
    return Array.from(seen).sort();
  }, [experiments]);

  const filtered = useMemo(() => {
    return experiments.filter((e) => {
      if (projectFilter !== "all" && e.project.id !== projectFilter)
        return false;
      if (datasetFilter !== "all" && e.dataset.id !== datasetFilter)
        return false;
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
  }, [experiments, projectFilter, datasetFilter, modelFilter, statusFilter, search]);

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

  // ── Status summary chips ───────────────────────────────────────

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      PENDING: 0,
      RUNNING: 0,
      COMPLETED: 0,
      FAILED: 0,
    };
    experiments.forEach((e) => {
      if (e.status in counts) counts[e.status]++;
    });
    return counts;
  }, [experiments]);

  // ── Render ─────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />

      <div className="min-h-screen pl-64">
        <Topbar pageTitle="Experiments" breadcrumb="Workspace / Experiments" />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">

          {/* ── Page header ── */}
          <section className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-sm font-medium text-indigo-600">
                EXPERIMENT TRACKER
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                All Experiments
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Training runs and evaluation results across all projects.
              </p>
            </div>

            <button
              onClick={fetchAll}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </section>

          {/* ── Error ── */}
          {error && (
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span className="flex items-center gap-2">
                <AlertCircle size={15} />
                {error}
              </span>
              <button
                onClick={fetchAll}
                aria-label="Retry"
                className="ml-4 rounded p-1 hover:bg-red-100"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          )}

          {/* ── Status summary (only when loaded + has data) ── */}
          {!loading && !error && experiments.length > 0 && (
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {ALL_STATUSES.map((s) => {
                const count = statusCounts[s] ?? 0;
                const cfg = {
                  PENDING: {
                    bg: "bg-slate-50",
                    border: "border-slate-200",
                    text: "text-slate-600",
                    icon: <Clock size={16} className="text-slate-400" />,
                  },
                  RUNNING: {
                    bg: "bg-blue-50",
                    border: "border-blue-200",
                    text: "text-blue-700",
                    icon: (
                      <Loader2 size={16} className="animate-spin text-blue-500" />
                    ),
                  },
                  COMPLETED: {
                    bg: "bg-emerald-50",
                    border: "border-emerald-200",
                    text: "text-emerald-700",
                    icon: <CheckCircle2 size={16} className="text-emerald-500" />,
                  },
                  FAILED: {
                    bg: "bg-red-50",
                    border: "border-red-200",
                    text: "text-red-700",
                    icon: <XCircle size={16} className="text-red-500" />,
                  },
                }[s];

                return (
                  <button
                    key={s}
                    onClick={() =>
                      setStatusFilter((prev) => (prev === s ? "all" : s))
                    }
                    className={`flex items-center justify-between rounded-xl border p-4 text-left transition hover:shadow-sm ${cfg.bg} ${cfg.border} ${
                      statusFilter === s ? "ring-2 ring-indigo-400" : ""
                    }`}
                  >
                    <div>
                      <p className={`text-2xl font-bold ${cfg.text}`}>
                        {count}
                      </p>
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

          {/* ── Filters ── */}
          {!loading && !error && (
            <section className="flex flex-wrap items-center gap-3">
              {/* Search */}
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
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="shrink-0 text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Project filter */}
              <select
                value={projectFilter === "all" ? "all" : String(projectFilter)}
                onChange={(e) => {
                  setProjectFilter(
                    e.target.value === "all" ? "all" : Number(e.target.value)
                  );
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              {/* Dataset filter */}
              <select
                value={datasetFilter === "all" ? "all" : String(datasetFilter)}
                onChange={(e) =>
                  setDatasetFilter(
                    e.target.value === "all" ? "all" : Number(e.target.value)
                  )
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All datasets</option>
                {datasetsForProject.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              {/* Model filter */}
              <select
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All models</option>
                {models.map((m) => (
                  <option key={m} value={m}>
                    {modelLabel(m)}
                  </option>
                ))}
              </select>

              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as Status | "all")
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All statuses</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0) + s.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>

              {/* Clear */}
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-50"
                >
                  <X size={14} />
                  Clear
                </button>
              )}
            </section>
          )}

          {/* ── Content ── */}
          {loading ? (
            <LoadingState />
          ) : experiments.length === 0 ? (
            <EmptyState />
          ) : filtered.length === 0 ? (
            <NoResultsState onClear={clearFilters} />
          ) : (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {filtered.length === experiments.length
                    ? `${experiments.length} experiment${experiments.length !== 1 ? "s" : ""} across all projects`
                    : `${filtered.length} of ${experiments.length} experiments`}
                </p>
                <p className="text-xs text-slate-400">
                  Click a row to expand details
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-left">
                      <th className="w-8 pl-4 pr-2 py-4" />
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Experiment
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Project
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Dataset
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Model
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Status
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Accuracy
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Created
                      </th>
                      <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((exp) => (
                      <ExperimentRow key={exp.id} exp={exp} />
                    ))}
                  </tbody>
                </table>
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
          Upload a dataset, set a target column and run training from a project
          workspace to see experiments here.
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
        <h3 className="font-semibold text-slate-900">
          No experiments match your filters
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Try adjusting your search query or clearing the filters.
        </p>
      </div>
      <button
        onClick={onClear}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
      >
        <X size={14} />
        Clear filters
      </button>
    </div>
  );
}
