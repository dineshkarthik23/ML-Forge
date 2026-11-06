"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type { Project } from "@/types";

const USER_ID = 1;

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  // Delete confirmation state
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  async function fetchProjects() {
    try {
      setLoading(true);
      setError("");
      const response = await api.get<Project[]>("/projects");
      setProjects(response.data);
    } catch {
      setError("Unable to load projects. Check whether the backend API is running.");
    } finally {
      setLoading(false);
    }
  }

  async function createProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!projectName.trim()) return;

    try {
      setCreating(true);
      setCreateError("");
      const response = await api.post<Project>("/projects", {
        name: projectName.trim(),
        userId: USER_ID,
      });
      setProjects((prev) => [response.data, ...prev]);
      setProjectName("");
      setShowCreateForm(false);
    } catch {
      setCreateError("Could not create the project. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function deleteProject(id: number) {
    try {
      setDeletingId(id);
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError("Could not delete the project. Please try again.");
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  useEffect(() => {
    fetchProjects();
  }, []);

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />

      <div className="min-h-screen pl-64">
        <Topbar pageTitle="Projects" breadcrumb="Workspace / Projects" />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">
          {/* Header */}
          <section className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-sm font-medium text-indigo-600">
                PROJECT MANAGEMENT
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Your Projects
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Manage machine learning workspaces and their datasets.
              </p>
            </div>

            <button
              onClick={() => {
                setShowCreateForm(true);
                setCreateError("");
              }}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus size={17} />
              New Project
            </button>
          </section>

          {/* Global error */}
          {error && (
            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
              <button onClick={fetchProjects} aria-label="Retry">
                <RefreshCw size={16} />
              </button>
            </div>
          )}

          {/* Create project form */}
          {showCreateForm && (
            <section className="rounded-xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Create a new project
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Give your ML workspace a name.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setCreateError("");
                    setProjectName("");
                  }}
                  aria-label="Close form"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X size={19} />
                </button>
              </div>

              {createError && (
                <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {createError}
                </p>
              )}

              <form onSubmit={createProject} className="flex flex-wrap gap-3">
                <input
                  autoFocus
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Customer Churn Prediction"
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  required
                />

                <button
                  type="submit"
                  disabled={creating || !projectName.trim()}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating && <Loader2 size={16} className="animate-spin" />}
                  {creating ? "Creating..." : "Create"}
                </button>
              </form>
            </section>
          )}

          {/* Project list */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  All Projects
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {loading
                    ? "Loading..."
                    : `${projects.length} project${projects.length !== 1 ? "s" : ""} in your workspace`}
                </p>
              </div>

              <button
                onClick={fetchProjects}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="flex min-h-48 items-center justify-center rounded-xl border border-slate-200 bg-white">
                <Loader2 size={24} className="animate-spin text-indigo-500" />
                <span className="ml-3 text-sm text-slate-500">
                  Loading projects...
                </span>
              </div>
            ) : projects.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <FolderKanban size={25} />
                </div>

                <h3 className="mt-5 font-semibold text-slate-900">
                  No projects yet
                </h3>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Create your first project to start uploading datasets and
                  training machine learning models.
                </p>

                <button
                  onClick={() => setShowCreateForm(true)}
                  className="mt-5 flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus size={16} />
                  Create your first project
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-left">
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Project
                      </th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        ID
                      </th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Created
                      </th>
                      <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {projects.map((project) => (
                      <tr
                        key={project.id}
                        className="group transition hover:bg-slate-50"
                      >
                        {/* Name */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                              <FolderKanban size={17} />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">
                                {project.name}
                              </p>
                              <p className="text-xs text-slate-400">
                                ML workspace
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* ID */}
                        <td className="px-6 py-4">
                          <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">
                            #{project.id}
                          </span>
                        </td>

                        {/* Created */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Calendar size={12} />
                            {project.createdAt
                              ? new Date(project.createdAt).toLocaleDateString(
                                  "en-US",
                                  {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  }
                                )
                              : "—"}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {confirmDeleteId === project.id ? (
                              /* Inline delete confirmation */
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500">
                                  Delete permanently?
                                </span>
                                <button
                                  onClick={() => deleteProject(project.id)}
                                  disabled={deletingId === project.id}
                                  className="flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                                >
                                  {deletingId === project.id ? (
                                    <Loader2
                                      size={12}
                                      className="animate-spin"
                                    />
                                  ) : null}
                                  Confirm
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <Link
                                  href={`/projects/${project.id}`}
                                  className="flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                                >
                                  Open
                                  <ArrowRight size={12} />
                                </Link>

                                <button
                                  onClick={() =>
                                    setConfirmDeleteId(project.id)
                                  }
                                  aria-label={`Delete ${project.name}`}
                                  className="rounded-md border border-slate-200 p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
