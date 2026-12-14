"use client";
import { ContentLoader } from "@/components/loading";
import { useRef, useState } from "react";
import { Check, X, CalendarDays } from "lucide-react";
import { loadAttendanceDetail } from "./actions";
import { attendanceLabels } from "./model";
export function AttendanceDetail({
  eid,
  sid,
  name,
  lesson,
  startsAt,
  attention = false,
}: {
  eid: string;
  sid: string;
  name: string;
  lesson: string;
  startsAt: string;
  attention?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Awaited<
      ReturnType<typeof loadAttendanceDetail>
    > | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  async function open() {
    ref.current?.showModal();
    setError("");
    setLoading(true);
    try {
      setData(await loadAttendanceDetail(eid, sid));
    } catch {
      setError("Không thể tải chi tiết điểm danh.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <button
        className="attendance-detail-trigger"
        type="button"
        aria-label={`Xem điểm danh ${name}, ${lesson}`}
        title="Xem phản hồi điểm danh"
        onClick={() => void open()}
      >
        <Check className="attendance-present" size={18} />
        {attention && <i aria-label="Có phản hồi không hài lòng" />}
      </button>
      <dialog
        ref={ref}
        className="care-dialog attendance-dialog"
        aria-label="Chi tiết điểm danh"
      >
        <header>
          <CalendarDays />
          <div>
            <h2>Chi tiết điểm danh</h2>
            <p>{name}</p>
          </div>
          <button
            aria-label="Đóng chi tiết điểm danh"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </header>
        <div className="attendance-detail-body">
          <strong>{lesson}</strong>
          <p>
            {new Date(startsAt).toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
          </p>
          {loading ? (
            <ContentLoader label="Đang tải phản hồi" compact />
          ) : error ? (
            <p role="alert">{error}</p>
          ) : (
            data && (
              <>
                <p>
                  Điểm danh:{" "}
                  {new Date(data.checked_at).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </p>
                <dl>
                  {[
                    ["Cảm nhận về giáo viên buổi trước", data.teacher_rating],
                    ["Cảm nhận về ECORP buổi trước", data.ecorp_rating],
                  ].map(([label, value]) => (
                    <div className="care-question" key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {value
                          ? attendanceLabels[Number(value)]
                          : "Không ghi nhận phản hồi"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            )
          )}
        </div>
      </dialog>
    </>
  );
}
