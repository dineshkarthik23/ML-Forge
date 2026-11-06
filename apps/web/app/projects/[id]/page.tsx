"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  FlaskConical,
  FolderKanban,
  Loader2,
  RefreshCw,
  Tag,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type {
  Dataset,
  PreprocessResult,
  Project,
} from "@/types";

type Tab = "overview" | "datasets" | "experiments";

// ─────────────────────────────────────────────────────────────────
// Root page
// ─────────────────────────────────────────────────────────────────

export default function ProjectWorkspacePage() {
  const params = useParams();
  const projectId = Number(params.id);

  const [project, setProject] = useState<Project | null>(null);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [projectLoading, setProjectLoading] = useState(true);
  const [datasetsLoading, setDatasetsLoading] = useState(true);
  const [projectError, setProjectError] = useState("");
  const [datasetsError, setDatasetsError] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  async function fetchProject() {
    try {
      setProjectLoading(true);
      setProjectError("");
      const res = await api.get<Project>(`/projects/${projectId}`);
      setProject(res.data);
    } catch {
      setProjectError(
        "Could not load project. It may not exist or the API is unavailable."
      );
    } finally {
      setProjectLoading(false);
    }
  }

  async function fetchDatasets() {
    try {
      setDatasetsLoading(true);
      setDatasetsError("");
      const res = await api.get<Dataset[]>(`/projects/${projectId}/datasets`);
      setDatasets(res.data);
    } catch {
      setDatasetsError("Could not load datasets.");
    } finally {
      setDatasetsLoading(false);
    }
  }

  useEffect(() => {
    if (!Number.isFinite(projectId)) return;
    fetchProject();
    fetchDatasets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />
      <div className="min-h-screen pl-64">
        <Topbar
          pageTitle={project?.name ?? "Project"}
          breadcrumb={`Workspace / Projects / ${project?.name ?? "..."}`}
        />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
          >
            <ArrowLeft size={15} />
            Back to Projects
          </Link>

          {/* Project loading */}
          {projectLoading ? (
            <LoadingBox text="Loading project…" />
          ) : projectError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
              <FolderKanban size={32} className="mx-auto mb-4 text-red-400" />
              <h2 className="text-lg font-semibold text-red-700">
                Project not found
              </h2>
              <p className="mt-2 text-sm text-red-500">{projectError}</p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  onClick={fetchProject}
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <RefreshCw size={14} /> Retry
                </button>
                <Link
                  href="/projects"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Back to Projects
                </Link>
              </div>
            </div>
          ) : project ? (
            <>
              {/* Project header */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                      <FolderKanban size={26} />
                    </div>
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {project.name}
                      </h1>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3">
                        <span className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-500">
                          <Tag size={10} />#{project.id}
                        </span>
                        {project.createdAt && (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <Calendar size={12} />
                            Created{" "}
                            {new Date(project.createdAt).toLocaleDateString(
                              "en-US",
                              { year: "numeric", month: "long", day: "numeric" }
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Active
                  </span>
                </div>

                <div className="mt-6 flex flex-wrap gap-4 border-t border-slate-100 pt-5">
                  <StatChip
                    icon={<Database size={15} />}
                    label="Datasets"
                    value={datasetsLoading ? "…" : datasets.length.toString()}
                  />
                  <StatChip
                    icon={<FlaskConical size={15} />}
                    label="Experiments"
                    value="—"
                  />
                </div>
              </section>

              {/* Tab navigation */}
              <div className="flex w-fit gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
                {(
                  [
                    {
                      key: "overview",
                      label: "Overview",
                      icon: <FolderKanban size={15} />,
                    },
                    {
                      key: "datasets",
                      label: "Datasets",
                      icon: <Database size={15} />,
                    },
                    {
                      key: "experiments",
                      label: "Experiments",
                      icon: <FlaskConical size={15} />,
                    },
                  ] as { key: Tab; label: string; icon: React.ReactNode }[]
                ).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
                      activeTab === tab.key
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              {activeTab === "overview" && (
                <OverviewTab
                  project={project}
                  datasets={datasets}
                  datasetsLoading={datasetsLoading}
                  onGoToDatasets={() => setActiveTab("datasets")}
                />
              )}
              {activeTab === "datasets" && (
                <DatasetsTab
                  projectId={projectId}
                  datasets={datasets}
                  loading={datasetsLoading}
                  error={datasetsError}
                  onRefresh={fetchDatasets}
                  onDatasetsChange={setDatasets}
                />
              )}
              {activeTab === "experiments" && <ExperimentsTab />}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Overview tab
// ─────────────────────────────────────────────────────────────────

function OverviewTab({
  project,
  datasets,
  datasetsLoading,
  onGoToDatasets,
}: {
  project: Project;
  datasets: Dataset[];
  datasetsLoading: boolean;
  onGoToDatasets: () => void;
}) {
  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          Project Details
        </h3>
        <dl className="space-y-3">
          <Row label="Name" value={project.name} />
          <Row label="Project ID" value={`#${project.id}`} mono />
          <Row
            label="Created"
            value={
              project.createdAt
                ? new Date(project.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "—"
            }
          />
          <div className="flex items-center justify-between border-t border-slate-50 pt-3">
            <dt className="text-xs text-slate-500">Status</dt>
            <dd>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                Active
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          Workspace Stats
        </h3>
        <div className="space-y-4">
          <button
            onClick={onGoToDatasets}
            className="flex w-full items-center justify-between rounded-lg bg-slate-50 p-4 transition hover:bg-indigo-50"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <Database size={16} />
              </div>
              <div className="text-left">
                <p className="text-xs text-slate-500">Datasets</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {datasetsLoading ? "…" : datasets.length}
                </p>
              </div>
            </div>
            <span className="text-xs text-slate-400">uploaded CSVs</span>
          </button>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <FlaskConical size={16} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Experiments</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">—</p>
              </div>
            </div>
            <span className="text-xs text-slate-400">training runs</span>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────
// Datasets tab
// ─────────────────────────────────────────────────────────────────

function DatasetsTab({
  projectId,
  datasets,
  loading,
  error,
  onRefresh,
  onDatasetsChange,
}: {
  projectId: number;
  datasets: Dataset[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onDatasetsChange: React.Dispatch<React.SetStateAction<Dataset[]>>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Which dataset row is expanded
  const [expandedId, setExpandedId] = useState<number | null>(null);
  // Confirm-delete per dataset id
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setUploadError("Only CSV files are accepted.");
      e.target.value = "";
      return;
    }

    const form = new FormData();
    form.append("file", file);

    try {
      setUploading(true);
      setUploadError("");
      const res = await api.post<Dataset>(
        `/projects/${projectId}/datasets/upload`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      onDatasetsChange((prev) => [res.data, ...prev]);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Upload failed. Please try again.";
      setUploadError(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function deleteDataset(id: number) {
    try {
      setDeletingId(id);
      await api.delete(`/projects/${projectId}/datasets/${id}`);
      onDatasetsChange((prev) => prev.filter((d) => d.id !== id));
      if (expandedId === id) setExpandedId(null);
    } catch {
      // surface error inside the row via a banner
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  function updateDatasetInList(updated: Dataset) {
    onDatasetsChange((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    );
  }

  if (loading) return <LoadingBox text="Loading datasets…" />;

  if (error) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
        <button onClick={onRefresh} aria-label="Retry">
          <RefreshCw size={16} />
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {/* Upload area */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Upload Dataset
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              CSV files only. The file will be profiled automatically.
            </p>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Upload size={16} />
            )}
            {uploading ? "Uploading…" : "Choose CSV"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {uploadError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            <AlertTriangle size={14} className="shrink-0" />
            {uploadError}
            <button
              onClick={() => setUploadError("")}
              className="ml-auto text-red-400 hover:text-red-600"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Dataset list */}
      {datasets.length === 0 ? (
        <EmptyState
          icon={<Database size={25} />}
          title="No datasets yet"
          description="Upload a CSV file above to start configuring and training machine learning models."
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">
              {datasets.length} dataset{datasets.length !== 1 ? "s" : ""}
            </h3>
            <button
              onClick={onRefresh}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>

          {datasets.map((dataset) => (
            <DatasetRow
              key={dataset.id}
              dataset={dataset}
              projectId={projectId}
              isExpanded={expandedId === dataset.id}
              onToggle={() =>
                setExpandedId((prev) =>
                  prev === dataset.id ? null : dataset.id
                )
              }
              confirmDelete={confirmDeleteId === dataset.id}
              onConfirmDelete={() => setConfirmDeleteId(dataset.id)}
              onCancelDelete={() => setConfirmDeleteId(null)}
              deleting={deletingId === dataset.id}
              onDelete={() => deleteDataset(dataset.id)}
              onDatasetUpdated={updateDatasetInList}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────
// Dataset row (collapsed + expanded detail panel)
// ─────────────────────────────────────────────────────────────────

function DatasetRow({
  dataset,
  projectId,
  isExpanded,
  onToggle,
  confirmDelete,
  onConfirmDelete,
  onCancelDelete,
  deleting,
  onDelete,
  onDatasetUpdated,
}: {
  dataset: Dataset;
  projectId: number;
  isExpanded: boolean;
  onToggle: () => void;
  confirmDelete: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  deleting: boolean;
  onDelete: () => void;
  onDatasetUpdated: (d: Dataset) => void;
}) {
  const profile = dataset.profileJson ?? null;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* ── collapsed header row ── */}
      <div
        className="flex cursor-pointer items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
        onClick={onToggle}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Database size={16} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-slate-900">{dataset.name}</p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-400">
            #{dataset.id}
          </p>
        </div>

        {/* Summary chips */}
        <div className="hidden shrink-0 items-center gap-3 sm:flex">
          {dataset.rows != null && (
            <Chip>{dataset.rows.toLocaleString()} rows</Chip>
          )}
          {dataset.columns != null && (
            <Chip>{dataset.columns} cols</Chip>
          )}
          {dataset.targetColumn ? (
            <Chip accent>target: {dataset.targetColumn}</Chip>
          ) : (
            <span className="text-xs text-amber-600">No target set</span>
          )}
          {dataset.createdAt && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Calendar size={11} />
              {new Date(dataset.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          )}
        </div>

        {/* Actions */}
        <div
          className="flex shrink-0 items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Delete?</span>
              <button
                onClick={onDelete}
                disabled={deleting}
                className="flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : null}
                Confirm
              </button>
              <button
                onClick={onCancelDelete}
                className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={onConfirmDelete}
              aria-label="Delete dataset"
              className="rounded-md border border-slate-200 p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <span className="text-slate-400">
          {isExpanded ? (
            <ChevronDown size={16} />
          ) : (
            <ChevronRight size={16} />
          )}
        </span>
      </div>

      {/* ── expanded detail panel ── */}
      {isExpanded && (
        <div className="border-t border-slate-100 px-5 py-5">
          {profile ? (
            <DatasetDetail
              dataset={dataset}
              projectId={projectId}
              onDatasetUpdated={onDatasetUpdated}
            />
          ) : (
            <p className="text-sm text-slate-500">
              No profile data available for this dataset.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Dataset detail (profile + target + preprocess)
// ─────────────────────────────────────────────────────────────────

function DatasetDetail({
  dataset,
  projectId,
  onDatasetUpdated,
}: {
  dataset: Dataset;
  projectId: number;
  onDatasetUpdated: (d: Dataset) => void;
}) {
  const profile = dataset.profileJson!;

  // Target column state
  const [targetColumn, setTargetColumn] = useState(dataset.targetColumn ?? "");
  const [problemType, setProblemType] = useState(
    dataset.problemType ?? "classification"
  );
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetError, setTargetError] = useState("");
  const [targetSuccess, setTargetSuccess] = useState(false);

  // Preprocessing state
  const [preprocessing, setPreprocessing] = useState(false);
  const [preprocessResult, setPreprocessResult] =
    useState<PreprocessResult | null>(null);
  const [preprocessError, setPreprocessError] = useState("");

  async function saveTarget(e: React.FormEvent) {
    e.preventDefault();
    if (!targetColumn) return;

    try {
      setSavingTarget(true);
      setTargetError("");
      setTargetSuccess(false);
      const res = await api.patch<Dataset>(
        `/projects/${projectId}/datasets/${dataset.id}/target`,
        { targetColumn, problemType }
      );
      onDatasetUpdated(res.data);
      setTargetSuccess(true);
      setTimeout(() => setTargetSuccess(false), 3000);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to save target. Please try again.";
      setTargetError(msg);
    } finally {
      setSavingTarget(false);
    }
  }

  async function runPreprocess() {
    try {
      setPreprocessing(true);
      setPreprocessError("");
      setPreprocessResult(null);
      const res = await api.post<PreprocessResult>(
        `/projects/${projectId}/datasets/${dataset.id}/preprocess`
      );
      setPreprocessResult(res.data);
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Preprocessing failed.";
      setPreprocessError(detail);
    } finally {
      setPreprocessing(false);
    }
  }

  const dq = profile.dataQuality;
  const hasQualityIssues =
    dq.duplicateRows > 0 ||
    dq.totalMissingValues > 0 ||
    dq.constantColumns.length > 0;

  return (
    <div className="space-y-6">
      {/* ── Data quality banner ── */}
      {hasQualityIssues && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
            <AlertTriangle size={15} />
            Data Quality Issues Detected
          </div>
          <ul className="mt-2 space-y-1 text-xs text-amber-700">
            {dq.duplicateRows > 0 && (
              <li>• {dq.duplicateRows.toLocaleString()} duplicate rows</li>
            )}
            {dq.totalMissingValues > 0 && (
              <li>• {dq.totalMissingValues.toLocaleString()} missing values across all columns</li>
            )}
            {dq.constantColumns.length > 0 && (
              <li>
                • Constant columns (no variation):{" "}
                <code className="font-mono">
                  {dq.constantColumns.join(", ")}
                </code>
              </li>
            )}
          </ul>
        </div>
      )}

      {/* ── Overview stats ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Rows", value: profile.rows.toLocaleString() },
          { label: "Columns", value: profile.columns },
          { label: "Missing Values", value: dq.totalMissingValues.toLocaleString() },
          { label: "Duplicate Rows", value: dq.duplicateRows.toLocaleString() },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3"
          >
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* ── Column profile table ── */}
      <div>
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Column Profile
        </h4>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left">
                {["Column", "Type", "Missing", "Unique", "Statistics / Top Values"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profile.columnsInfo.map((col) => (
                <tr
                  key={col.name}
                  className={`transition hover:bg-slate-50 ${
                    col.name === dataset.targetColumn
                      ? "bg-indigo-50/40"
                      : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900">
                        {col.name}
                      </span>
                      {col.name === dataset.targetColumn && (
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          target
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                      {col.dtype}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {col.missing > 0 ? (
                      <span className="text-amber-600">
                        {col.missing} ({col.missingPercentage}%)
                      </span>
                    ) : (
                      <span className="text-emerald-600">None</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {col.unique.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {col.statistics ? (
                      <span>
                        mean={col.statistics.mean.toFixed(2)}, std=
                        {col.statistics.std.toFixed(2)}, min=
                        {col.statistics.min.toFixed(2)}, max=
                        {col.statistics.max.toFixed(2)}
                      </span>
                    ) : col.topValues ? (
                      col.topValues
                        .slice(0, 4)
                        .map((tv) => `${tv.value} (${tv.count})`)
                        .join(", ")
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Target column selector ── */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <h4 className="mb-1 text-sm font-semibold text-slate-800">
          Target Column
        </h4>
        <p className="mb-4 text-xs text-slate-500">
          Select the column you want to predict and the problem type.
        </p>

        {/* AI suggestions */}
        {profile.targetCandidates.length > 0 && (
          <div className="mb-4 space-y-1.5">
            <p className="text-xs font-medium text-slate-500">
              Suggested targets:
            </p>
            {profile.targetCandidates.map((tc) => (
              <button
                key={tc.column}
                type="button"
                onClick={() => {
                  setTargetColumn(tc.column);
                  setProblemType(tc.problemType);
                }}
                className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                  targetColumn === tc.column
                    ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50"
                }`}
              >
                <Zap size={12} className="mt-0.5 shrink-0 text-indigo-500" />
                <span>
                  <strong>{tc.column}</strong> —{" "}
                  <span className="capitalize">{tc.problemType}</span>
                  <br />
                  <span className="text-slate-400">{tc.reason}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        <form onSubmit={saveTarget} className="space-y-3">
          <div className="flex flex-wrap gap-3">
            {/* Column select */}
            <div className="flex-1">
              <label className="mb-1 block text-xs text-slate-500">
                Target column
              </label>
              <select
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                required
              >
                <option value="">— select a column —</option>
                {profile.columnNames.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>

            {/* Problem type select */}
            <div>
              <label className="mb-1 block text-xs text-slate-500">
                Problem type
              </label>
              <select
                value={problemType}
                onChange={(e) => setProblemType(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="classification">Classification</option>
                <option value="regression">Regression</option>
              </select>
            </div>
          </div>

          {targetError && (
            <p className="text-xs text-red-600">{targetError}</p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingTarget || !targetColumn}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingTarget ? (
                <Loader2 size={14} className="animate-spin" />
              ) : null}
              {savingTarget ? "Saving…" : "Save Target"}
            </button>
            {targetSuccess && (
              <span className="flex items-center gap-1 text-xs text-emerald-600">
                <CheckCircle2 size={13} /> Saved
              </span>
            )}
          </div>
        </form>
      </div>

      {/* ── Preprocessing recommendations ── */}
      {(profile.preprocessingRecommendations ?? []).length > 0 && (
        <div>
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Preprocessing Recommendations
          </h4>
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-left">
                  {["Column", "Action", "Method", "Reason"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(profile.preprocessingRecommendations ?? []).map((rec, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {rec.column}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase ${
                          rec.action === "impute"
                            ? "bg-amber-100 text-amber-700"
                            : rec.action === "encode"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {rec.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                      {rec.method}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {rec.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Run preprocessing ── */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-800">
              Run Preprocessing
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              Applies median imputation + standard scaling (numeric) and
              most-frequent imputation + one-hot encoding (categorical).
              {!dataset.targetColumn && (
                <span className="ml-1 font-medium text-amber-600">
                  Set a target column first.
                </span>
              )}
            </p>
          </div>
          <button
            onClick={runPreprocess}
            disabled={preprocessing || !dataset.targetColumn}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {preprocessing ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Zap size={15} />
            )}
            {preprocessing ? "Processing…" : "Preprocess"}
          </button>
        </div>

        {preprocessError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            <AlertTriangle size={14} className="shrink-0" />
            {preprocessError}
          </div>
        )}

        {preprocessResult && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 size={16} />
              Preprocessing complete
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: "Output Rows",
                  value: preprocessResult.preprocessing.rows.toLocaleString(),
                },
                {
                  label: "Output Features",
                  value: preprocessResult.preprocessing.columns,
                },
                {
                  label: "Numeric Inputs",
                  value: preprocessResult.preprocessing.numericInputColumns.length,
                },
                {
                  label: "Categorical Inputs",
                  value: preprocessResult.preprocessing.categoricalInputColumns.length,
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3"
                >
                  <p className="text-xs text-emerald-600">{s.label}</p>
                  <p className="mt-1 text-xl font-bold text-emerald-900">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-500">
                Output feature names
              </p>
              <div className="flex flex-wrap gap-1.5">
                {preprocessResult.preprocessing.featureNames
                  .slice(0, 20)
                  .map((f) => (
                    <span
                      key={f}
                      className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600"
                    >
                      {f}
                    </span>
                  ))}
                {preprocessResult.preprocessing.featureNames.length > 20 && (
                  <span className="text-xs text-slate-400">
                    +{preprocessResult.preprocessing.featureNames.length - 20}{" "}
                    more
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Experiments tab (placeholder)
// ─────────────────────────────────────────────────────────────────

function ExperimentsTab() {
  return (
    <EmptyState
      icon={<FlaskConical size={25} />}
      title="No experiments yet"
      description="Upload a dataset, set a target column, then trigger a training run to see experiments here."
    />
  );
}

// ─────────────────────────────────────────────────────────────────
// Shared micro-components
// ─────────────────────────────────────────────────────────────────

function StatChip({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2.5">
      <span className="text-indigo-500">{icon}</span>
      <span className="text-xs text-slate-500">{label}:</span>
      <span className="text-sm font-semibold text-slate-900">{value}</span>
    </div>
  );
}

function Chip({
  children,
  accent = false,
}: {
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
        accent
          ? "bg-indigo-50 text-indigo-700"
          : "bg-slate-100 text-slate-600"
      }`}
    >
      {children}
    </span>
  );
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between border-t border-slate-50 pt-3 first:border-0 first:pt-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`text-sm ${mono ? "font-mono" : "font-medium"} text-slate-900`}>
        {value}
      </dd>
    </div>
  );
}

function LoadingBox({ text }: { text: string }) {
  return (
    <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white">
      <Loader2 size={24} className="animate-spin text-indigo-500" />
      <span className="ml-3 text-sm text-slate-500">{text}</span>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        {icon}
      </div>
      <h3 className="mt-5 font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-slate-500">{description}</p>
    </div>
  );
}
