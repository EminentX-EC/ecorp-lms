import {loadNoticeFeed} from "@/features/notices/data";
import {noticeFilters} from "@/features/notices/filters";
import {redirect} from "next/navigation";
import {portalViewer} from "@/lib/data";
import {NotificationsPage} from "@/features/demo/student-pages";
export const dynamic="force-dynamic";
export default async function TeacherNotices({searchParams}:{searchParams:Promise<{source?:string;class?:string}>}){
 const {teacher}=await portalViewer();if(!teacher)redirect("/");
 const {source:requestedSource,classId}=noticeFilters(await searchParams);
 const source=!classId&&requestedSource==="Teacher"?"all":requestedSource;
 return <NotificationsPage key={`${classId??"all"}:${source}`} items={await loadNoticeFeed("teacher",classId)} audience="teacher" initialSource={source} sources={classId?["ECORP","Academic Dept","Teacher"]:["ECORP","Academic Dept"]}/>;
}
