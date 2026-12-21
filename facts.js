'use strict';

// Purposefully narrow. Unknown phrases are safer to review than to infer.
const Facts = (() => {
  const fields = ['day', 'time', 'place', 'room'];
  const days = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  const numbers = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const venues = ['Library', 'Museum', 'Community Center', 'School', 'Studio', 'Park', 'Gallery', 'Gym'];
  const room = /^[1-9][0-9]{0,3}$/;
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  function checkEvent(e) {
    if (!e || typeof e.name !== 'string' || !e.name.trim() || e.name.length > 80 || /[\r\n]/.test(e.name) ||
        !days.includes(e.day) || !venues.includes(e.place) ||
        typeof e.room !== 'string' || !room.test(e.room) ||
        typeof e.time !== 'string' || !clock.test(e.time)) {
      throw new Error('Check the event name, weekday, 24-hour time, venue and room number.');
    }
  }
  function display(field, value) {
    if (field === 'time') {
      const [hh, mm] = value.split(':');
      return (+hh % 12 || 12) + (+mm ? ':' + mm : '') + (+hh >= 12 ? ' PM' : ' AM');
    }
    return field === 'room' ? 'Room ' + value : value;
  }
  function read(text) {
    const s = text.toLowerCase()
      .replace(/(?<![a-z])([ap])\s*\.?\s*m\b\.?/g, '$1m')
      .replace(/\bin the (?:afternoon|evening)\b/g, 'pm')
      .replace(/\bin the morning\b/g, 'am')
      .replace(/\bnoon\b/g, '12 pm').replace(/\bmidnight\b/g, '12 am')
      .replace(/\b[a-z]+\b/g, word => numbers.includes(word) ? String(numbers.indexOf(word)) : word);
    const day = days.filter(d => new RegExp('\\b' + d + 's?\\b', 'i').test(s));
    const place = venues.filter(v => new RegExp('\\b' + v + '\\b', 'i').test(s));
    const rooms = [...s.matchAll(/\b(?:room|rm\.?)\s*(?:number\s*|#\s*)?([1-9]\d{0,3})\b(?!:\d|\s*(?:am|pm)\b)/g)]
      .map(m => m[1]);
    const times = [];
    for (const match of s.matchAll(/(?<![\d:])(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/g)) {
      const [, hh, mm, half] = match;
      if (!mm && !half) continue;
      if (+mm > 59 || (half ? (+hh < 1 || +hh > 12) : +hh > 23)) continue;
      const hour = half ? +hh % 12 + (half === 'pm' ? 12 : 0) : +hh;
      times.push(String(hour).padStart(2, '0') + ':' + (mm || '00'));
    }
    return { day, time: [...new Set(times)], place, room: [...new Set(rooms)] };
  }
  function compare(event, readings) {
    checkEvent(event);
    const parsed = readings.map(r => read(r.text));
    const caveat = readings.some(r =>
      /\b(?:cancel(?:l?ed|l?ation)?|postponed|not|never|instead|except|no|cannot|or|isn['’]t|won['’]t|don['’]t|can['’]t|moved from)\b/i.test(r.text));
    const rows = fields.map(field => {
      const values = parsed.map(p => p[field]);
      const statuses = values.map(items => !items.length ? 'missing' :
        items.length > 1 ? 'multiple' : items[0] === event[field] ? 'same' : 'different');
      const state = ['multiple', 'different', 'missing', 'same'].find(s => statuses.includes(s));
      const hits = readings.map(r => r.segments.filter(s => read(s.text)[field].length));
      // If no value survived, replay context from another fact in the same sentence.
      const fallback = { day: 'time', time: 'day', place: 'room', room: 'place' }[field];
      const segment = hits.flat()[0] ||
        readings[0].segments.find(s => read(s.text)[fallback].length);
      return { field, values, statuses, state, segment, fromContext: hits.flat().length === 0 };
    });
    return { rows, caveat, flagged: rows.filter(r => r.state !== 'same').length };
  }
  return { fields, days, venues, checkEvent, display, read, compare };
})();
if (typeof module !== 'undefined') module.exports = Facts;
