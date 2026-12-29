import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { db } from "@v2/session";
import { z } from "zod";

const code = z.enum(["normal", "negative", "absent", "commitment", "paused"]);
type Code = z.infer<typeof code>;
const labels: Record<Code, string> = {
  normal: "Bình thường",
  negative: "Tiêu cực/Lười học",
  absent: "Hay nghỉ/Thiếu BT",
  commitment: "Đã kí cam kết",
  paused: "Nghỉ/Bảo lưu",
};
const conditions = z.record(z.string(), code);
type Conditions = z.infer<typeof conditions>;

export function showCondition(permissions?: string[]) {
  return (
    permissions?.includes("care.view") && permissions.includes("roster.view")
  );
}

export function LearnerCondition({
  cid,
  eid,
  name,
  editable,
}: {
  cid: string;
  eid: string;
  name: string;
  editable: boolean;
}) {
  const client = useQueryClient();
  const queryKey = ["learner-conditions", cid];
  const query = useQuery({
    queryKey,
    staleTime: 30000,
    queryFn: async ({ signal }) => {
      const { data, error } = await db!
        .rpc("class_learner_conditions", { cid })
        .abortSignal(signal);
      if (error) throw error;
      return conditions.parse(data);
    },
  });
  const save = useMutation({
    mutationFn: async (value: Code) => {
      const { error } = await db!.rpc("set_learner_condition", {
        cid,
        eid,
        code: value,
      });
      if (error) throw error;
    },
    onSuccess: async (_, value) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<Conditions>(queryKey, (previous) => ({
        ...previous,
        [eid]: value,
      }));
    },
  });
  if (!query.data)
    return query.isError ? (
      <button onClick={() => void query.refetch()}>Tải lại</button>
    ) : (
      <>…</>
    );
  if (save.isError)
    return (
      <button className="condition-error" onClick={() => save.reset()}>
        Chưa lưu · Chọn lại
      </button>
    );
  const value = save.isPending ? save.variables : (query.data[eid] ?? "normal");
  return (
    <select
      className="learner-condition"
      data-condition={value}
      aria-label={`Tình trạng · ${name}`}
      title={labels[value]}
      value={value}
      disabled={!editable || save.isPending}
      onChange={(e) => save.mutate(code.parse(e.target.value))}
    >
      {code.options.map((k) => (
        <option key={k} value={k}>
          {labels[k]}
        </option>
      ))}
    </select>
  );
}
