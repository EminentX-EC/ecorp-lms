"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, ClipboardList, Clock3, Headphones, Link2, ListChecks, MessageCircle, Pause, Play, RotateCcw, Save, Send, ShieldCheck, Sparkles, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { courseLessons, LessonNavigation, type LessonTab } from "./course-pages";
import { CompactBanner } from "./compact-banner";
import { lessonTwoViews } from "./lesson-two-exercises";
import { ExerciseTypesDemo } from "./exercise-types-demo";
import "./lesson-player.css";
import "./lesson-reading-layout.css";

export function LessonPlayer({lesson=1,initialTab="content",onBack,onOpenLesson}:{lesson?:1|2;initialTab?:LessonTab;onBack:()=>void;onOpenLesson:(tab:LessonTab, lesson?:1|2)=>void}) {
  const [tab, setTab] = useState<"content" | "practice">(initialTab);
  const [completedContent, setCompletedContent] = useState(false);
  return <div className="lesson-player">
    <CompactBanner />
    <div className="lp-container">
      <div className="lp-lesson-overview lp-lesson-controls">
      <nav className="lp-breadcrumb lp-compact-breadcrumb" aria-label="Đường dẫn bài học">
        <button onClick={onBack}>IELTS Foundation</button>
        <ChevronRight size={13} aria-hidden="true" />
        <span>Class IELTS F24.11</span>
        <ChevronRight size={13} aria-hidden="true" />
        <h1 aria-current="page">Lesson {String(lesson).padStart(2,"0")}: {lesson === 1 ? "Who are you" : courseLessons[1]}</h1>
      </nav>
        <div className="lp-tabs" role="tablist" aria-label="Nội dung Lesson"><button role="tab" aria-selected={tab === "content"} aria-controls="lp-panel" onClick={() => { setTab("content"); }} className={tab === "content" ? "active" : ""}><BookOpen size={18} />Nội dung bài học{completedContent && <CheckCircle2 size={15} />}</button><button role="tab" aria-selected={tab === "practice"} aria-controls="lp-panel" onClick={() => setTab("practice")} className={tab === "practice" ? "active" : ""}><ClipboardList size={18} />Exercises<span className="lp-tab-count">{lessonTwoViews.length}</span></button><span className="lp-tab-note"><ShieldCheck size={14} />Nội dung chuẩn ECORP</span></div>
        <LessonNavigation lesson={lesson} onOpenLesson={onOpenLesson} />
      </div><div id="lp-panel" role="tabpanel">
      {tab === "content" && lesson === 2 ? <article className="lp-content-card"><h2>Reading, Listening &amp; Writing</h2><p>Practise reading comprehension, complete two listening tasks and describe a graph.</p><Button onClick={() => setTab("practice")}>Start exercises <ArrowRight size={16}/></Button></article> : tab === "content" ? <div className="lp-content-layout"><article className="lp-content-card"><span className="lp-tag"><Sparkles size={14} />YOUR FIRST CONVERSATION</span><h2>Every conversation starts<br />with a little “hello”.</h2><p>Hôm nay, chúng ta bắt đầu từ chính bạn. Học cách chào hỏi, giới thiệu tên, nơi đến và làm quen với một người bạn mới bằng tiếng Anh.</p><div className="lp-goals"><h3>Sau bài học, bạn có thể</h3>{["Chào hỏi và bắt đầu một cuộc hội thoại ngắn.","Giới thiệu tên, quê quán và nghề nghiệp.","Hỏi thông tin cơ bản và làm quen với bạn mới."].map(t => <p key={t}><CheckCircle2 size={17} />{t}</p>)}</div><div className="lp-phrases"><h3>A few words to get you started</h3><div><p><b>“Hi, I’m Anna. Nice to meet you!”</b><span>Chào, mình là Anna. Rất vui được gặp bạn!</span></p><p><b>“Where are you from?”</b><span>Bạn đến từ đâu?</span></p></div></div><Button onClick={() => { setCompletedContent(true); setTab("practice"); }}><Check size={16} />Đã đọc · Bắt đầu luyện tập<ArrowRight size={16} /></Button></article><aside className="lp-course-card"><div className="lp-course-art"><span>01</span><MessageCircle size={42} /><b>A little hello.<br />A new beginning.</b></div><div><span className="lp-eyebrow">IELTS FOUNDATION</span><h3>Foundation</h3><p>Khởi đầu hành trình tự tin giao tiếp.</p><hr /><h4>Trong bài học này</h4><p><BookOpen size={16} />Nội dung bài học <span>Đọc ngắn</span></p><p><ListChecks size={16} />3 Part <span>31 Questions</span></p><p><Headphones size={16} />Listening <span>Có audio</span></p></div></aside></div> : <ExerciseTypesDemo lesson={lesson} lessonTitle={courseLessons[lesson - 1]} />}
      </div>
      <div className="lp-demo-note">{tab === "practice" ? "UI demo · Draft saved in this browser · No real grades recorded" : "Bản trải nghiệm giao diện · Bài làm lưu nháp trên trình duyệt · Chưa kết nối điểm thật"}</div>
    </div>

  </div>;
}
