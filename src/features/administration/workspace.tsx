"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Users,
  Plus,
  Search,
  Save,
  X,
  Pencil,
  LockKeyhole,
  Trash2,
  History,
} from "lucide-react";
import {
  roleLabels,
  type AdminSnapshot,
  type StaffAccount,
  type StaffInput,
} from "./model";
import {
  readAccounts,
  saveRolePermissions,
  saveUserPermissions,
  saveStaff,
  createStaff,
  readAdministration,
} from "./actions";
import "./administration.css";
const rows = [
  {
    group: "LỚP HỌC",
    items: [
      [
        "Quản lý lớp",
        ["class.view"],
        ["class.create"],
        ["class.edit"],
        ["class.delete"],
      ],
      [
        "Học viên & ghi danh",
        ["roster.view"],
        ["roster.manage"],
        ["roster.manage"],
        [],
      ],
      [
        "Bảng điểm & chuyên cần",
        ["grades.view", "attendance.view"],
        [],
        [],
        [],
      ],
      ["Bài tập trong lớp", ["assignment.view"], [], [], []],
      ["Thống kê lớp", ["report.view"], [], [], []],
    ],
  },
  {
    group: "CHĂM SÓC HỌC VIÊN",
    items: [
      ["Phiếu chăm sóc", ["care.view"], ["care.create"], [], []],
      ["Phản hồi điểm danh", ["feedback.view"], [], [], []],
    ],
  },
  {
    group: "NỘI DUNG & THÔNG BÁO",
    items: [
      [
        "Khóa học & Lesson",
        ["course.view"],
        ["course.create"],
        ["course.edit"],
        ["course.delete"],
      ],
      [
        "Bài học & Bài tập",
        [],
        ["lesson.write", "exercise.write"],
        ["lesson.write", "exercise.write"],
        [],
      ],
      ["Thông báo lớp", [], ["notice.create"], [], []],
    ],
  },
] as const;
const specials = [
  "attendance.manage",
  "assignment.unlock",
  "assignment.reset",
  "grades.manage",
  "grades.publish",
];
const blank = (): StaffInput => ({
  mode: "create",
  revision: 0,
  email: "",
  full_name: "",
  phone: "",
  gender: "",
  birth_year: "",
  role: "teacher",
  enabled: true,
  scopes: [],
});
function scopesOf(a: StaffAccount) {
  const all = [...a.scopes, ...a.legacyBranches, ...a.legacyClasses];
  return all.filter(
    (s, i) =>
      all.findIndex(
        (x) => x.branch_id === s.branch_id && x.class_id === s.class_id,
      ) === i,
  );
}
export function Administration({
  initial,
  currentId,
}: {
  initial: AdminSnapshot;
  currentId: string;
}) {
  const [data, setData] = useState(initial),
    [tab, setTab] = useState<"permissions" | "accounts">("permissions"),
    [role, setRole] = useState<keyof typeof roleLabels>("qlcl"),
    [allowed, setAllowed] = useState<string[]>([]),
    [query, setQuery] = useState(""),
    [accountQuery, setAccountQuery] = useState(""),
    [page, setPage] = useState(0),
    [accounts, setAccounts] = useState(initial.accounts),
    [selectedId, setSelectedId] = useState(""),
    [grants, setGrants] = useState<StaffAccount["grants"]>([]),
    [addCap, setAddCap] = useState(""),
    [grantCourse, setGrantCourse] = useState(""),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [pending, start] = useTransition(),
    [draft, setDraft] = useState<StaffInput>(blank()),
    [password, setPassword] = useState(""),
    [prepared, setPrepared] = useState(false),
    [reuse, setReuse] = useState(false),
    [existing, setExisting] = useState<{
      id: string;
      full_name: string;
      revision: number;
    } | null>(null),
    [history, setHistory] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    router = useRouter();
  const account = accounts.items.find((a) => a.id === selectedId);
  const fixed = ["admin", "student", "cskh"].includes(role);
  useEffect(() => {
    setData(initial);
    setAccounts(initial.accounts);
  }, [initial]);
  useEffect(() => {
    setAllowed(
      role === "admin"
        ? data.catalog.map((c) => c.code)
        : data.roles
            .filter((r) => r.role === role && r.allowed)
            .map((r) => r.code),
    );
  }, [role, data]);
  useEffect(() => {
    setGrants(account?.grants ?? []);
  }, [account]);
  function toggle(codes: readonly string[], on: boolean) {
    setAllowed((old) => {
      let next = new Set(old);
      for (const c of codes) on ? next.add(c) : next.delete(c);
      if (
        on &&
        codes.some((c) => !c.startsWith("course.") && !c.startsWith("notice."))
      )
        next.add("class.view");
      if (on && codes.some((c) => c.startsWith("course.")))
        next.add("course.view");
      if (!on && codes.includes("class.view"))
        for (const c of data.catalog
          .filter((c) => ["classes", "care"].includes(c.area))
          .map((c) => c.code))
          next.delete(c);
      return [...next];
    });
  }
  async function reload() {
    const updated = await readAdministration();
    setData(updated);
    const list = await readAccounts(accountQuery, page);
    setAccounts(list);
    router.refresh();
  }
  function run(
    fn: () => Promise<{ error?: string; success?: boolean }>,
    success: string,
  ) {
    setError("");
    setMessage("");
    start(async () => {
      try {
        const result = await fn();
        if (result.error) {
          setError(result.error);
          return;
        }
        setMessage(success);
        await reload();
      } catch {
        setError("Chưa thể lưu. Vui lòng tải lại hoặc thử lại.");
      }
    });
  }
  function open(a?: StaffAccount) {
    setError("");
    setPassword("");
    setPrepared(false);
    setReuse(false);
    setExisting(null);
    setDraft(
      a
        ? {
            ...blank(),
            id: a.id,
            mode: "edit",
            revision: a.revision,
            email: a.email,
            full_name: a.full_name,
            phone: a.phone ?? "",
            gender: (a.gender ?? "") as StaffInput["gender"],
            birth_year: a.birth_year ?? "",
            role: a.role,
            enabled: a.enabled,
            scopes: scopesOf(a),
          }
        : blank(),
    );
    dialog.current?.showModal();
  }
  function field<K extends keyof StaffInput>(key: K, value: StaffInput[K]) {
    setDraft((d) => ({
      ...d,
      [key]: value,
      ...(key === "role" ? { scopes: [] } : {}),
    }));
    if (key === "email") {
      setPrepared(false);
      setExisting(null);
      setReuse(false);
    }
  }
  function scope(id: string, isBranch: boolean, checked: boolean) {
    setDraft((d) => ({
      ...d,
      scopes: checked
        ? [
            ...d.scopes,
            { branch_id: isBranch ? id : null, class_id: isBranch ? null : id },
          ]
        : d.scopes.filter((s) =>
            isBranch ? s.branch_id !== id : s.class_id !== id,
          ),
    }));
  }
  function submit() {
    setError("");
    start(async () => {
      try {
        if (draft.mode === "create" && !prepared) {
          const r = await createStaff(draft, "", true);
          if (r.error) {
            setError(r.error);
            return;
          }
          setPrepared(true);
          if (r.existing) {
            setExisting(r.existing);
            setDraft((d) => ({
              ...d,
              id: r.existing!.id,
              revision: r.existing!.revision,
              full_name: r.existing!.full_name ?? d.full_name,
              phone: r.existing!.phone ?? d.phone,
              gender: (r.existing!.gender ?? d.gender) as StaffInput["gender"],
              birth_year: r.existing!.birth_year ?? d.birth_year,
            }));
          }
          return;
        }
        if (existing && !reuse) {
          setError("Xác nhận sử dụng tài khoản đã tồn tại.");
          return;
        }
        if (draft.mode === "create" && !existing && password.length < 8) {
          setError("Nhập mật khẩu ban đầu ít nhất 8 ký tự.");
          return;
        }
        const r =
          draft.mode === "edit"
            ? await saveStaff(draft)
            : await createStaff({ ...draft, reuse_existing: reuse }, password);
        if (r.error) {
          setError(r.error);
          return;
        }
        if ("existing" in r && r.existing) {
          setExisting(r.existing);
          setPrepared(true);
          setReuse(false);
          return;
        }
        dialog.current?.close();
        setMessage("Đã lưu tài khoản và phạm vi phụ trách.");
        await reload();
      } catch {
        setError("Kết nối bị gián đoạn. Có thể thử lại theo email.");
      }
    });
  }
  const editableAccount =
    account &&
    account.id !== currentId &&
    ["teacher", "qlcl"].includes(account.role);
  return (
    <div className="profile-page administration-page">
      <header className="administration-top">
        <h1>
          <ShieldCheck size={25} />
          Quản trị
        </h1>
        <div className="administration-tabs">
          <button
            type="button"
            aria-pressed={tab === "permissions"}
            onClick={() => setTab("permissions")}
          >
            Phân quyền
          </button>
          <button
            type="button"
            aria-pressed={tab === "accounts"}
            onClick={() => setTab("accounts")}
          >
            Tài khoản
          </button>
        </div>
        <label className="administration-search">
          <Search size={16} />
          <input
            aria-label={
              tab === "permissions" ? "Tìm chức năng" : "Tìm tài khoản"
            }
            placeholder={
              tab === "permissions" ? "Tìm chức năng" : "Tên hoặc email"
            }
            value={tab === "permissions" ? query : accountQuery}
            onChange={(e) =>
              tab === "permissions"
                ? setQuery(e.target.value)
                : setAccountQuery(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" && tab === "accounts")
                start(async () => {
                  setPage(0);
                  setAccounts(await readAccounts(accountQuery, 0));
                });
            }}
          />
        </label>
        {tab === "accounts" ? (
          <button
            type="button"
            className="administration-primary"
            onClick={() => open()}
          >
            <Plus size={16} />
            Thêm nhân sự
          </button>
        ) : (
          <button
            type="button"
            className="administration-primary"
            disabled={fixed || pending}
            onClick={() =>
              run(
                () =>
                  saveRolePermissions({
                    role,
                    revision: data.revision,
                    allowed: allowed.filter(
                      (c) => data.catalog.find((p) => p.code === c)?.available,
                    ),
                  }),
                "Đã lưu quyền theo vai trò.",
              )
            }
          >
            <Save size={16} />
            Lưu thay đổi
          </button>
        )}
      </header>
      {message && (
        <p role="status" className="administration-success">
          {message}
        </p>
      )}
      {error && !dialog.current?.open && (
        <p role="alert" className="administration-error">
          {error}
        </p>
      )}
      {tab === "permissions" ? (
        <div className="administration-layout">
          <section className="teacher-card administration-permissions">
            <header>
              <h2>
                <ShieldCheck size={19} />
                Phân quyền theo vai trò
              </h2>
              <div className="administration-role-tabs">
                {Object.entries(roleLabels).map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={role === key}
                    onClick={() => {
                      setRole(key as typeof role);
                      setError("");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </header>
            <p className="administration-scope">
              Phạm vi:{" "}
              {role === "admin"
                ? "Toàn hệ thống"
                : role === "student"
                  ? "Dữ liệu của bản thân"
                  : "Cơ sở / lớp được phân công cho từng tài khoản"}
            </p>
            <div className="portal-table-frame">
              <table className="portal-table administration-table">
                <thead>
                  <tr>
                    <th>Chức năng</th>
                    <th>Xem</th>
                    <th>Tạo</th>
                    <th>Sửa</th>
                    <th>Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((g) => (
                    <GroupRows
                      key={g.group}
                      group={g}
                      query={query}
                      allowed={allowed}
                      disabled={fixed || pending}
                      catalog={data.catalog}
                      toggle={toggle}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="administration-specials">
              {specials
                .filter((c) =>
                  data.catalog
                    .find((p) => p.code === c)
                    ?.label.toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .map((code) => (
                  <label key={code}>
                    <input
                      type="checkbox"
                      checked={allowed.includes(code)}
                      disabled={
                        fixed ||
                        pending ||
                        !data.catalog.find((c) => c.code === code)?.available
                      }
                      onChange={(e) => toggle([code], e.target.checked)}
                    />
                    {data.catalog.find((c) => c.code === code)?.label}
                  </label>
                ))}
            </div>
            <p className="administration-note">
              Quyền cá nhân có mặc định. CSKH chỉ xem danh sách và chăm sóc học
              viên.
            </p>
          </section>
          <aside className="administration-aside">
            <section className="teacher-card administration-extra">
              <h2>
                <Users size={19} />
                Quyền bổ sung
              </h2>
              <div className="administration-user-search">
                <input
                  placeholder="Tìm tên hoặc email"
                  aria-label="Tìm người để cấp quyền"
                  value={accountQuery}
                  onChange={(e) => setAccountQuery(e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Tìm nhân sự"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      setPage(0);
                      setAccounts(await readAccounts(accountQuery, 0));
                    })
                  }
                >
                  <Search size={16} />
                </button>
              </div>
              <select
                aria-label="Tài khoản được cấp quyền"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                <option value="">Chọn tài khoản</option>
                {accounts.items
                  .filter((a) => a.role === "teacher" || a.role === "qlcl")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.full_name} · {roleLabels[a.role]}
                    </option>
                  ))}
              </select>
              {account && (
                <p className="administration-note">
                  {account.email} · {scopesOf(account).length} phạm vi phân công
                </p>
              )}
              {grants.map((g, i) => (
                <div
                  className="administration-grant"
                  key={`${g.code}-${g.course_version_id}`}
                >
                  <span>
                    {data.catalog.find((c) => c.code === g.code)?.label}
                    <small>
                      {g.scope_type === "course"
                        ? data.courses.find((c) => c.id === g.course_version_id)
                            ?.name
                        : "Theo phạm vi phân công"}
                    </small>
                  </span>
                  <button
                    type="button"
                    aria-label={`Thu hồi ${g.code}`}
                    disabled={!editableAccount || pending}
                    onClick={() =>
                      setGrants((gs) => gs.filter((_, j) => i !== j))
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              <select
                aria-label="Thêm quyền bổ sung"
                value={addCap}
                disabled={!editableAccount || pending}
                onChange={(e) => {
                  setAddCap(e.target.value);
                  setGrantCourse("");
                }}
              >
                <option value="">+ Thêm quyền bổ sung</option>
                {data.catalog
                  .filter((c) => c.available)
                  .map((c) => (
                    <option value={c.code} key={c.code}>
                      {c.label}
                    </option>
                  ))}
              </select>
              {["course.view", "course.delete"].includes(addCap) && (
                <select
                  aria-label="Phạm vi quyền nội dung"
                  value={grantCourse}
                  onChange={(e) => setGrantCourse(e.target.value)}
                >
                  <option value="">Toàn thư viện được cấp</option>
                  {data.courses.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={!editableAccount || !addCap || pending}
                onClick={() => {
                  const grant = {
                    code: addCap,
                    scope_type: grantCourse
                      ? ("course" as const)
                      : ("assigned" as const),
                    course_version_id: grantCourse || null,
                  };
                  setGrants((gs) =>
                    gs.some(
                      (g) =>
                        g.code === grant.code &&
                        g.course_version_id === grant.course_version_id,
                    )
                      ? gs
                      : [...gs, grant],
                  );
                  setAddCap("");
                }}
              >
                Thêm quyền
              </button>
              <button
                type="button"
                className="administration-primary"
                disabled={!editableAccount || pending}
                onClick={() =>
                  account &&
                  run(
                    () =>
                      saveUserPermissions({
                        user_id: account.id,
                        revision: account.revision,
                        grants,
                      }),
                    "Đã lưu quyền bổ sung.",
                  )
                }
              >
                <Save size={16} />
                Lưu quyền riêng
              </button>
            </section>
            <section className="teacher-card administration-rules">
              <h2>
                <LockKeyhole size={19} />
                Quy tắc cố định
              </h2>
              <p>Không sửa trực tiếp điểm Lesson.</p>
              <p>Không sửa/xóa phiếu CSHV.</p>
              <p>Không sửa phản hồi đã gửi.</p>
              <p>CSKH không có quyền giảng dạy hoặc biên soạn.</p>
              <button type="button" onClick={() => setHistory((v) => !v)}>
                <History size={16} />
                Lịch sử phân quyền
              </button>
              {history && (
                <ul>
                  {data.history.map((h) => (
                    <li key={h.id}>
                      <strong>{h.actor ?? "Admin"}</strong> ·{" "}
                      {h.event === "staff_account_saved"
                        ? "Cập nhật tài khoản"
                        : h.event === "role_permissions_changed"
                          ? "Đổi quyền vai trò"
                          : "Đổi quyền riêng"}
                      <small>
                        {new Date(h.created_at).toLocaleString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                        })}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      ) : (
        <section className="teacher-card portal-table-card">
          <div className="administration-account-toolbar">
            <h2>Tài khoản ({accounts.total})</h2>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setPage(0);
                  setAccounts(await readAccounts(accountQuery, 0));
                })
              }
            >
              <Search size={16} />
              Tìm kiếm
            </button>
          </div>
          <div className="portal-table-frame">
            <table className="portal-table portal-table--named administration-accounts">
              <thead>
                <tr>
                  <th>Họ và tên</th>
                  <th>Email</th>
                  <th>Điện thoại</th>
                  <th>Chức danh</th>
                  <th>Phạm vi</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {accounts.items.map((a) => (
                  <tr key={a.id}>
                    <th>{a.full_name}</th>
                    <td>{a.email}</td>
                    <td>{a.phone ?? "—"}</td>
                    <td>{roleLabels[a.role]}</td>
                    <td>
                      {scopesOf(a)
                        .map((s) =>
                          s.branch_id
                            ? data.branches.find((b) => b.id === s.branch_id)
                                ?.name
                            : data.classes.find((c) => c.id === s.class_id)
                                ?.name,
                        )
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                    <td>
                      <span
                        className="administration-account-state"
                        data-enabled={a.enabled}
                      >
                        {a.enabled ? "Hoạt động" : "Đã khóa"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        aria-label={`Sửa ${a.full_name}`}
                        disabled={a.id === currentId || pending}
                        onClick={() => open(a)}
                      >
                        <Pencil size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="administration-pagination">
            <button
              type="button"
              disabled={page === 0 || pending}
              onClick={() =>
                start(async () => {
                  const n = page - 1;
                  setPage(n);
                  setAccounts(await readAccounts(accountQuery, n));
                })
              }
            >
              Trước
            </button>
            <span>
              {page + 1} / {Math.max(1, Math.ceil(accounts.total / 30))}
            </span>
            <button
              type="button"
              disabled={(page + 1) * 30 >= accounts.total || pending}
              onClick={() =>
                start(async () => {
                  const n = page + 1;
                  setPage(n);
                  setAccounts(await readAccounts(accountQuery, n));
                })
              }
            >
              Sau
            </button>
          </footer>
        </section>
      )}
      <dialog
        ref={dialog}
        className="administration-dialog"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <header>
          <h2>
            {draft.mode === "edit" ? "Thông tin tài khoản" : "Thêm nhân sự"}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <fieldset disabled={pending}>
            <div className="administration-fields">
              <label>
                Họ và tên
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={draft.full_name}
                  onChange={(e) => field("full_name", e.target.value)}
                />
              </label>
              <label>
                Email
                <input
                  required
                  type="email"
                  readOnly={draft.mode === "edit"}
                  value={draft.email}
                  onChange={(e) => field("email", e.target.value)}
                />
              </label>
              <label>
                Số điện thoại
                <input
                  maxLength={30}
                  value={draft.phone}
                  onChange={(e) => field("phone", e.target.value)}
                />
              </label>
              <label>
                Giới tính
                <select
                  value={draft.gender}
                  onChange={(e) =>
                    field("gender", e.target.value as StaffInput["gender"])
                  }
                >
                  <option value="">Chọn</option>
                  <option value="female">Nữ</option>
                  <option value="male">Nam</option>
                  <option value="other">Khác</option>
                </select>
              </label>
              <label>
                Năm sinh
                <input
                  type="number"
                  min={1900}
                  max={new Date().getFullYear()}
                  value={draft.birth_year}
                  onChange={(e) =>
                    field(
                      "birth_year",
                      e.target.value ? Number(e.target.value) : "",
                    )
                  }
                />
              </label>
              <label>
                Chức danh
                <select
                  value={draft.role}
                  onChange={(e) =>
                    field("role", e.target.value as StaffInput["role"])
                  }
                >
                  {Object.entries(roleLabels)
                    .filter(([r]) => draft.mode === "edit" || r !== "student")
                    .map(([r, label]) => (
                      <option key={r} value={r}>
                        {label}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            {draft.role !== "admin" && draft.role !== "student" && (
              <section className="administration-scope-picker">
                <h3>Phạm vi phụ trách</h3>
                {draft.role !== "teacher" && (
                  <div>
                    <strong>Cơ sở</strong>
                    {data.branches.map((b) => (
                      <label key={b.id}>
                        <input
                          type="checkbox"
                          checked={draft.scopes.some(
                            (s) => s.branch_id === b.id,
                          )}
                          onChange={(e) => scope(b.id, true, e.target.checked)}
                        />
                        {b.name}
                      </label>
                    ))}
                  </div>
                )}
                {draft.role !== "qlcl" && (
                  <div>
                    <strong>Lớp học</strong>
                    {data.classes.map((c) => (
                      <label key={c.id}>
                        <input
                          type="checkbox"
                          checked={draft.scopes.some(
                            (s) => s.class_id === c.id,
                          )}
                          onChange={(e) => scope(c.id, false, e.target.checked)}
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                )}
              </section>
            )}
            <label className="administration-enabled">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => field("enabled", e.target.checked)}
              />
              Tài khoản hoạt động
            </label>
            {draft.mode === "create" && prepared && !existing && (
              <label className="administration-password">
                Mật khẩu ban đầu
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={1024}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
            {existing && (
              <div className="administration-existing">
                <p>
                  Email đã có tài khoản: <strong>{existing.full_name}</strong>.
                  Mật khẩu hiện tại được giữ nguyên.
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={reuse}
                    onChange={(e) => setReuse(e.target.checked)}
                  />
                  Dùng tài khoản này và cập nhật chức danh/phạm vi đã chọn
                </label>
              </div>
            )}
            <p className="administration-note">
              Quyền mặc định theo chức danh. Cấp quyền bổ sung sau khi lưu tài
              khoản.
            </p>
          </fieldset>
          {error && (
            <p role="alert" className="administration-error">
              {error}
            </p>
          )}
          <footer>
            <button
              type="button"
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="administration-primary"
              disabled={pending}
            >
              {pending
                ? "Đang lưu…"
                : draft.mode === "create" && !prepared
                  ? "Kiểm tra email"
                  : draft.mode === "create"
                    ? "Tạo tài khoản & cấp quyền"
                    : "Lưu thay đổi"}
            </button>
          </footer>
        </form>
      </dialog>
    </div>
  );
}
function GroupRows({
  group,
  query,
  allowed,
  disabled,
  catalog,
  toggle,
}: {
  group: (typeof rows)[number];
  query: string;
  allowed: string[];
  disabled: boolean;
  catalog: AdminSnapshot["catalog"];
  toggle: (codes: readonly string[], on: boolean) => void;
}) {
  const shown = group.items.filter((r) =>
    r[0].toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi")),
  );
  if (!shown.length) return null;
  return (
    <>
      <tr className="administration-group">
        <th colSpan={5}>{group.group}</th>
      </tr>
      {shown.map((row) => (
        <tr key={row[0]}>
          <th scope="row">{row[0]}</th>
          {row.slice(1).map((codes, i) => {
            const actions = codes as readonly string[];
            return (
              <td key={i}>
                {actions.length ? (
                  <input
                    type="checkbox"
                    aria-label={`${row[0]} · ${["Xem", "Tạo", "Sửa", "Xóa"][i]}`}
                    checked={actions.every((c) => allowed.includes(c))}
                    disabled={
                      disabled ||
                      actions.some(
                        (c) => !catalog.find((p) => p.code === c)?.available,
                      )
                    }
                    onChange={(e) => toggle(actions, e.target.checked)}
                  />
                ) : (
                  <span aria-label="Không áp dụng">—</span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
