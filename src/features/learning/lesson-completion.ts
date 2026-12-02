export function lessonCompletion(statuses:string[]):0|1|null {
 if(!statuses.length||statuses.some(s=>s==='pending_grading'||s==='open'||s==='locked'))return null;
 return statuses.every(s=>s==='completed')?1:0;
}
