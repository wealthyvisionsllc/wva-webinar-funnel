import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyZoomSignature } from "../lib/security/zoom-signature.ts";
import { classifyAttendance } from "../lib/webinar/behavior.ts";
const raw='{"event":"webinar.participant_joined"}';
const ts='1798670000';const secret='synthetic-zoom-secret';
const sig=`v0=${createHmac('sha256',secret).update(`v0:${ts}:${raw}`).digest('hex')}`;
test('Zoom accepts matching signed original body',()=>assert.equal(verifyZoomSignature(raw,ts,sig,secret,Number(ts)*1000),true));
test('Zoom rejects tampering, malformed headers and stale timestamp',()=>{
 assert.equal(verifyZoomSignature(raw+' ',ts,sig,secret,Number(ts)*1000),false);
 assert.equal(verifyZoomSignature(raw,ts,'v0='+'é'.repeat(64),secret,Number(ts)*1000),false);
 assert.equal(verifyZoomSignature(raw,ts,sig,secret,Number(ts)*1000+301000),false);
});
const offerAt=Date.parse('2027-01-04T02:00:00Z');
const interval=(joinedAt,leftAt)=>({joinedAt,leftAt});
test('complete verified report distinguishes no-show, before offer and present at offer',()=>{
 assert.equal(classifyAttendance([],offerAt),'no_show');
 assert.equal(classifyAttendance([interval('2027-01-04T01:00:00Z','2027-01-04T01:30:00Z')],offerAt),'left_before_offer');
 assert.equal(classifyAttendance([interval('2027-01-04T01:00:00Z','2027-01-04T02:15:00Z')],offerAt),'offer_reached');
});
test('late arrivals, missing offer marker and intermittent attendance are not guessed',()=>{
 assert.equal(classifyAttendance([interval('2027-01-04T02:05:00Z','2027-01-04T02:20:00Z')],offerAt),null);
 assert.equal(classifyAttendance([interval('2027-01-04T01:00:00Z','2027-01-04T01:30:00Z')],null),null);
 assert.equal(classifyAttendance([interval('2027-01-04T01:00:00Z','2027-01-04T01:30:00Z'),interval('2027-01-04T02:05:00Z','2027-01-04T02:20:00Z')],offerAt),null);
});
