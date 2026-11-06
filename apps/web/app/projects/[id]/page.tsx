"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Database,
  FlaskConical,
  FolderKanban,
  Loader2,
  RefreshCw,
  Tag,
} from "lucide-react";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type { Dataset, Project } from "@/types";

type Tab = "overview" | "datasets" | "experiments";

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
      const response = await api.get<Project>(`/projects/${projectId}`);
      setProject(response.data);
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
      const response = await api.get<Dataset[]>(
        `/projects/${projectId}/datasets`
      );
      setDatasets(response.data);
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
  }, [projectId]);

  const isLoading = projectLoading;

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />

      <div className="min-h-screen pl-64">
        <Topbar
          pageTitle={project?.name ?? "Project"}
          breadcrumb={`Workspace / Projects / ${project?.name ?? "..."}`}
        />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">
          {/* Back link */}
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
          >
            <ArrowLeft size={15} />
            Back to Projects
          </Link>

          {/* Project loading state */}
          {isLoading ? (
            <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white">
              <Loader2 size={24} className="animate-spin text-indigo-500" />
              <span className="ml-3 text-sm text-slate-500">
                Loading project...
              </span>
            </div>
          ) : projectError ? (
            /* Project error state */
            <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
              <FolderKanban
                size={32}
                className="mx-auto mb-4 text-red-400"
              />
              <h2 className="text-lg font-semibold text-red-700">
                Project not found
              </h2>
              <p className="mt-2 text-sm text-red-500">{projectError}</p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  onClick={fetchProject}
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <RefreshCw size={14} />
                  Retry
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
                              {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              }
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

                {/* Stat chips */}
                <div className="mt-6 flex flex-wrap gap-4 border-t border-slate-100 pt-5">
                  <StatChip
                    icon={<Database size={15} />}
                    label="Datasets"
                    value={
                      datasetsLoading ? "…" : datasets.length.toString()
                    }
                  />
                  <StatChip
                    icon={<FlaskConical size={15} />}
                    label="Experiments"
                    value="—"
                  />
                </div>
              </section>

              {/* Tab navigation */}
              <div className="flex gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm w-fit">
                {(
                  [
                    { key: "overview", label: "Overview", icon: <FolderKanban size={15} /> },
                    { key: "datasets", label: "Datasets", icon: <Database size={15} /> },
                    { key: "experiments", label: "Experiments", icon: <FlaskConical size={15} /> },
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
                <OverviewTab project={project} datasets={datasets} datasetsLoading={datasetsLoading} />
              )}

              {activeTab === "datasets" && (
                <DatasetsTab
                  projectId={projectId}
                  datasets={datasets}
                  loading={datasetsLoading}
                  error={datasetsError}
                  onRetry={fetchDatasets}
                />
              )}

              {activeTab === "experiments" && (
                <ExperimentsTab />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

/* ─── Sub-components ──────────────────────────────────────────── */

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

function OverviewTab({
  project,
  datasets,
  datasetsLoading,
}: {
  project: Project;
  datasets: Dataset[];
  datasetsLoading: boolean;
}) {
  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Project info card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          Project Details
        </h3>
        <dl className="space-y-3">
          <div className="flex items-center justify-between">
            <dt className="text-xs text-slate-500">Name</dt>
            <dd className="text-sm font-medium text-slate-900">{project.name}</dd>
          </div>
          <div className="flex items-center justify-between border-t border-slate-50 pt-3">
            <dt className="text-xs text-slate-500">Project ID</dt>
            <dd className="font-mono text-xs text-slate-600">#{project.id}</dd>
          </div>
          <div className="flex items-center justify-between border-t border-slate-50 pt-3">
            <dt className="text-xs text-slate-500">Created</dt>
            <dd className="text-xs text-slate-600">
              {project.createdAt
                ? new Date(project.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "—"}
            </dd>
          </div>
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

      {/* Quick stats card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          Workspace Stats
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <Database size={16} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Datasets</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {datasetsLoading ? "…" : datasets.length}
                </p>
              </div>
            </div>
            <span className="text-xs text-slate-400">uploaded CSVs</span>
          </div>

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

function DatasetsTab({
  projectId,
  datasets,
  loading,
  error,
  onRetry,
}: {
  projectId: number;
  datasets: Dataset[];
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white">
        <Loader2 size={24} className="animate-spin text-indigo-500" />
        <span className="ml-3 text-sm text-slate-500">Loading datasets...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
        <button onClick={onRetry} aria-label="Retry">
          <RefreshCw size={16} />
        </button>
      </div>
    );
  }

  if (datasets.length === 0) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Database size={25} />
        </div>
        <h3 className="mt-5 font-semibold text-slate-900">No datasets yet</h3>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Upload a CSV file to this project to start configuring and training
          machine learning models.
        </p>
      </div>
    );
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">
          {datasets.length} dataset{datasets.length !== 1 ? "s" : ""}
        </h3>
        <button
          onClick={onRetry}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={12} />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-left">
              <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Name
              </th>
              <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Rows
              </th>
              <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Columns
              </th>
              <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Target
              </th>
              <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Problem Type
              </th>
              <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Added
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {datasets.map((dataset) => (
              <tr key={dataset.id} className="transition hover:bg-slate-50">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Database size={14} />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">
                        {dataset.name}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400">
                        #{dataset.id}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-4 text-xs text-slate-600">
                  {dataset.rows != null ? dataset.rows.toLocaleString() : "—"}
                </td>

                <td className="px-6 py-4 text-xs text-slate-600">
                  {dataset.columns != null ? dataset.columns : "—"}
                </td>

                <td className="px-6 py-4">
                  {dataset.targetColumn ? (
                    <span className="rounded-md bg-indigo-50 px-2 py-1 font-mono text-xs text-indigo-700">
                      {dataset.targetColumn}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Not set</span>
                  )}
                </td>

                <td className="px-6 py-4">
                  {dataset.problemType ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold capitalize tracking-wide text-emerald-700">
                      {dataset.problemType}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>

                <td className="px-6 py-4">
                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <Calendar size={11} />
                    {dataset.createdAt
                      ? new Date(dataset.createdAt).toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric", year: "numeric" }
                        )
                      : "—"}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ExperimentsTab() {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <FlaskConical size={25} />
      </div>
      <h3 className="mt-5 font-semibold text-slate-900">
        No experiments yet
      </h3>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        Upload a dataset, set a target column, then trigger a training run to
        see experiments here.
      </p>
    </div>
  );
}
