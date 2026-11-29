// Host read-back: every league's roster as the host shows it now, validated row by row. Paste into a Yahoo Fantasy tab
// (football.fantasysports.yahoo.com) AFTER setting: window.GATE_CFG = {week: WEEK, prefix: 'gate_DATE_', leagues: [["KEY", LEAGUE_ID, MY_TEAM_ID], ...]}
//   (the object gate-collect.js takes works as it is).  Report: window.STATUS_REPORT; done: window.STATUS_DONE === true.
// Rules: the player cell is the <td> that holds the player link, never a fixed index; every row (starters, bench, IR) must parse
// to "TEAM - POS", or be an "(Empty)" slot, or the league says PARSE FAILED and is never clean; every row is listed with its tag,
// so "no flags" is shown, not asserted. Each league is saved under prefix + 'status_' + KEY with the time it was read, which
// `gate.py readback` copies and compares with the rendered block.
window.STATUS_REPORT = ''; window.STATUS_DONE = false;
(async () => {
  const C = window.GATE_CFG, W = C.week, rep = [];
  const clean = s => (s || '').replace(/Video Forecast|Video Playlist|New Player Note|No new player Notes|Player Note|Video/g, '').replace(/[-]/g, '').replace(/\s+/g, ' ').trim();
  const POS = '(?:QB|RB|WR|TE|K|DEF)', INFO = new RegExp('^(?:([A-Z][A-Z0-9-]*)\\s)?([A-Za-z]{2,3}) - (' + POS + '(?:,' + POS + ')*)\\b(.*)$');
  for (const [k, lid, tid] of C.leagues) {
    const key = C.prefix + 'status_' + k, rows = [], bad = [], starters = new Set();
    localStorage.removeItem(key);  // an earlier read never stands in for one that failed
    const now = new Date();
    try {
      const r = await fetch(`/f1/${lid}/${tid}?stat1=P&stat2=PW&week=${W}`, { credentials: 'include' });
      if (r.status !== 200) bad.push('HTTP ' + r.status);
      const d = new DOMParser().parseFromString(await r.text(), 'text/html');
      d.querySelectorAll('script,style,noscript').forEach(x => x.remove());
      const trs = [...d.querySelectorAll('table')].filter(t => /^statTable\d/.test(t.id || '')).flatMap(t => [...t.tBodies[0].rows]).filter(x => x.cells.length > 3);
      if (!trs.length) bad.push('no roster table');
      for (const row of trs) {
        const slot = clean(row.cells[0].textContent).replace(/^(QB|RB|WR|TE|W\/R\/T|Q\/W\/R\/T|BN|IR|K|DEF).*/, '$1');
        const a = row.querySelector('a.name') || row.querySelector('.ysf-player-name a');
        if (!a) { if (/\(Empty\)/.test(row.textContent)) rows.push(`slot:${slot} | (Empty)`); else bad.push(`${slot} row with no player link: "${clean(row.textContent).slice(0, 40)}"`); continue; }
        const nm = clean(a.textContent), info = clean(a.closest('td').textContent).replace(nm, '').trim();
        if (!INFO.test(info)) { bad.push(`${slot} ${nm}: "${info.slice(0, 40)}"`); continue; }
        rows.push(`slot:${slot} | ${nm} {${info}}`);
        if (!/^(BN|IR)$/.test(slot)) starters.add(slot);
      }
      if (!starters.size) bad.push('no starter row');
    } catch (e) { bad.push(String(e)); }
    const out = [`# ${k} status league ${lid} team ${tid} week ${W} - pulled ${now.toLocaleString('en-US')}`, 'TS: ' + Math.floor(now.getTime() / 1000), ...rows, 'ROWS: ' + rows.length];
    if (bad.length) out.push(`PARSE FAILED (${bad.length}): ${bad.join(' ; ')}`);
    try { localStorage.setItem(key, out.join('\n')); } catch (e) { bad.push('not saved: ' + e.name); }
    rep.push(`== ${k}` + (bad.length ? `  PARSE FAILED (${bad.length}): ${bad.join(' ; ')}` : ''));
    rep.push(...rows.map(x => { const m = x.match(/^slot:(\S+) \| (.*?)(?: \{(.*)\})?$/), i = m[3] ? m[3].match(INFO) : null; return i ? `   ${m[1]} ${m[2]} [${i[1] || '-'}${/Final/.test(i[4]) ? ', game over' : ''}] ${i[4].trim().slice(0, 24)}` : `   ${m[1]} EMPTY`; }));
    window.STATUS_REPORT = rep.join('\n');
  }
  window.STATUS_DONE = true;
})();
'status read started: window.STATUS_REPORT, done when window.STATUS_DONE is true';
