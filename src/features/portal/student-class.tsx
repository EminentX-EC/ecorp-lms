"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export const PendingStudyPath = createContext<string | null>(null);

const Selection = createContext<{
  id: string;
  select: (id: string) => void;
} | null>(null);
export function StudentClassProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  const key = "ecorp:student:class:" + userId;
  const [id, select] = useState(() => {
    try {
      return sessionStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  useEffect(() => {
    try {
      if (id) sessionStorage.setItem(key, id);
    } catch {
      /* Storage is optional. */
    }
  }, [id, key]);
  return (
    <Selection.Provider value={{ id, select }}>{children}</Selection.Provider>
  );
}
export function useStudentClass() {
  const selection = useContext(Selection);
  const [id, select] = useState("");
  return selection ?? { id, select };
}
export function RememberClass({ id }: { id: string }) {
  const { select } = useStudentClass();
  useEffect(() => {
    select(id);
  }, [id, select]);
  return null;
}
