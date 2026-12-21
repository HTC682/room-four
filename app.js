'use strict';

const $ = id => document.getElementById(id);
const video = $('video');
const schedule = new Map();
const labels = { day: 'Day', time: 'Time', place: 'Place', room: 'Room' };
let current = examples[0], model = 0, imported, stopAt;
const context = 'Select a detail to replay the relevant passage.';

function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + id);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}
function showError(message = '') {
  $('error').textContent = message;
  $('error').hidden = !message;
}
function saveText(filename, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type: 'text/plain;charset=utf-8'}));
  a.download = filename + '.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function eventKey() {
  return imported === current ? 'local' : current.event.name;
}
function details() {
  return schedule.get(eventKey()) || current.event;
}
function lines() {
  const e = details();
  return [e.name, e.day + ' at ' + Facts.display('time',e.time), e.place + ', Room ' + e.room];
}
function stamp(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');
}
function drawClock() {
  const t = video.currentTime;
  if (stopAt != null && t >= stopAt) {
    video.pause();
    stopAt = null;
  }
  $('time').textContent = stamp(t);
  $('seek').value = t;
  $('seek').setAttribute('aria-valuetext', t.toFixed(1) + ' seconds');
  const segments = current.readbacks[model].segments;
  [...$('reading').children].forEach((span,i) => {
    span.classList.toggle('active', !!segments[i] && t >= segments[i].start && t < segments[i].end);
  });
}
function drawControls() {
  $('run').replaceChildren(icon(video.paused ? 'play':'pause'));
  $('run').setAttribute('aria-label',video.paused ? 'Play':'Pause');
}
function play() {
  video.play().catch(error => {
    if (error.name !== 'AbortError') showError('Video unavailable. The text notice remains available.');
  });
}
function clearCue() {
  stopAt = null;
  $('cue').textContent = context;
  document.querySelectorAll('tbody tr.active').forEach(row => row.classList.remove('active'));
}
function replay(row, item) {
  clearCue();
  const mark = item.segment;
  const t = mark ? Math.max(0, mark.start - 0.25) : 0;
  video.currentTime = t;
  stopAt = mark ? mark.end + 0.18 : null;
  row.classList.add('active');
  const note = !mark ? 'Full clip' : item.fromContext ? 'Nearby context' : 'Passage';
  $('cue').textContent = note + ' for ' + labels[item.field].toLowerCase() + ' · ' +
    t.toFixed(1) + '–' + Math.min(stopAt || current.seconds, current.seconds).toFixed(1) + ' s';
  if (video.getBoundingClientRect().bottom < 110) $('screen').scrollIntoView({block:'start'});
  play();
}
function togglePlayback() {
  if (!video.paused) return video.pause();
  clearCue();
  if (video.ended) video.currentTime = 0;
  play();
}
video.onplay = video.onpause = drawControls;
video.ontimeupdate = drawClock;
video.onloadedmetadata = () => {
  $('seek').max = video.duration;
  video.playbackRate = Number($('speed').value);
  drawClock();
};
video.onerror = () => showError('Unable to open the clip. Extract all the files together or use the text notice.');
video.onclick = $('run').onclick = togglePlayback;
$('seek').oninput = () => {
  clearCue();
  video.currentTime = Number($('seek').value);
};
$('speed').onchange = () => {
  video.playbackRate = Number($('speed').value);
  $('multiplier').textContent = video.playbackRate + '×';
};
$('expandView').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if ($('screen').requestFullscreen) await $('screen').requestFullscreen();
    else video.webkitEnterFullscreen();
  } catch {
    showError('Full screen is unavailable in this browser.');
  }
};

function showReading() {
  const r = current.readbacks[model];
  $('reading').replaceChildren();
  if (!r.segments.length) $('reading').textContent = r.text || 'No words detected.';
  for (const {text} of r.segments) {
    const span = document.createElement('span');
    span.textContent = text;
    $('reading').append(span,' ');
  }
  [...$('models').children].forEach((b,i) => b.setAttribute('aria-pressed',String(i === model)));
  drawClock();
}
[...$('models').children].forEach((b,i) => {
  b.onclick = () => {
    model = i;
    showReading();
    compare();
  };
});

function valueText(field, observed) {
  return observed.length ? observed.map(v => Facts.display(field,v)).join(' / ') : 'Missing';
}
function compare() {
  const e = details();
  const readings = [current.readbacks[model], current.readbacks[1 - model]];
  const review = Facts.compare(e, readings);
  const count = review.flagged;
  const hold = count || review.caveat;
  $('modified').hidden = !schedule.has(eventKey());
  $('verdict').classList.toggle('clear', !hold);
  $('badge').replaceChildren(icon(hold ? 'alert' : 'yes'));
  $('result').textContent = count ? count + (count === 1 ? ' detail needs review' : ' details need review')
    : hold ? 'Check the wording' : 'All four details match';
  $('reason').textContent = review.caveat ? 'Check for alternatives, negation or a cancellation. Keep this video on hold.' :
    hold ? 'Hold the video. Use the text notice while you check the highlighted details.' :
    'Both readbacks agree with the notice. The signing still needs a human check.';
  clearCue();
  const table = $('facts');
  table.replaceChildren();
  for (const item of review.rows) {
    const field = item.field;
    const tr = table.insertRow();
    const head = document.createElement('th');
    head.scope = 'row';
    const btn = document.createElement('button');
    btn.append(icon('play'), labels[field]);
    btn.setAttribute('aria-label','Replay ' + labels[field].toLowerCase() + (item.fromContext ? ' context' : ''));
    head.append(btn);
    tr.append(head);
    tr.insertCell().textContent = Facts.display(field,e[field]);
    for (const i of [model, 1 - model]) {
      const tag = document.createElement('span');
      const status = item.statuses[i];
      tag.className = status === 'same' ? 'ok' : 'mismatch';
      if (status === 'same') tag.append(icon('yes'));
      const observed = valueText(field,item.values[i]);
      tag.append(observed);
      tag.setAttribute('aria-label', status + ', ' + observed);
      tr.insertCell().append(tag);
    }
    tr.onclick = () => replay(tr,item);
  }
}

function show(item) {
  video.pause();
  showError();
  current = item;
  model = 0;
  const local = current === imported;
  $('title').textContent = item.event.name;
  $('kind').textContent = local ? 'Local record' : 'Example event';
  const siblings = local ? [item] : examples.filter(a => a.event.name === item.event.name);
  $('drafts').replaceChildren();
  $('drafts').hidden = siblings.length <= 1;
  for (const draft of siblings) {
    const b = document.createElement('button');
    b.textContent = 'Draft ' + draft.draft;
    b.setAttribute('aria-pressed', String(draft === item));
    b.onclick = () => {
      show(draft);
      $('drafts').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    $('drafts').append(b);
  }
  $('model').textContent = 'AI signing draft · ' + item.model;
  $('duration').textContent = item.seconds.toFixed(1) + ' s';
  $('script').textContent = item.script;
  video.src = item.file;
  video.load();
  drawControls();
  showReading();
  compare();
}
$('event').onchange = () => {
  const index = $('event').selectedIndex;
  show(index === 2 ? imported : index === 1 ? examples[3] : examples[0]);
};

function openSheet(id) {
  video.pause();
  $(id).showModal();
}
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
$('how').onclick = () => openSheet('help');
$('notice').onclick = () => {
  const [title, when, where] = lines();
  $('sheetTitle').textContent = title;
  $('when').textContent = when;
  $('where').textContent = where;
  $('noticeType').textContent = (current === imported ? 'Local notice.' : 'Fictional event.') +
    ' This card uses the organizer’s details. The video is still under review.';
  openSheet('sheet');
};
$('save').onclick = () => saveText('notice', [
  current === imported ? 'Local notice' : 'Example notice · fictional event', ...lines()
].join('\n'));
$('notes').onclick = () => {
  const report = Facts.compare(details(),current.readbacks);
  const notes = [
    'Room Four · for a fluent ASL reviewer', current === imported ? 'Local record' : 'Fictional event',
    ...lines(), 'Draft ' + current.draft, 'Message sent to ' + current.model, current.script,
    '', 'Automatic comparisons are only prompts for review.', $('reason').textContent
  ];
  if (schedule.has(eventKey())) notes.push('The notice was edited after generation.');
  for (const row of report.rows) {
    notes.push('', labels[row.field] + ' · ' + Facts.display(row.field,details()[row.field]));
    row.values.forEach((v,i) => notes.push(current.readbacks[i].model + ' · ' +
      valueText(row.field,v) + ' (' + row.statuses[i] + ')'));
    if (row.segment) notes.push((row.fromContext ? 'Context' : 'Replay') +
      ' · ' + row.segment.start + '–' + row.segment.end + ' s');
  }
  for (const r of current.readbacks) notes.push('', r.model, r.text);
  notes.push('', 'Please verify the meaning and naturalness of the entire message before sharing.');
  saveText('review-notes',notes.join('\n'));
};
for (const name of Facts.days) $('day').add(new Option(name));
for (const place of Facts.venues) $('place').add(new Option(place));
$('editNotice').onclick = () => {
  const e = details();
  $('day').value = e.day;
  $('hour').value = e.time;
  $('room').value = e.room;
  $('place').value = e.place;
  openSheet('editor');
};
$('change').onsubmit = ev => {
  ev.preventDefault();
  const edited = {name:current.event.name, day:$('day').value, time:$('hour').value,
    room:$('room').value, place:$('place').value};
  Facts.checkEvent(edited);
  if (Facts.fields.some(k => edited[k] !== current.event[k])) schedule.set(eventKey(),edited);
  else schedule.delete(eventKey());
  $('editor').close();
  compare();
};
$('restore').onclick = () => { schedule.delete(eventKey()); compare(); $('editNotice').focus(); };
$('import').onclick = () => $('record').click();

function validate(record) {
  Facts.checkEvent(record.event);
  const short = (s,n) => typeof s === 'string' && s.length <= n;
  if (!short(record.script,500) || !record.script.trim() || record.model !== 'slg.3.md' ||
      !Number.isFinite(record.seconds) || record.seconds <= 0 || record.seconds > 90 ||
      !Array.isArray(record.readbacks) || record.readbacks.length !== 2) throw Error();
  record.readbacks.forEach((r,i) => {
    if (r.model !== ['iris.5.glance','iris.5.view'][i] || !short(r.text,4000) ||
        !Array.isArray(r.segments) || r.segments.length > 150) throw Error();
    for (const s of r.segments) {
      if (!short(s.text,500) || !Number.isFinite(s.start) || !Number.isFinite(s.end) ||
          s.start < 0 || s.end <= s.start || s.end > record.seconds + .5) throw Error();
    }
  });
  if (typeof record.mp4 !== 'string' || record.mp4.length > 14666668) throw Error();
  const binary = atob(record.mp4);
  if (binary.length > 11000000 || binary.slice(4,8) !== 'ftyp') throw Error();
  const blob = new Blob([Uint8Array.from(binary, ch => ch.charCodeAt(0))], {type:'video/mp4'});
  return {...record, file:URL.createObjectURL(blob), draft:1};
}
$('record').onchange = async () => {
  const file = $('record').files[0];
  if (!file) return;
  try {
    if (file.size > 16000000) throw Error();
    const record = validate(JSON.parse(await file.text()));
    if (imported) URL.revokeObjectURL(imported.file);
    schedule.delete('local');
    imported = record;
    $('event').options[2] = new Option(record.event.name + ' · local');
    $('event').selectedIndex = 2;
    show(record);
  } catch {
    showError('Choose a Room Four JSON record from capture.py under 16 MB. The previous review is unchanged.');
  }
  $('record').value = '';
};
show(examples[0]);
