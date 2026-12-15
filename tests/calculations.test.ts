import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNetBalances,
  computePairwiseDebts,
  parseAmount,
  simplifyDebts,
  splitEqually,
  sumShares,
  validateSplit,
} from '../src/lib/calculations.ts';
import type { Expense, Settlement } from '../src/lib/types.ts';

const exp = (p: Partial<Expense> & Pick<Expense, 'amount' | 'paidBy' | 'shares'>): Expense => ({
  id: Math.random().toString(36),
  groupId: 'g',
  title: 't',
  splitType: 'equal',
  category: 'Food',
  date: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...p,
});

test('parseAmount handles valid and invalid input', () => {
  assert.equal(parseAmount('12'), 1200);
  assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('12.05'), 1205);
  assert.equal(parseAmount('1,234.56'), 123456);
  assert.equal(parseAmount('.5'), 50);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('abc'), null);
  assert.equal(parseAmount('1.234'), null);
  assert.equal(parseAmount('-5'), null);
});

test('splitEqually distributes remainder cents and sums exactly', () => {
  const shares = splitEqually(1000, ['a', 'b', 'c']);
  assert.deepEqual(
    shares.map((s) => s.amount),
    [334, 333, 333],
  );
  assert.equal(sumShares(shares), 1000);
  for (let total = 1; total < 2000; total += 7) {
    for (let n = 1; n <= 7; n++) {
      const ids = Array.from({ length: n }, (_, i) => `m${i}`);
      assert.equal(sumShares(splitEqually(total, ids)), total);
    }
  }
});

test('validateSplit catches mismatched custom splits', () => {
  assert.equal(validateSplit(1000, [{ memberId: 'a', amount: 600 }, { memberId: 'b', amount: 400 }]).ok, true);
  const short = validateSplit(1000, [{ memberId: 'a', amount: 500 }]);
  assert.equal(short.ok, false);
  assert.equal(validateSplit(0, [{ memberId: 'a', amount: 0 }]).ok, false);
  assert.equal(validateSplit(100, []).ok, false);
});

test('net balances sum to zero and reflect who paid', () => {
  // A pays 90 split 3 ways; B pays 30 split between B and C
  const expenses = [
    exp({ amount: 9000, paidBy: 'A', shares: splitEqually(9000, ['A', 'B', 'C']) }),
    exp({ amount: 3000, paidBy: 'B', shares: splitEqually(3000, ['B', 'C']) }),
  ];
  const net = computeNetBalances(['A', 'B', 'C'], expenses, []);
  assert.deepEqual(net, { A: 6000, B: -1500, C: -4500 });
  assert.equal(Object.values(net).reduce((a, b) => a + b, 0), 0);

  const simplified = simplifyDebts(net);
  assert.deepEqual(simplified, [
    { from: 'C', to: 'A', amount: 4500 },
    { from: 'B', to: 'A', amount: 1500 },
  ]);
});

test('custom split balances', () => {
  const expenses = [
    exp({
      amount: 10000,
      paidBy: 'A',
      splitType: 'custom',
      shares: [
        { memberId: 'A', amount: 2000 },
        { memberId: 'B', amount: 5000 },
        { memberId: 'C', amount: 3000 },
      ],
    }),
  ];
  const net = computeNetBalances(['A', 'B', 'C'], expenses, []);
  assert.deepEqual(net, { A: 8000, B: -5000, C: -3000 });
});

test('settlements clear balances', () => {
  const expenses = [exp({ amount: 9000, paidBy: 'A', shares: splitEqually(9000, ['A', 'B', 'C']) })];
  const settlements: Settlement[] = [
    { id: 's1', groupId: 'g', from: 'B', to: 'A', amount: 3000, date: '2026-01-02T00:00:00.000Z' },
  ];
  const net = computeNetBalances(['A', 'B', 'C'], expenses, settlements);
  assert.deepEqual(net, { A: 3000, B: 0, C: -3000 });
  assert.deepEqual(simplifyDebts(net), [{ from: 'C', to: 'A', amount: 3000 }]);
  assert.deepEqual(computePairwiseDebts(expenses, settlements), [{ from: 'C', to: 'A', amount: 3000 }]);
});

test('pairwise debts net out opposite debts', () => {
  const expenses = [
    exp({ amount: 2000, paidBy: 'A', shares: splitEqually(2000, ['A', 'B']) }),
    exp({ amount: 600, paidBy: 'B', shares: splitEqually(600, ['A', 'B']) }),
  ];
  assert.deepEqual(computePairwiseDebts(expenses, []), [{ from: 'B', to: 'A', amount: 700 }]);
});

test('simplification settles every balance with at most n-1 payments', () => {
  const ids = ['A', 'B', 'C', 'D', 'E'];
  const expenses = [
    exp({ amount: 12345, paidBy: 'A', shares: splitEqually(12345, ids) }),
    exp({ amount: 777, paidBy: 'C', shares: splitEqually(777, ['B', 'C', 'D']) }),
    exp({ amount: 5000, paidBy: 'E', shares: [{ memberId: 'A', amount: 5000 }] }),
  ];
  const net = computeNetBalances(ids, expenses, []);
  const tx = simplifyDebts(net);
  assert.ok(tx.length <= ids.length - 1);
  const after = { ...net };
  for (const t of tx) {
    after[t.from] += t.amount;
    after[t.to] -= t.amount;
  }
  for (const id of ids) assert.equal(after[id], 0);
});

test('pairwise debts have no cycles after settling via suggestions', () => {
  // Reproduces the in-app flow: equal hotel paid by A, custom fuel paid by B
  const expenses = [
    exp({ amount: 100000, paidBy: 'A', shares: splitEqually(100000, ['A', 'B', 'C']) }),
    exp({
      amount: 60000,
      paidBy: 'B',
      splitType: 'custom',
      shares: [
        { memberId: 'A', amount: 10000 },
        { memberId: 'B', amount: 20000 },
        { memberId: 'C', amount: 30000 },
      ],
    }),
  ];
  const net = computeNetBalances(['A', 'B', 'C'], expenses, []);
  assert.deepEqual(net, { A: 56666, B: 6667, C: -63333 });
  // C pays A the suggested amount in full
  const settlements: Settlement[] = [
    { id: 's', groupId: 'g', from: 'C', to: 'A', amount: 56666, date: '2026-01-02T00:00:00.000Z' },
  ];
  const pairwise = computePairwiseDebts(expenses, settlements);
  assert.deepEqual(pairwise, [{ from: 'C', to: 'B', amount: 6667 }]);
  // nets implied by pairwise must equal computed nets
  const after = computeNetBalances(['A', 'B', 'C'], expenses, settlements);
  const implied: Record<string, number> = { A: 0, B: 0, C: 0 };
  for (const d of pairwise) {
    implied[d.from] -= d.amount;
    implied[d.to] += d.amount;
  }
  assert.deepEqual(implied, after);
});

test('randomised: pairwise and simplified debts always reproduce net balances', () => {
  let seed = 42;
  const rand = (n: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % n;
  };
  const ids = ['A', 'B', 'C', 'D', 'E'];
  for (let round = 0; round < 300; round++) {
    const expenses: Expense[] = [];
    const settlements: Settlement[] = [];
    for (let i = 0; i < 1 + rand(8); i++) {
      const parts = ids.filter(() => rand(2) === 0);
      if (!parts.length) parts.push(ids[rand(5)]);
      const amount = 1 + rand(500000);
      expenses.push(exp({ amount, paidBy: ids[rand(5)], shares: splitEqually(amount, parts) }));
    }
    for (let i = 0; i < rand(4); i++) {
      const from = ids[rand(5)];
      const to = ids[rand(5)];
      if (from !== to)
        settlements.push({ id: `s${i}`, groupId: 'g', from, to, amount: 1 + rand(100000), date: '' });
    }
    const net = computeNetBalances(ids, expenses, settlements);
    assert.equal(Object.values(net).reduce((a, b) => a + b, 0), 0);
    for (const debts of [computePairwiseDebts(expenses, settlements), simplifyDebts(net)]) {
      const implied: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
      for (const d of debts) {
        assert.ok(d.amount > 0 && Number.isInteger(d.amount));
        implied[d.from] -= d.amount;
        implied[d.to] += d.amount;
      }
      assert.deepEqual(implied, net);
    }
  }
});
