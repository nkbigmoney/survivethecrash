// "Report a problem". The same file is in every one of the owner's sites; only the colours differ (the --rp-… variables).
// Reports go to this site's own private inbox, which its owner reads in the Reports tab (inbox.ts).
const INBOX = '/api/reports';

type Made = { box: HTMLDialogElement; page: string };
let made: Made | null = null;

const CSS = `
.rp{box-sizing:border-box;width:min(460px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:24px;border:var(--rp-border,0);border-radius:var(--rp-radius,16px);background:var(--rp-bg,#fff);color:var(--rp-ink,#1d1d22);font-family:inherit;font-size:16px;line-height:1.5;text-align:left;box-shadow:0 24px 70px rgba(0,0,0,.4)}
.rp:not([open]),.rp [hidden]{display:none!important}
.rp::backdrop{background:rgba(0,0,0,.55)}
.rp *{box-sizing:border-box}
.rp h2{margin:0 0 14px;font-size:24px;line-height:1.15;color:inherit}
.rp p{margin:0;color:inherit}
.rp .rp-kinds{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;padding:0;border:0}
.rp .rp-kinds label{display:flex;align-items:center;gap:8px;margin:0;padding:8px 14px;border:1px solid var(--rp-line,#c9c9d2);border-radius:var(--rp-small,10px);font-size:15px;cursor:pointer}
.rp .rp-kinds label:has(:checked){border-color:var(--rp-accent,#2458d3);box-shadow:inset 0 0 0 1px var(--rp-accent,#2458d3)}
.rp .rp-kinds input{width:auto;margin:0;accent-color:var(--rp-accent,#2458d3)}
.rp .rp-ask{display:block;margin:0 0 6px;font-size:15px;font-weight:600}
.rp textarea{display:block;width:100%;min-height:120px;margin:0;padding:11px 13px;resize:vertical;border:1px solid var(--rp-line,#c9c9d2);border-radius:var(--rp-small,10px);background:var(--rp-field,transparent);color:inherit;font:inherit;font-size:16px}
.rp textarea:focus-visible,.rp button:focus-visible,.rp label:focus-within{outline:2px solid var(--rp-accent,#2458d3);outline-offset:2px}
.rp .rp-note{margin-top:8px;font-size:13.5px;color:var(--rp-soft,#5a5a66)}
.rp .rp-said{min-height:24px;margin-top:10px;font-size:15px;font-weight:600}
.rp .rp-acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.rp .rp-acts button{min-height:44px;margin:0;padding:0 20px;border:1px solid var(--rp-line,#c9c9d2);border-radius:var(--rp-small,10px);background:transparent;color:inherit;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
.rp .rp-acts .rp-send{border-color:transparent;background:var(--rp-accent,#2458d3);color:var(--rp-on,#fff)}
.rp .rp-acts button:disabled{opacity:.6;cursor:default}
.rp-link{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
`;

let styled = false;
export function styles(): void {
  if (styled) return;
  styled = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  // First, so a site's own rules can change anything here.
  document.head.prepend(style);
}

function make(): Made {
  styles();
  const box = document.createElement('dialog');
  box.className = 'rp';
  box.setAttribute('aria-labelledby', 'rp-title');
  box.innerHTML = `<form><h2 id="rp-title">Report a problem</h2>
    <fieldset class="rp-kinds" aria-label="What is it about?"><label><input type="radio" name="kind" value="problem" checked>Something’s wrong</label><label><input type="radio" name="kind" value="idea">I have an idea</label></fieldset>
    <label class="rp-ask" for="rp-text">What happened?</label>
    <textarea id="rp-text" name="text" maxlength="1000" required></textarea>
    <p class="rp-note"></p><p class="rp-said" role="status"></p>
    <div class="rp-acts"><button class="rp-send">Send</button><button type="button" class="rp-close">Cancel</button></div></form>`;
  document.body.append(box);
  const it: Made = { box, page: '' };
  const $ = <T extends HTMLElement>(q: string) => box.querySelector<T>(q)!;
  const form = $<HTMLFormElement>('form'), text = $<HTMLTextAreaElement>('textarea'), said = $('.rp-said'), sendBtn = $<HTMLButtonElement>('.rp-send'), close = $<HTMLButtonElement>('.rp-close');
  const kind = () => (form.elements.namedItem('kind') as RadioNodeList).value;
  form.addEventListener('change', () => { $('.rp-ask').textContent = kind() === 'idea' ? 'What’s your idea?' : 'What happened?'; });
  close.addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box && !text.value.trim()) box.close(); });
  // Keys typed here are words, not a site's shortcuts.
  for (const k of ['keydown', 'keyup', 'keypress']) box.addEventListener(k, e => e.stopPropagation());
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (text.value.trim().length < 3) { said.textContent = 'Write a few words first.'; text.focus(); return; }
    sendBtn.disabled = true; said.textContent = 'Sending…';
    let status = 0;
    try { status = (await fetch(INBOX, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: kind(), text: text.value, page: it.page }) })).status; } catch { /* offline, or blocked */ }
    sendBtn.disabled = false;
    if (status !== 200) {
      said.textContent = status === 429 ? 'You’ve sent a few already. Try again tomorrow.' : status === 503 ? 'The inbox is full right now. Try again tomorrow.' : 'That didn’t send. Check your connection and try again.';
      return;
    }
    text.value = ''; said.textContent = 'Sent. Thank you!'; sendBtn.hidden = true; close.textContent = 'Close'; close.focus();
  });
  return it;
}

/** Opens the form. `page` is what gets sent along to say where the person was; leave out anything private. */
export function openReport(page: string = location.pathname): void {
  made ??= make();
  const { box } = made, $ = <T extends HTMLElement>(q: string) => box.querySelector<T>(q)!;
  made.page = page;
  $('.rp-said').textContent = '';
  $('.rp-send').hidden = false;
  $('.rp-close').textContent = 'Cancel';
  $('.rp-note').textContent = `This goes to the person who makes the site, with the page you’re on (${page}) and your kind of browser. Leave out personal details. There’s no way to reply, so say everything here.`;
  box.showModal();
  $('textarea').focus();
}
