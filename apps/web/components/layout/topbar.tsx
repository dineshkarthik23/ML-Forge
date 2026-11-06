"use client";

import { Bell, Search } from "lucide-react";

interface TopbarProps {
  pageTitle?: string;
  breadcrumb?: string;
}

export default function Topbar({
  pageTitle = "Dashboard",
  breadcrumb = "Workspace / Overview",
}: TopbarProps) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <p className="text-xs text-slate-400">{breadcrumb}</p>
        <h2 className="mt-1 text-sm font-semibold text-slate-800">
          {pageTitle}
        </h2>
      </div>

      <div className="flex items-center gap-5">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
          <Search size={15} className="text-slate-400" />
          <span className="text-xs text-slate-400">
            Search workspace
          </span>
          <kbd className="ml-4 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-400">
            Ctrl K
          </kbd>
        </div>

        <button
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <Bell size={19} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-500" />
        </button>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
          U
        </div>
      </div>
    </header>
  );
}