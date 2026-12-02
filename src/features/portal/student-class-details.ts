import "server-only";
import {z} from "zod";
import {authenticated,requireData} from "@/lib/data";
import {databaseId} from "@/lib/identifiers";
import {teacherDisplayName} from "./presentation";
export async function loadStudentClassDetails(classId:string){
 databaseId.parse(classId);
 const {db}=await authenticated();
 const rows=requireData(await db.rpc("student_class_details",{cid:classId}));
 const row=rows[0];if(!row)return null;
 const teachers=z.array(z.object({full_name:z.string(),gender:z.string().nullable()})).parse(row.teachers);
 return {
  teacher:teachers.map(t=>teacherDisplayName(t.full_name,t.gender)).join(", ")||"—",
  days:row.schedule_days.length?row.schedule_days.map(d=>d===7?"CN":`T${d+1}`).join(" - "):"—",
  time:row.start_time&&row.end_time?`${row.start_time.slice(0,5)} - ${row.end_time.slice(0,5)}`:"—",
  startsOn:row.starts_on?.split("-").reverse().join("/")??"—",
 };
}
