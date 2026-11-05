"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock3,
  Database,
  FolderKanban,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { api } from "@/lib/api";
import type { Project } from "@/types";

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [creating, setCreating] = useState(false);

  const USER_ID = 1;

  async function fetchProjects() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<Project[]>("/projects");
      setProjects(response.data);
    } catch (err) {
      console.error("Failed to fetch projects:", err);
      setError(
        "Unable to load projects. Check whether the backend API is running."
      );
    } finally {
      setLoading(false);
    }
  }

  async function createProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!projectName.trim()) return;

    try {
      setCreating(true);
      setError("");

      const response = await api.post<Project>("/projects", {
        name: projectName.trim(),
        userId: USER_ID,
      });

      setProjects((current) => [response.data, ...current]);
      setProjectName("");
      setShowCreateForm(false);
    } catch (err) {
      console.error("Failed to create project:", err);
      setError("Could not create the project. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  useEffect(() => {
    fetchProjects();
  }, []);

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Sidebar />

      <div className="min-h-screen pl-64">
        <Topbar />

        <main className="mx-auto max-w-7xl space-y-8 px-8 py-9">
          {/* Welcome section */}
          <section className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-sm font-medium text-indigo-600">
                WORKSPACE OVERVIEW
              </p>

              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Welcome to MLForge
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Build, train and compare machine learning experiments.
              </p>
            </div>

            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus size={17} />
              Create Project
            </button>
          </section>

          {/* Error message */}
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
                  onClick={() => setShowCreateForm(false)}
                  aria-label="Close form"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X size={19} />
                </button>
              </div>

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
                  {creating && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {creating ? "Creating..." : "Create"}
                </button>
              </form>
            </section>
          )}

          {/* Statistics */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Total Projects"
              value={loading ? "—" : projects.length.toString()}
              description="Projects in your workspace"
              icon={<FolderKanban size={20} />}
            />

            <StatCard
              title="Datasets"
              value="—"
              description="Dataset management"
              icon={<Database size={20} />}
            />

            <StatCard
              title="Experiments"
              value="—"
              description="Model training runs"
              icon={<FlaskConical size={20} />}
            />
          </section>

          {/* Projects */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Your Projects
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage your machine learning workspaces.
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
                <Loader2
                  size={24}
                  className="animate-spin text-indigo-500"
                />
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
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {projects.map((project) => (
                  <article
                    key={project.id}
                    className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <FolderKanban size={21} />
                      </div>

                      <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                        Active
                      </span>
                    </div>

                    <h3 className="mt-5 truncate text-base font-semibold text-slate-900">
                      {project.name}
                    </h3>

                    <p className="mt-2 text-xs text-slate-400">
                      Project ID: {project.id}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Clock3 size={13} />
                        ML workspace
                      </div>

                      <button
                        onClick={() =>
                          (window.location.href = `/projects/${project.id}`)
                        }
                        className="flex items-center gap-1 text-xs font-semibold text-indigo-600 transition group-hover:gap-2"
                      >
                        Open Project
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Quick actions */}
          <section>
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Quick Actions
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <QuickAction
                icon={<Database size={20} />}
                title="Manage Datasets"
                description="Upload and inspect your CSV datasets."
              />

              <QuickAction
                icon={<FlaskConical size={20} />}
                title="Run Experiments"
                description="Train and compare machine learning models."
              />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function QuickAction({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
        {icon}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}