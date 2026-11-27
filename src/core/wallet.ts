import { locale } from './i18n';

/** Fictional chips only: no real money, no purchases. Persisted per browser. */

const KEY = 'tbj.wallet.v1';
export const START_BALANCE = 5000;
export const REFILL_BELOW = 1000;

export interface WalletState {
  balance: number;
  hands: number;
  biggestWin: number;
}

type Listener = (w: Wallet, delta: number) => void;

/** What a table needs from the chips it plays with: the bankroll, or a run's stage stack. */
export interface Bank {
  readonly balance: number;
  canAfford(n: number): boolean;
  debit(n: number): void;
  credit(n: number): void;
  addHand(net: number): void;
}

/** A stack of chips of its own (a run's stage): it never touches the bankroll. */
export class StackBank implements Bank {
  stack = 0;
  onChange: (n: number) => void = () => {};

  get balance() {
    return this.stack;
  }

  canAfford(n: number) {
    return n <= this.stack + 1e-9;
  }

  debit(n: number) {
    if (n <= 0) return;
    this.stack = Math.round((this.stack - n) * 100) / 100;
    this.onChange(this.stack);
  }

  credit(n: number) {
    if (n <= 0) return;
    this.stack = Math.round((this.stack + n) * 100) / 100;
    this.onChange(this.stack);
  }

  addHand() {}
}


export class Wallet implements Bank {
  s: WalletState;
  private listeners: Listener[] = [];

  constructor() {
    this.s = { balance: START_BALANCE, hands: 0, biggestWin: 0 };
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        // older saves also carried XP and a level; the game has no levels any more
        const { xp: _xp, level: _level, ...p } = JSON.parse(raw);
        if (typeof p.balance === 'number' && isFinite(p.balance)) this.s = { ...this.s, ...p };
      }
    } catch {
      /* private mode etc. */
    }
  }

  get balance() {
    return this.s.balance;
  }

  onChange(fn: Listener) {
    this.listeners.push(fn);
  }

  private save(delta: number) {
    this.s.balance = Math.round(this.s.balance * 100) / 100;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
    } catch {
      /* ignore */
    }
    for (const fn of this.listeners) fn(this, delta);
  }

  canAfford(n: number) {
    return n <= this.s.balance + 1e-9;
  }

  debit(n: number) {
    if (n <= 0) return;
    if (!this.canAfford(n)) throw new Error('saldo insuficiente');
    this.s.balance -= n;
    this.save(-n);
  }

  credit(n: number) {
    if (n <= 0) return;
    this.s.balance += n;
    this.save(n);
  }

  /** Records a finished hand (hands played, biggest win). */
  addHand(net: number) {
    this.s.hands++;
    if (net > this.s.biggestWin) this.s.biggestWin = net;
    this.save(0);
  }

  /** Free refill when the bankroll runs low. Returns the amount granted (0 if not eligible). */
  refill(): number {
    if (this.s.balance >= REFILL_BELOW) return 0;
    const add = START_BALANCE - this.s.balance;
    this.s.balance = START_BALANCE;
    this.save(add);
    return add;
  }

  reset() {
    this.s = { balance: START_BALANCE, hands: 0, biggestWin: 0 };
    this.save(0);
  }
}

const fmts = new Map<string, Intl.NumberFormat>();
export const money = (n: number) => {
  const loc = locale();
  let f = fmts.get(loc);
  if (!f) fmts.set(loc, (f = new Intl.NumberFormat(loc, { maximumFractionDigits: 2 })));
  return f.format(Math.round(n * 100) / 100);
};
