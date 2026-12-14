import "./loading.css";

function Emblem() {
  return (
    <span className="ec-load-emblem" aria-hidden="true">
      <span className="ec-load-orbit" />
      <span className="ec-load-tile">
        <img src="/images/ecorp-symbol.png" alt="" />
      </span>
    </span>
  );
}

export function LoadingScreen() {
  return (
    <main className="ec-load-screen" lang="vi">
      <div className="ec-load-card" role="status">
        <Emblem />
        <strong>
          ECORP <span>LMS</span>
        </strong>
        <span>Đang tải không gian làm việc…</span>
        <span className="ec-load-track" aria-hidden="true" />
      </div>
    </main>
  );
}

export function ContentLoader({
  label = "Đang tải nội dung",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <span
      role="status"
      aria-label={label}
      className="ec-load-inline"
      data-compact={compact}
    >
      <Emblem />
      <span className="ec-load-track" aria-hidden="true" />
    </span>
  );
}
