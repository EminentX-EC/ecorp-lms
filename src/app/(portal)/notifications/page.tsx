import {loadNoticeFeed} from "@/features/notices/data";
import {noticeFilters} from "@/features/notices/filters";
import {NotificationsPage} from "@/features/demo/student-pages";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{source?:string;class?:string}>}){
 const {source,classId}=noticeFilters(await searchParams);
 return <NotificationsPage key={`${classId??"all"}:${source}`} items={await loadNoticeFeed("student",classId)} initialSource={source}/>;
}
