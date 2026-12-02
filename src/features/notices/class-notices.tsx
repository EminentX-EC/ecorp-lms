import {loadClassNotices} from "./data";
import {NotificationsPage} from "@/features/demo/student-pages";
export async function ClassNotices({classId,audience}:{classId:string;audience:"teacher"|"student"}) {
 return <NotificationsPage items={await loadClassNotices(classId)} audience={audience} initialSource="Teacher"/>;
}
