'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const crypto = require('node:crypto');
const Facts = require('./facts.js');
const examples = JSON.parse(vm.runInNewContext(fs.readFileSync('examples.js','utf8') + 'JSON.stringify(examples)'));
const read = text => ({ text, segments: [{ start: 0, end: 4, text }] });
const meeting = examples[0].event;

test('four generated clips and eight unedited readbacks replay the observed discrepancies', () => {
  const expected = [
    ['different', 'same', 'same', 'missing'],
    ['different', 'same', 'same', 'same'],
    ['different', 'same', 'same', 'same'],
    ['same', 'same', 'same', 'same']
  ];
  for (const [index, item] of examples.entries()) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(item.file)).digest('hex'),item.sha256);
    assert.deepEqual(item.readbacks.map(r => r.model), ['iris.5.glance','iris.5.view']);
    const verdict = Facts.compare(item.event, item.readbacks);
    assert.deepEqual(verdict.rows.map(r => r.state), expected[index]);
    assert.deepEqual(verdict.rows.map(r => r.statuses), expected[index].map(x => [x,x]));
    assert.equal(verdict.caveat, false);
    for (const r of item.readbacks) for (const seg of r.segments) {
      assert.ok(0 <= seg.start && seg.start < seg.end && seg.end <= item.seconds + .1);
    }
  }
});
test('clicking a missing room uses the venue context without inventing a timestamp', () => {
  const { rows } = Facts.compare(meeting, examples[0].readbacks);
  assert.equal(rows[0].segment.start, 2.3);
  assert.equal(rows[3].segment.start, 5.5);
  assert.ok(rows[3].fromContext);
  assert.equal(Facts.compare(meeting, [read('')]).rows[3].segment, undefined);
});
test('does not certify a field when just one reader retains it', () => {
  const a = read('Friday 6 pm. Library, Room 4.');
  const b = read('Friday at 6 AM at the library.');
  const result = Facts.compare(meeting, [a,b]);
  assert.equal(result.flagged, 2);
  assert.deepEqual(result.rows.map(r=>r.state),['same','different','same','missing']);
});
test('English variants normalize to the same local time and room', () => {
  for (const s of ['6:00 p.m.', 'six in the evening', '18:00', '6PM', '6 p. m.', '6P.M.']) {
    assert.deepEqual(Facts.read(s).time, ['18:00'], s);
  }
  assert.deepEqual(Facts.read('room four or room #14').room, ['4', '14']);
  assert.deepEqual(Facts.read('noon, then midnight, 9:05 am or 12:30 pm').time, ['12:00','00:00','09:05','12:30']);
  assert.equal(Facts.display('time','00:05'), '12:05 AM');
  assert.equal(Facts.display('time','12:00'), '12 PM');
});
test('keeps duplicates, omissions and negation out of a clean report', () => {
  const a=read('Not Friday. Monday at 6 PM or 7 PM. Library or Museum. Room 4 or room 5.');
  const result=Facts.compare(meeting, [a]);
  assert.equal(result.caveat, true);
  assert.ok(result.rows.every(r=>r.state==='multiple'));
  assert.deepEqual(Facts.read('She said four at 6. The bookcase is on the fourth floor.').room, []);
  assert.deepEqual(Facts.read('Room 6 pm').room, []);
  assert.deepEqual(Facts.read('Room 2:30 pm').room, []);
  assert.deepEqual(Facts.read('25:00, 9:74, 14 pm, 0am, at six').time, []);
  assert.equal(Facts.compare(meeting, [read('')]).flagged, 4);
});
test('rejects invalid event inputs', () => {
  for (const bad of [{day:'Tuesday 2'}, {time:'24:00'}, {name:' '}, {room:'1B'}, {place:'<img>'}]) {
    assert.throws(()=>Facts.checkEvent({...meeting,...bad}));
  }
});
test('requires review even if the values match in a negative or ambiguous sentence', () => {
  for (const text of [
    'Friday at 6 PM at Library Room 4 or 5.',
    'Friday 6 PM in Library Room 4 is postponed.',
    'No meeting Friday at 6 PM in Library Room 4.',
    "Don't come on Friday at 6 PM to Library Room 4."
  ]) {
    const verdict = Facts.compare(meeting,[read(text),read(text)]);
    assert.equal(verdict.flagged, 0);
    assert.equal(verdict.caveat, true);
  }
  assert.throws(()=>Facts.checkEvent({...meeting, name:'Two\nLines'}));
});
