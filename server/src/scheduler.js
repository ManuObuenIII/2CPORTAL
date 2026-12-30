'use strict';
// Runs the timers of the apps (ScriptApp.newTrigger) at Manila time.
const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function nextRun(t) {
  const s = t.spec, last = t.lastRun || 0, H = 3600000;
  if (s.book) return Infinity;                                   // runs when that spreadsheet changes
  if (s.at) return s.at;
  if (s.everyMinutes) return last + s.everyMinutes * 60000;
  if (s.everyHours) return last + s.everyHours * H;
  if (!s.everyDays && !s.everyWeeks && s.atHour === undefined) return Infinity;
  // the first time after the last run that the clock in Manila shows this hour (on this day of the week)
  const mins = (s.atHour || 0) * 60 + (s.nearMinute || 0), day = Math.floor((last + 8 * H) / 864e5) * 864e5 - 8 * H;
  let at = day + mins * 60000; while (at <= last) at += 864e5;
  if (s.weekDay) while (DAYS[new Date(at + 8 * H).getUTCDay()] !== s.weekDay) at += 864e5;
  return at + (s.weekDay ? (s.everyWeeks || 1) - 1 : 0) * 7 * 864e5 + ((s.everyDays || 1) - 1) * 864e5 + (!s.weekDay && s.everyWeeks ? (7 * s.everyWeeks - 1) * 864e5 : 0);
}

class Scheduler {
  constructor(rt) { this.rt = rt; this.busy = false; }
  start() { this.timer = setInterval(() => this.tick().catch(e => console.error('timers', e)), 20000); setTimeout(() => this.tick().catch(() => { }), 5000); }
  async tick() {
    if (this.busy) return; this.busy = true;
    try {
      this.rt.mail.sendWaiting().catch(() => { });
      for (const t of [...this.rt.triggers.values()]) {
        if (Date.now() < nextRun(t)) continue;
        const t0 = Date.now(); t.lastRun = t0; this.rt.triggersDirty.add(t.id);
        await this.rt.fire(t);
        if (t.spec.at) { this.rt.triggers.delete(t.id); this.rt.triggersDirty.add(t.id); }
        if (Date.now() - t0 > 5000) console.log(new Date().toISOString(), 'timer', t.app, t.fn, Date.now() - t0, 'ms');
      }
      if (this.rt.triggersDirty.size) await this.rt.inLine(() => this.rt.save());
    } finally { this.busy = false; }
  }
}

module.exports = { Scheduler, nextRun };
