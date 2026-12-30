import { createHmac, timingSafeEqual } from "node:crypto";
export function verifyZoomSignature(raw:string,timestamp:string,signature:string,secret:string,nowMs=Date.now()) {
  if (!secret || !/^\d+$/.test(timestamp) || !/^v0=[a-f0-9]{64}$/.test(signature)) return false;
  const age=Math.abs(nowMs/1000-Number(timestamp));
  if(!Number.isFinite(age)||age>300) return false;
  const expected=`v0=${createHmac("sha256",secret).update(`v0:${timestamp}:${raw}`).digest("hex")}`;
  return timingSafeEqual(Buffer.from(signature),Buffer.from(expected));
}
