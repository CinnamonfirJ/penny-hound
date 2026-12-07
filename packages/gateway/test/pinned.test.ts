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
