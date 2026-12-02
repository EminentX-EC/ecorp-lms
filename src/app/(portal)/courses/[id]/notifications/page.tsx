import {ClassNotices} from "@/features/notices/class-notices";
import {authenticated,requireData} from "@/lib/data";
import {notFound} from "next/navigation";
import {PortalLink} from "@/features/portal/portal-link";
export const dynamic="force-dynamic";
export default async function Notices({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {db}=await authenticated();
 const group=requireData(await db.from("classes").select("id").eq("id",id).maybeSingle());if(!group)notFound();
 return <><PortalLink href={`/courses/${id}`}>← Trở về khóa học</PortalLink><ClassNotices classId={id} audience="student"/></>;
}
