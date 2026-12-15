"use client";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  FileText,
  FolderOpen,
  Headphones,
  HelpCircle,
  MessageCircle,
  Search,
  Send,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NoticeIcon } from "@/features/notices/notice-icon";
import { NoticeSource } from "@/features/portal/notice-source";
import "./student-pages.css";
import {
  supportHistory,
  requestSupport,
  markNoticesRead,
} from "@/features/portal/student-actions";
export type StudentNotice = {
  title: string;
  text: string;
  tag: string;
  time: string;
  source?: "ECORP" | "Academic Dept" | "Teacher";
  id?: string;
};
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();
}
function PageHeading({
  icon: Icon,
  title,
  description,
  audience = "student",
}: {
  icon: typeof Bell;
  title: string;
  description: string;
  audience?: "student" | "teacher";
}) {
  return (
    <div className="student-page-heading">
      <span className="student-page-symbol">
        <Icon aria-hidden="true" />
      </span>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}
function SearchField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="student-search">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
      />
    </label>
  );
}
function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="student-empty" role="status">
      <Search aria-hidden="true" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function NotificationsPage({
  items,
  audience = "student",
  initialSelected = null,
  initialSource = "all",
  noticeKeys,
  initialRead = [],
  sources = ["ECORP", "Academic Dept", "Teacher"],
}: {
  items: StudentNotice[];
  initialRead?: number[];
  noticeKeys?: string[];
  audience?: "student" | "teacher";
  initialSelected?: number | null;
  initialSource?: "all" | "ECORP" | "Academic Dept" | "Teacher";
  sources?: ("ECORP" | "Academic Dept" | "Teacher")[];
}) {
  const [read, setRead] = useState<number[]>(initialRead);
  const readKey = initialRead.join(",");
  useEffect(() => {
    if (readKey)
      setRead((old) =>
        Array.from(new Set([...old, ...readKey.split(",").map(Number)])),
      );
  }, [readKey]);
  const [selected, setSelected] = useState<number | null>(initialSelected);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState(initialSource);
  const visible = items
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item, index }) =>
        (source === "all" || item.source === source) &&
        (filter === "all" ||
          (filter === "read" ? read.includes(index) : !read.includes(index))) &&
        normalize(item.title + " " + item.text).includes(normalize(query)),
    );
  const unread = items.length - read.length;
  const current = selected === null ? null : items[selected];
  const [readError, setReadError] = useState(false);
  const inFlight = useRef(new Set<number>());
  async function mark(indices: number[]) {
    const fresh = indices.filter(
      (i) => !read.includes(i) && !inFlight.current.has(i),
    );
    if (!fresh.length) return;
    fresh.forEach((i) => inFlight.current.add(i));
    setReadError(false);
    try {
      if (noticeKeys) await markNoticesRead(fresh.map((i) => noticeKeys[i]));
      setRead((old) => Array.from(new Set([...old, ...fresh])));
    } catch {
      setReadError(true);
    } finally {
      fresh.forEach((i) => inFlight.current.delete(i));
    }
  }
  useEffect(() => {
    if (initialSelected !== null) void mark([initialSelected]);
  }, [initialSelected]);
  function open(index: number) {
    setSelected(index);
    void mark([index]);
  }
  return (
    <section className="student-page student-notifications-page">
      <PageHeading
        icon={Bell}
        title="Thông báo"
        audience={audience}
        description={
          audience === "teacher"
            ? "Cập nhật lịch giảng dạy và hoạt động mới nhất từ ECORP."
            : "Cập nhật lịch học, bài học và hoạt động mới nhất từ ECORP."
        }
      />
      <div className="student-toolbar notification-toolbar">
        <div className="notification-filters">
          <div className="student-filter-group" aria-label="Nguồn thông báo">
            {["all" as const, ...sources].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={source === value}
                onClick={() => {
                  setSource(value);
                  setSelected(null);
                }}
              >
                {value === "all" ? "Tất cả nguồn" : value}
              </button>
            ))}
          </div>
          <div
            className="student-filter-group notification-read-filters"
            aria-label="Lọc thông báo"
          >
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
            >
              Tất cả <span>{items.length}</span>
            </button>
            <button
              type="button"
              aria-pressed={filter === "unread"}
              onClick={() => setFilter("unread")}
            >
              Chưa đọc <span>{unread}</span>
            </button>
            <button
              type="button"
              aria-pressed={filter === "read"}
              onClick={() => setFilter("read")}
            >
              Đã đọc <span>{read.length}</span>
            </button>
          </div>
        </div>
        <SearchField label="Tìm thông báo" value={query} onChange={setQuery} />
      </div>
      {readError && (
        <p role="alert">Chưa lưu được trạng thái đọc. Hãy thử lại.</p>
      )}
      <div className="student-notices-layout">
        <section
          className="student-card student-notice-list"
          aria-label="Danh sách thông báo"
        >
          <div className="student-card-heading">
            <h2>Thông báo của bạn</h2>
            <button
              className="student-text-button"
              onClick={() => void mark(items.map((_, i) => i))}
              disabled={!unread}
            >
              <CheckCheck size={16} /> Đọc tất cả
            </button>
          </div>
          {visible.length ? (
            visible.map(({ item, index }) => (
              <button
                key={item.id ?? item.title}
                className={`student-notice-row ${selected === index ? "is-selected" : ""} ${read.includes(index) ? "is-read" : ""}`}
                onClick={() => open(index)}
                aria-expanded={selected === index}
              >
                <NoticeIcon title={item.title} />
                <span className="student-notice-row-copy">
                  <strong>{item.title}</strong>
                  <span className="student-notice-preview">{item.text}</span>
                  <span className="student-notice-meta">
                    {item.source ? (
                      <NoticeSource source={item.source} />
                    ) : (
                      item.tag
                    )}
                    <small>{item.time}</small>
                    {!read.includes(index) && (
                      <i role="img" aria-label="Chưa đọc" />
                    )}
                  </span>
                </span>
                <ChevronRight size={17} />
              </button>
            ))
          ) : (
            <EmptyState
              title={
                filter === "unread" && !query
                  ? "Bạn đã đọc hết thông báo"
                  : "Chưa tìm thấy thông báo"
              }
              description="Thử đổi bộ lọc hoặc từ khóa tìm kiếm."
            />
          )}
        </section>
        <section
          className="student-card student-notice-detail"
          aria-label="Chi tiết thông báo"
          aria-live="polite"
        >
          {current ? (
            <>
              <span className="student-chip">{current.tag}</span>
              <h2>{current.title}</h2>
              <p className="student-detail-time">
                <CalendarDays size={15} />
                {current.time} · {current.source ?? "ECORP"}
              </p>
              <div className="student-reading">
                <p>{current.text}</p>
                {audience === "student" && (
                  <p>
                    Thông tin được hiển thị để bạn theo dõi và chủ động sắp xếp
                    việc học. Nếu cần hỗ trợ thêm, hãy liên hệ giáo viên hoặc
                    trung tâm.
                  </p>
                )}
              </div>
              <div className="student-detail-footer">
                <Check size={16} /> Đã đọc thông báo
              </div>
            </>
          ) : (
            <div className="student-detail-placeholder">
              <span className="student-page-symbol">
                <Bell />
              </span>
              <h2>Luôn theo kịp hành trình học</h2>
              <p>
                Chọn một thông báo để xem nội dung chi tiết. Những thông báo
                chưa đọc được đánh dấu bằng chấm xanh.
              </p>
              <span className="student-chip">{unread} thông báo chưa đọc</span>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
const resources = [
  {
    id: "vocabulary",
    title: "Who are you? · Từ vựng giới thiệu bản thân",
    kind: "Từ vựng",
    description: "Những từ và cụm từ dùng khi làm quen, giới thiệu bản thân.",
    meta: "Lesson 1 · 8 từ vựng",
    content: [
      ["Introduce", "Giới thiệu"],
      ["First name", "Tên gọi"],
      ["Last name", "Họ"],
      ["Hometown", "Quê quán"],
      ["Occupation", "Nghề nghiệp"],
      ["Hobby", "Sở thích"],
      ["Nice to meet you.", "Rất vui được gặp bạn."],
      ["What do you do?", "Bạn làm nghề gì?"],
    ],
  },
  {
    id: "grammar",
    title: "Mẫu câu chào hỏi và giới thiệu",
    kind: "Mẫu câu",
    description: "Ôn lại các cấu trúc ngắn để bắt đầu một cuộc trò chuyện.",
    meta: "Lesson 1 · 5 mẫu câu",
    content: [
      ["My name is…", "Tên của tôi là…"],
      ["I am from…", "Tôi đến từ…"],
      ["I work as…", "Tôi làm công việc…"],
      ["In my free time, I…", "Vào thời gian rảnh, tôi…"],
      [
        "Could you tell me about yourself?",
        "Bạn có thể giới thiệu về bản thân không?",
      ],
    ],
  },
  {
    id: "planner",
    title: "Kế hoạch ôn tập sau buổi học",
    kind: "Ôn tập",
    description: "Gợi ý một lịch ôn tập ngắn, dễ thực hiện sau mỗi Lesson.",
    meta: "IELTS Foundation · Gợi ý học tập",
    content: [
      [
        "Bước 1 · Đọc lại nội dung",
        "Dành vài phút xem lại kiến thức trong bài học.",
      ],
      [
        "Bước 2 · Tự đặt câu",
        "Chọn các từ mới và viết câu có liên hệ với bản thân.",
      ],
      ["Bước 3 · Luyện nói", "Tập giới thiệu bản thân thành một đoạn ngắn."],
      [
        "Bước 4 · Kiểm tra bài tập",
        "Mở Bài học để xem và hoàn thành bài được giao.",
      ],
    ],
  },
] as const;
type Resource = (typeof resources)[number];
function ResourcePreview({
  item,
  onClose,
}: {
  item: Resource;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="student-resource-dialog"
      aria-labelledby="resource-preview-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section>
        <div className="student-card-heading">
          <span className="student-chip">{item.kind}</span>
          <button
            className="student-circle-button"
            aria-label="Đóng tài liệu"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>
        <h2 id="resource-preview-title">{item.title}</h2>
        <p>{item.description}</p>
        <div className="student-resource-content">
          {item.content.map(([title, text]) => (
            <div key={title}>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          ))}
        </div>
        <Button onClick={onClose}>Đóng tài liệu</Button>
      </section>
    </dialog>
  );
}
export function ResourcesPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tất cả");
  const [preview, setPreview] = useState<Resource | null>(null);
  const visible = resources.filter(
    (item) =>
      (filter === "Tất cả" || item.kind === filter) &&
      normalize(item.title + " " + item.description).includes(normalize(query)),
  );
  return (
    <section className="student-page student-resources-page">
      <PageHeading
        icon={FolderOpen}
        title="Tài liệu"
        description="Tìm lại kiến thức và những tài liệu đồng hành cùng bài học của bạn."
      />
      <section className="student-card student-course-context">
        <span className="student-item-icon">
          <BookOpen />
        </span>
        <div>
          <span className="student-eyebrow">TÀI LIỆU KHÓA HỌC</span>
          <h2>IELTS Foundation</h2>
          <p>Lesson 1 · Who are you?</p>
        </div>
        <span className="student-chip">{resources.length} tài liệu</span>
      </section>
      <div className="student-toolbar">
        <div className="student-filter-group" aria-label="Lọc loại tài liệu">
          {["Tất cả", "Từ vựng", "Mẫu câu", "Ôn tập"].map((kind) => (
            <button
              key={kind}
              aria-pressed={kind === filter}
              onClick={() => setFilter(kind)}
            >
              {kind}
            </button>
          ))}
        </div>
        <SearchField
          label="Tìm tài liệu học tập"
          value={query}
          onChange={setQuery}
        />
      </div>
      {visible.length ? (
        <div className="student-resource-grid">
          {visible.map((item) => (
            <article
              className="student-card student-resource-card"
              key={item.id}
            >
              <div className="student-resource-art">
                <FileText aria-hidden="true" />
                <span>{item.kind}</span>
              </div>
              <span className="student-resource-meta">{item.meta}</span>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <button
                className="student-resource-open"
                onClick={() => setPreview(item)}
              >
                Mở tài liệu{" "}
                <span className="student-circle-button">
                  <ChevronRight size={18} />
                </span>
              </button>
            </article>
          ))}
        </div>
      ) : (
        <section className="student-card">
          <EmptyState
            title="Chưa tìm thấy tài liệu"
            description="Thử chọn loại tài liệu khác hoặc tìm bằng một từ khóa ngắn hơn."
          />
        </section>
      )}
      {preview && (
        <ResourcePreview item={preview} onClose={() => setPreview(null)} />
      )}
    </section>
  );
}
const faqs = [
  [
    "Tôi bắt đầu làm bài ở đâu?",
    "Chọn Bài học trong menu chính, mở Lesson và chuyển sang tab Bài tập. Bạn có thể chọn từng Exercise để trả lời các Quiz.",
  ],
  [
    "Bài đang làm có được lưu lại không?",
    "Bài nháp được lưu trên trình duyệt và thiết bị hiện tại. Khi đổi trình duyệt hoặc thiết bị, bài nháp không tự đồng bộ.",
  ],
  [
    "Vì sao có phần điểm đang chờ chấm?",
    "Một số câu cần giáo viên đánh giá. Phần đã chấm có thể hiển thị trước; phần đang chờ không được xem là điểm 0.",
  ],
  [
    "Tôi cần hỗ trợ tài khoản thì làm gì?",
    "Liên hệ giáo viên hoặc trung tâm ECORP để được hướng dẫn. Không gửi mật khẩu trong nội dung yêu cầu hỗ trợ.",
  ],
];
export function SupportPage({ live = false }: { live?: boolean }) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<
    { id: string; subject: string; message: string; created_at: string }[]
  >([]);
  useEffect(() => {
    if (!live) return;
    let current = true;
    supportHistory()
      .then((rows) => {
        if (current)
          setHistory((prev) => [
            ...prev,
            ...rows.filter((r) => !prev.some((p) => p.id === r.id)),
          ]);
      })
      .catch(() => {
        if (current) setMessage("Chưa tải được lịch sử hỗ trợ.");
      });
    return () => {
      current = false;
    };
  }, [live]);
  async function send(form: HTMLFormElement) {
    if (sending || !live) return;
    const data = new FormData(form);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    if (!get("subject") || get("message").length < 10) {
      setMessage("Nhập tiêu đề và ít nhất 10 ký tự nội dung.");
      return;
    }
    setSending(true);
    setMessage("");
    try {
      const row = await requestSupport(
        get("category"),
        get("subject"),
        get("message"),
      );
      setHistory((old) => [row, ...old].slice(0, 20));
      form.reset();
      setMessage("Đã gửi yêu cầu hỗ trợ.");
    } catch {
      setMessage("Chưa gửi được yêu cầu. Vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="student-page student-support-page">
      <PageHeading
        icon={Headphones}
        title="Hỗ trợ"
        description="Tìm câu trả lời nhanh hoặc chia sẻ điều bạn cần được hỗ trợ."
      />
      <div className="student-support-layout">
        <section className="student-card student-faq">
          <div className="student-card-heading">
            <h2>
              <HelpCircle size={21} /> Câu hỏi thường gặp
            </h2>
          </div>
          <p className="student-intro">
            Một vài hướng dẫn để bạn tiếp tục học thuận tiện hơn.
          </p>
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <ChevronRight size={17} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
          <div className="student-help-note">
            <MessageCircle size={21} />
            <p>
              Giáo viên và trung tâm ECORP sẽ hướng dẫn bạn với các vấn đề liên
              quan đến lớp học hoặc tài khoản.
            </p>
          </div>
        </section>
        <section className="student-card student-support-form">
          <div className="student-card-heading">
            <h2>Yêu cầu hỗ trợ</h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(e.currentTarget);
            }}
          >
            <p className="student-intro">
              Mô tả ngắn vấn đề để người hỗ trợ dễ nắm bắt.
            </p>
            <label>
              Chủ đề
              <select name="category" defaultValue="lesson">
                <option value="lesson">Bài học và bài tập</option>
                <option value="account">Tài khoản</option>
                <option value="other">Nội dung khác</option>
              </select>
            </label>
            <label>
              Tiêu đề
              <input
                name="subject"
                required
                maxLength={160}
                placeholder="Bạn cần hỗ trợ điều gì?"
              />
            </label>
            <label>
              Nội dung
              <textarea
                name="message"
                required
                minLength={10}
                maxLength={2000}
                placeholder="Mô tả tình huống bạn gặp phải…"
              />
            </label>
            <Button type="submit" disabled={!live || sending}>
              <Send size={16} /> {sending ? "Đang gửi…" : "Gửi yêu cầu"}
            </Button>
            {message && <p role="status">{message}</p>}
          </form>
          {!!history.length && (
            <div className="support-history">
              <h3>Yêu cầu đã gửi</h3>
              {history.map((row) => (
                <details key={row.id}>
                  <summary>
                    {row.subject} ·{" "}
                    {new Date(row.created_at).toLocaleDateString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                    })}
                  </summary>
                  <p>{row.message}</p>
                </details>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
