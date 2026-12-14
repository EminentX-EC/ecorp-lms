"use client";
import { PortalLink } from "@/features/portal/portal-link";

import {useStudentClass} from "./student-class";
import { useState } from "react";
import {
  BookOpen,
  Search,
  Layers,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { CourseThumbnail } from "@/features/demo/course-thumbnail";
import type { DashboardData } from "./student-dashboard";
import { learningPathColor } from "./presentation";
export function CourseCatalog({
  courses,
  completed,
}: Pick<DashboardData, "courses" | "completed">) {
  const {id}=useStudentClass();
  const [filter, setFilter] = useState<"current" | "past">("current");
  const [query, setQuery] = useState("");
  const matches = (text: string) =>
    text
      .toLocaleLowerCase("vi-VN")
      .includes(query.trim().toLocaleLowerCase("vi-VN"));
  return (
    <div className="course-page">
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <BookOpen />
        </span>
        <div>

          <h1>Khóa học của tôi</h1>
          <p>Từng bài học nhỏ, từng bước tiến xa hơn.</p>
        </div>
      </div>
      <div className="student-toolbar course-list-toolbar">
        <div className="student-filter-group" aria-label="Lọc khóa học">
          <button
            onClick={() => setFilter("current")}
            aria-pressed={filter === "current"}
          >
            Đang học <span>{courses.length}</span>
          </button>
          <button
            onClick={() => setFilter("past")}
            aria-pressed={filter === "past"}
          >
            Đã kết thúc <span>{completed.length}</span>
          </button>
        </div>
        <label className="student-search">
          <Search size={18} />
          <span className="sr-only">Tìm khóa học</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm khóa học"
            type="search"
          />
        </label>
      </div>
      <div className="course-catalog">
        {filter === "current"
          ? courses
              .filter((c) => matches(c.title + " " + c.name))
              .sort((a,b)=>Number(b.id===id)-Number(a.id===id))
              .map((c) => (
                <article
                  className="student-card course-catalog-card"
                  key={c.id}
                  data-track={learningPathColor(c.path)}
                >
                  <PortalLink
                    className="course-cover-button"
                    href={`/courses/${c.id}`}
                  >
                    <CourseThumbnail title={c.title} />
                  </PortalLink>
                  <div className="course-catalog-body">
                    <div className="course-card-labels">
                      <span className="student-chip">
                        {c.path ?? "Khóa học"}
                      </span>
                      <span className="course-status">
                        <span />
                        Đang học
                      </span>
                    </div>
                    <h2>
                      <PortalLink href={`/courses/${c.id}`}>{c.title}</PortalLink>
                    </h2>
                    <p>Xây nền tảng vững vàng, tự tin chinh phục tiếng Anh.</p>
                    <div className="course-card-meta">
                      <span>
                        <Layers size={15} />
                        {c.sessions.length} Lesson
                      </span>
                    </div>
                    <div className="course-card-bottom">
                      <span>Lớp {c.name}</span>
                      <PortalLink className="course-link" href={`/courses/${c.id}`}>
                        Vào khóa học
                        <ArrowRight size={17} />
                      </PortalLink>
                    </div>
                  </div>
                </article>
              ))
          : completed
              .filter((c) => matches(c.title))
              .map((c) => (
                <article
                  className="student-card course-catalog-card"
                  data-track={learningPathColor(c.path)}
                  key={c.title}
                >
                  <div className="course-cover-button">
                    <CourseThumbnail title={c.title} />
                  </div>
                  <div className="course-catalog-body">
                    <div className="course-card-labels">
                      <span className="student-chip">
                        {c.path ?? "Khóa học"}
                      </span>
                      <span className="course-status complete">
                        <CheckCircle2 size={13} />
                        Đã kết thúc
                      </span>
                    </div>
                    <h2>{c.title}</h2>
                    <div className="course-card-bottom">
                      <span>Lớp {c.className}</span>
                      <b>100%</b>
                    </div>
                    <div className="history-completion-track" role="progressbar" aria-label={`Hoàn thành ${c.title}`} aria-valuenow={100}>
                      <span />
                    </div>
                  </div>
                </article>
              ))}
      </div>
      {!(filter === "current"
        ? courses.some((c) => matches(c.title + " " + c.name))
        : completed.some((c) => matches(c.title))) && (
        <div className="student-empty">Không có khóa học phù hợp.</div>
      )}
    </div>
  );
}
