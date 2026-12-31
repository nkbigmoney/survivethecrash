// What the guided tour says. The tour itself is in tour.ts.
import type { Crash } from './crashes.ts';
import type { Step } from './tour.ts';
import { LEAD } from './engine.ts';
import { cash } from './dom.ts';

/** The first visit to the front page. */
export const homeSteps = (at: (q: string) => HTMLElement | null): Step[] => [
  { at: () => at('.timeline'), title: 'Every red drop is a crash you can play', text: 'This is the American stock market since 1871. Drag along it, or use the slider, to choose a crash.', ask: 'Try it: drag to another drop.', wait: 'pick', then: 'That’s it. The card shows whichever one you’re on.' },
  { at: () => at('.ticket'), title: 'This is your way in', text: 'Each crash has its own look, its own headlines and its own rules. Choose how big your firm is, too: a small one is easiest, and a giant one is hardest. Then press the button to run it.' },
  { at: () => at('.mystery'), title: 'One new crash a day', text: 'The daily crash hides the date, so you can’t use what you know about history. Save it for when you’ve got the hang of things.' },
  { at: () => null, title: 'Ready to run a firm?', text: 'Next is a practice run on the desk itself. You’ll try every control, and none of it counts.' },
];

export interface Desk {
  c: Crash; blind: boolean; when: string;
  /** Set when a friend sent this crash: who they are, and how they did. */
  dare?: { who: string; how: string };
  stage: HTMLElement; holds: HTMLElement; cash: HTMLElement; quick: HTMLElement; loan: HTMLElement | null; people: HTMLElement; office: HTMLElement; goals: HTMLElement; gear: HTMLElement; ctl: HTMLElement;
  pause: () => void;
}

/** The first time at the desk, and whenever someone presses the question mark. */
export const deskSteps = (o: Desk): Step[] => [
  o.dare ? { at: () => null, title: `${o.dare.who} challenged you`, text: `${o.dare.how} Now it’s your turn, with the same crash and the same rules. Here’s how to play first. This part is practice, so press anything you like. Nothing counts yet.` } :
  { at: () => null, title: 'Welcome to your firm', text: `${o.blind ? 'You don’t know the year.' : `It’s ${o.when}.`} Clients have handed you ${cash(o.c.aum)} of their savings, and a crash is coming. Get them through it. This is a practice run, so press anything you like. Nothing counts yet.` },
  { at: () => o.stage, title: 'How you’re doing', text: 'The thick line is your firm. The thin one is the whole market. The dashed one is where you’d be if you had never touched a thing. You want to be above the dashes.' },
  { at: () => o.holds, title: 'What you own', text: `Each row is an industry with real prices. Drag a slider to buy or sell, or tap − and +. Every trade costs ${+(o.c.fee * 100).toFixed(2)}% of what you move, so don’t fiddle.`, ask: 'Try it: buy or sell something.', wait: 'trade', then: 'Done. That was a trade.' },
  { at: () => o.cash, title: 'Cash is your parachute', text: 'It can’t crash, and it earns a little interest. You also need cash before you can buy anything. Sit in it too long, though, and clients ask what they’re paying you for.' },
  { at: () => o.quick, title: 'When you’re in a hurry', text: 'One button dumps every stock. The other puts all your cash into stocks. Selling everything feels great on a bad day, but remember you have to buy back in.' },
  ...(o.loan ? [{ at: () => o.loan, title: 'Borrowing', text: 'A loan makes good days better and bad days worse. If prices fall too far, the broker sells your stocks for you, right at the bottom. That’s a margin call.' }] : []),
  { at: () => o.people, title: 'Client trust', text: 'Below the mark on this bar, people start taking their money out every month. The line under it tells you what’s bothering them. Calling every client helps, but you can only do it once in a while.' },
  { at: () => o.office, title: 'The office', text: 'Clients pay you a small fee each month, and it has to cover pay and rent. More staff means someone always picks up the phone. If the money runs out, you close.' },
  { at: () => o.goals, title: 'Three stars to win', text: `Keep the doors open to the end. Finish more than ${LEAD * 100} points ahead of doing nothing. Never fall more than half as far as the market does. A star lights up here while you’re on track for it.` },
  { at: () => o.ctl, before: () => scrollTo(0, 0), title: 'The clock', text: 'Nothing moves until you start it. Pause whenever you want to think, and change the speed if it’s dragging. On a keyboard, space pauses and 1, 2 and 3 set the speed.', ask: 'Try it: start the clock and watch the lines.', wait: 'clock', then: 'There it goes. Press Next when you’ve seen enough.' },
  { at: () => document.querySelector<HTMLElement>('.deck-b'), before: o.pause, title: 'Put a record on', text: 'The record player lives in this corner. Press it to change the music, turn it down or switch it off. The music follows the market, so it gets darker when prices fall.' },
  { at: () => o.gear, before: () => { o.pause(); scrollTo(0, 0); }, title: 'Make it yours', text: 'Name your firm, pick a crest and a look, turn on sound, or set house rules that make it harder. It’s all in here whenever you want it.' },
  { at: () => null, before: o.pause, title: 'You’re ready', text: o.blind ? 'The clock stops when you have a decision to make. There’s no right answer, only what happens next. Press ? at the top to see this guide again.' : 'The clock stops for big news, and sometimes you’ll have a decision to make. Read it, change what you own if you want to, then keep going. Press ? at the top to see this guide again.' },
];
