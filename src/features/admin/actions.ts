"use server";
import { loadAdminReport } from "./data";
export async function readAdminReport(month: string) {
  return loadAdminReport(month);
}
