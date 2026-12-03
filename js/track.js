// Experiment logging (Product Studio, Dec 2026).
// Sends one row per event to a Google Sheet through an Apps Script web app (experiment/apps-script.gs).
// Only participants who arrive through an invite link (?pid=P07&arm=themed&demo=1) are logged.
// Open any page with ?pid=off to stop logging in that browser.
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbxg-ks-g3hW5QsKFFKWXiJi0JUOq3UbktvHjlpbHoPJuiMTtVtklfEfWXHxNjjtH-pc/exec'; // paste the Apps Script web-app URL (ends in /exec)

const q = new URLSearchParams(location.search);
if (q.get('pid') === 'off') { localStorage.removeItem('lumo.pid'); localStorage.removeItem('lumo.arm'); }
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
