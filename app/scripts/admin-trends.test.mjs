import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reportingTrend} from '../src/lib/adminTrends.ts';
test('empty confirmed sales produces an honest zero series across the requested dates',()=>{
 const values=reportingTrend([],{from:'2026-11-01T00:00:00Z',to:'2026-11-07T23:59:59Z',timeZone:'Europe/London'});
 assert.equal(values.length,7);assert.deepEqual(values[0],{_id:'2026-11-01',sales:0,orders:0});assert.ok(values.every(row=>row.sales===0&&row.orders===0));
});
test('sparse records keep actual sales, refunds and counts while filling missing dates',()=>{
 const values=reportingTrend([{_id:'2026-11-02',sales:-500,orders:1},{_id:'2026-11-04',sales:2600,orders:2}],{from:'2026-11-01T00:00:00Z',to:'2026-11-04T23:59:59Z',timeZone:'Europe/London'});
 assert.deepEqual(values.map(row=>row.sales),[0,-500,0,2600]);assert.equal(values.reduce((sum,row)=>sum+row.orders,0),3);
});
test('calendar follows London dates across daylight saving rather than the viewer time zone',()=>{
 const values=reportingTrend([],{from:'2026-03-28T00:00:00Z',to:'2026-03-30T22:59:59Z',timeZone:'Europe/London'});
 assert.deepEqual(values.map(row=>row._id),['2026-03-28','2026-03-29','2026-03-30']);
 assert.deepEqual(reportingTrend([],{from:'invalid',to:'2026-03-30',timeZone:'Europe/London'}),[]);
});
