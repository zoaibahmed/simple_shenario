import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLocalDate, localDateInput, validateRecord, recordPayload, recordValues} from '../src/lib/adminRecords.ts';

test('promotion dates reject five-digit years and invalid calendar dates without throwing', () => {
  for (const value of ['20026-11-29T19:37','2026-02-31T10:00','2026-13-01T10:00','not-a-date']) {
    assert.equal(parseLocalDate(value), null);
    assert.match(validateRecord('promotions', {name:'Offer',startsAt:value}, 'draft').startsAt, /four-digit year/);
  }
  assert.ok(parseLocalDate('2028-02-29T10:00'));
  assert.equal(localDateInput('not-a-date'), '');
  assert.equal(localDateInput('+020026-11-29T00:00:00.000Z'), '');
});
test('promotion scheduling requires chronological dates and complete publishing information', () => {
  const values = {name:'Offer',startsAt:'2026-11-29T19:37',endsAt:'2026-11-29T18:37'};
  assert.match(validateRecord('promotions',values,'draft').endsAt,/after/);
  assert.match(validateRecord('promotions',{name:'Offer'},'approved').startsAt,/publishing/);
  assert.deepEqual(validateRecord('promotions',{...values,endsAt:'2027-02-01T01:00',text:'Reviewed terms'},'approved'),{});
});
test('discounts and GBP inputs retain their distinct units, including an intentional full discount', () => {
  assert.equal(validateRecord('promotions',{name:'Offer',discountPercent:'100'},'draft').discountPercent,undefined);
  assert.match(validateRecord('promotions',{name:'Offer',discountPercent:'101'},'draft').discountPercent,/0 to 100/);
  const payload = recordPayload('promotions',{name:'Offer',discountPercent:'10',minimumPence:'10.50',startsAt:'2026-11-29T19:37',endsAt:'2027-02-01T01:00'},'draft',false);
  assert.equal(payload.discountPercent,10);assert.equal(payload.minimumPence,1050);
  assert.ok(Number.isFinite(+new Date(payload.startsAt)));
});
test('editing can clear an optional date or link and unreadable stored dates stay editable', () => {
  assert.equal(recordPayload('announcements',{name:'Notice',text:'Content',url:''},'draft',false).url,'');
  assert.equal(recordPayload('promotions',{name:'Offer',startsAt:'',endsAt:''},'draft',false).startsAt,'');
  assert.equal(recordValues('promotions',{_id:'legacy',startsAt:'invalid'}).startsAt,'');
});
test('shipping and content forms reject invalid destination and media values', () => {
  assert.match(validateRecord('shipping',{name:'Delivery',countries:'GB,USA',amountPence:'5'},'draft').countries,/two-letter/);
  assert.match(validateRecord('media',{name:'Contributor',image:'javascript:alert(1)'},'draft').image,/HTTPS/);
  assert.deepEqual(validateRecord('shipping',{name:'Delivery',countries:'GB,PK',amountPence:'0',minimumPence:'50'},'draft'),{});
});
