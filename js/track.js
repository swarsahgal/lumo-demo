// Experiment logging (Product Studio, Dec 2026).
// Sends one row per event to a Google Sheet through an Apps Script web app (experiment/apps-script.gs).
// Only participants who arrive through an invite link (?pid=P07&arm=themed) are logged.
// Add &demo=1 to run the link in demo mode. Open ?pid=off to stop logging and restore your own semester.
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbxg-ks-g3hW5QsKFFKWXiJi0JUOq3UbktvHjlpbHoPJuiMTtVtklfEfWXHxNjjtH-pc/exec'; // paste the Apps Script web-app URL (ends in /exec)

const q = new URLSearchParams(location.search);
const linkPid = q.get('pid') || '';
// What this page load means for the app (see the invite handling in app.js):
//   fresh: a new participant's link, so start them on a clean semester (the API key stays)
//   live:  an invite link without &demo=1, so use live mode with the key saved in this browser
//   off:   ?pid=off, so stop logging and give the browser owner's own semester back
export const invite = {
  fresh: !!linkPid && linkPid !== 'off' && linkPid !== localStorage.getItem('lumo.pid'),
  live: !!linkPid && linkPid !== 'off' && q.get('demo') !== '1',
  off: linkPid === 'off',
};
if (invite.off) { localStorage.removeItem('lumo.pid'); localStorage.removeItem('lumo.arm'); }
else for (const k of ['pid', 'arm']) if (q.get(k)) localStorage.setItem('lumo.' + k, q.get(k));
export const demoLink = q.get('demo') === '1';
// Drop the invite parameters from the address bar so a reload doesn't restart the demo.
if (['pid', 'arm', 'demo'].some((k) => q.has(k))) history.replaceState(null, '', location.pathname + location.hash);

export const experiment = {
  pid: localStorage.getItem('lumo.pid') || '',
  arm: localStorage.getItem('lumo.arm') || '',
};
// One id per visit, so "started a second lesson in the same sitting" can be counted.
const sid = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random()).slice(0, 13);

export function track(event, props = {}) {
  if (!ENDPOINT || !experiment.pid) return;
  const body = JSON.stringify({ t: new Date().toISOString(), pid: experiment.pid, arm: experiment.arm, sid, event, ...props });
  try { navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })); } catch { /* never break the lesson */ }
}

track('session_start', { ua: navigator.userAgent.slice(0, 80) });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') track('page_hidden'); });
