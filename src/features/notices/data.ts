import "server-only";
import {cache} from "react";
import { authenticated, requireData, displayDate } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
export const loadClassNotices=cache(async function loadClassNotices(classId?: string) {
  if (classId) databaseId.parse(classId);
  const {db} = await authenticated();
  let query = db.from("class_notices").select("id,class_id,class_name,author_name,title,body,created_at").order("created_at",{ascending:false}).order("id",{ascending:false}).limit(200);
  if(classId) query=query.eq("class_id",classId);
  return requireData(await query).map(n=>({id:n.id,classId:n.class_id,title:n.title,text:n.body,tag:`${n.class_name} · ${n.author_name}`,source:"Teacher" as const,time:displayDate(n.created_at),publishedAt:n.created_at}));
});
