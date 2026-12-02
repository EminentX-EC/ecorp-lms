import {databaseId} from "@/lib/identifiers";
export function noticeFilters(query:{source?:string;class?:string}):{source:"Teacher"|"ECORP"|"Academic Dept"|"all";classId?:string}{
 return {source: query.source==="Teacher"||query.source==="ECORP"||query.source==="Academic Dept"?query.source:"all" as const,
 classId:databaseId.safeParse(query.class).success?query.class:undefined};
}
