import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CheckError, Verdict, type Point } from './verdict.ts';
import { HistoryError } from './branch-history.ts';

// A verdict that keeps what it says instead of printing it.
function quiet() {
  const said: Point[] = [];
  return { said, verdict: new Verdict('ADR-0042', (p) => said.push(p)) };
}

test('nothing at fault passes, gaps included', () => {
  const { said, verdict } = quiet();
  assert.equal(verdict.exitCode, 0);
  verdict.fact('a holds');
  verdict.gap('b is not read here');
  assert.equal(verdict.exitCode, 0);
  assert.deepEqual(said, [{ kind: 'fact', text: 'a holds' }, { kind: 'gap', text: 'b is not read here' }]);
});

test('an unread point is unchecked, unless another is at fault', () => {
  const { verdict } = quiet();
  verdict.fact('a holds');
  verdict.unread('b cannot be read');
  assert.equal(verdict.exitCode, 78);
  verdict.fault('c is wrong');
  assert.equal(verdict.exitCode, 1);
});

test('a part that cannot go on is a fault, and the next part still runs', () => {
  const { said, verdict } = quiet();
  assert.equal(verdict.attempt(() => { throw new CheckError('ADR-0042: no ruling'); }), null);
  assert.equal(verdict.attempt(() => { throw new HistoryError('git log failed'); }), null);
  assert.equal(verdict.attempt(() => 'read'), 'read');
  assert.deepEqual(said.map((p) => p.text), ['ADR-0042: no ruling', 'ADR-0042: git log failed']);
  assert.equal(verdict.faults, 2);
  assert.equal(verdict.exitCode, 1);
});

test('a bug is not a fault', () => {
  const { said, verdict } = quiet();
  assert.throws(() => verdict.attempt(() => { throw new TypeError('x is undefined'); }), TypeError);
  assert.deepEqual(said, []);
});

test('a tool that failed gives its exit code, and prints nothing more', () => {
  const { said, verdict } = quiet();
  assert.equal(verdict.tool(0), true);
  assert.equal(verdict.exitCode, 0);
  assert.equal(verdict.tool(3), false);
  assert.equal(verdict.tool(4), false);
  assert.equal(verdict.exitCode, 3);
  assert.deepEqual(said, []);
  verdict.fault('and c is wrong');
  assert.equal(verdict.exitCode, 1);
});

test("a tool's own 78 is a failure, not unchecked", () => {
  const { verdict } = quiet();
  verdict.tool(78);
  assert.equal(verdict.exitCode, 1);
});

test('faults go to standard error, the rest to standard output', (t) => {
  const out = t.mock.method(console, 'log', () => {});
  const err = t.mock.method(console, 'error', () => {});
  const verdict = new Verdict('ADR-0042');
  verdict.fact('a');
  verdict.unread('b');
  verdict.fault('c');
  assert.deepEqual(out.mock.calls.map((c) => c.arguments[0]), ['a', 'b']);
  assert.deepEqual(err.mock.calls.map((c) => c.arguments[0]), ['c']);
});
