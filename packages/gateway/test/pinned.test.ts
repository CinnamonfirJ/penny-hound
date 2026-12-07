import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Wallet } from 'ethers';
import { Store } from '../src/db.js';
import { Accounts, pinnedWalletKey } from '../src/accounts.js';
import type { Config } from '../src/config.js';

const key = 'ck_test_' + 'ab'.repeat(24);
const cfg = (testToken: boolean) => ({ testToken, chainId: 1952 }) as unknown as Config;

test('a pinned account comes back with the same key and wallet after the database is lost', () => {
  const first = new Accounts(new Store(':memory:'), cfg(true), () => {}).pin('ClinicCart store', key);
  const again = new Accounts(new Store(':memory:'), cfg(true), () => {});
  const second = again.pin('ClinicCart store', key);
  assert.equal(second.walletAddress, first.walletAddress);
  assert.equal(second.walletAddress, new Wallet(pinnedWalletKey(key)).address);
  assert.equal(again.authenticate(`Bearer ${key}`).id, second.id);
  assert.equal(again.pin('ClinicCart store', key).id, second.id, 'pinning twice keeps one account');
});

test('pinned accounts are refused on real-money networks', () => {
  assert.throws(() => new Accounts(new Store(':memory:'), { ...cfg(false), chainId: 1952 } as Config, () => {}).pin('x', key));
});

test('PINNED_ACCOUNTS parsing tolerates however the value was pasted', async () => {
  const { parsePinned } = await import('../src/bootstrap.js');
  const k = 'ck_test_' + 'cd'.repeat(24);
  for (const raw of [`ClinicCart store=${k}`, `PINNED_ACCOUNTS=ClinicCart store=${k}`, `"ClinicCart store=${k}"`, ` ClinicCart store = ${k}\n`, `ClinicCart store=${k};`]) {
    assert.deepEqual(parsePinned(raw), [{ name: 'ClinicCart store', key: k }], raw);
  }
  assert.deepEqual(parsePinned(`A=${k};B=${k.replace('cd', 'ef')}`).map((p) => p.name), ['A', 'B']);
  assert.deepEqual(parsePinned(k), [{ name: 'My workspace', key: k }]);
  assert.deepEqual(parsePinned('garbage'), []);
});
