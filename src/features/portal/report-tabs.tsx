"use client";
import type { LucideIcon } from "lucide-react";
import "./report-tabs.css";
export function ReportTabs<K extends string>({
  id,
  label,
  tabs,
  value,
  onChange,
}: {
  id: string;
  label: string;
  tabs: readonly { key: K; label: string; icon: LucideIcon }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <div
      className="teacher-class-tabs portal-report-tabs"
      role="tablist"
      aria-label={label}
      onKeyDown={(e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        const index = tabs.findIndex((t) => t.key === value);
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? tabs.length - 1
              : (index + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) %
                tabs.length;
        e.preventDefault();
        onChange(tabs[next].key);
        e.currentTarget
          .querySelectorAll<HTMLButtonElement>('[role="tab"]')
          [next]?.focus();
      }}
    >
      {tabs.map(({ key, label, icon: Icon }) => (
        <button
          id={`${id}-${key}`}
          aria-controls={`${id}-panel`}
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          tabIndex={value === key ? 0 : -1}
          onClick={() => onChange(key)}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  );
}
