export type AttendanceInterval = {joinedAt:string;leftAt:string};
export function classifyAttendance(intervals:AttendanceInterval[],offerAt:number|null) {
  if (!intervals.length) return "no_show";
  if (offerAt===null) return null;
  if (intervals.some(p=>Date.parse(p.joinedAt)<=offerAt&&Date.parse(p.leftAt)>=offerAt)) return "offer_reached";
  if (intervals.every(p=>Date.parse(p.leftAt)<offerAt)) return "left_before_offer";
  return null;
}
