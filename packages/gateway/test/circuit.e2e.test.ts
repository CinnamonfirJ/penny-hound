/**
 * Circuit flow end to end: every call settles through ClauseEscrow.settleBatch, so the on-chain circuit decides
 * every outcome (paid and refunded alike) in one transaction. No pot, no confirm, no dispute window, no timer.
 */
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { Contract, JsonRpcProvider, Wallet } from 'ethers';
import { CLAUSE_ESCROW_ABI, ClauseClient, clauseDomain, signCallAction, type ClauseFetchResult } from '@clause/core';
import { loadConfig, REPO_ROOT } from '../src/config.ts';
import { createContext, type AppContext } from '../src/bootstrap.ts';
import { createApp } from '../src/app.ts';
import { RateFeed } from '../src/demo-seller/rates.ts';

const CONTRACTS = join(REPO_ROOT, 'packages/contracts');
const RPC_PORT = 47000 + Math.floor(Math.random() * 1000);
const RPC = `http://127.0.0.1:${RPC_PORT}`;
const DEPLOYMENT = join(mkdtempSync(join(tmpdir(), 'clause-e2e-')), 'deployment.json');
const KEYS = {
  gateway: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
  seller: '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6',
  funder: '0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba',
};
const STATUS = { paid: 1n, refunded: 2n, open: 4n, claimed: 5n };

let node: ChildProcess;
let ctx: AppContext;
let server: Server;
let base: string;
let escrow: Contract;
let provider: JsonRpcProvider;

// This suite funds more throwaway agents per minute than the public faucet limit allows.
process.env.DEMO_FUND_PER_MINUTE ??= '100';

// `npx` is `npx.cmd` on Windows, which Node can only start through a shell.
const SHELL = process.platform === 'win32';

function killTree(c: ChildProcess | undefined) {
  if (!c || c.exitCode !== null || !c.pid) return;
  if (SHELL) spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
  else c.kill('SIGTERM');
}

function exec(cmd: string, args: string[], env: Record<string, string>) {
  return new Promise<void>((res, rej) => {
    const c = spawn(cmd, args, { cwd: CONTRACTS, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], shell: SHELL });
    let out = '';
    c.stdout!.on('data', (d) => (out += d));
    c.stderr!.on('data', (d) => (out += d));
    c.on('exit', (code) => (code === 0 ? res() : rej(new Error(`${cmd} ${args.join(' ')} → ${code}\n${out}`))));
  });
}

async function api(path: string, json?: unknown) {
  const res = await fetch(base + path, {
    method: json !== undefined ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });
  return { status: res.status, json: (await res.json().catch(() => null)) as any };
}

async function funded(session: string, decide: 'auto' | 'silent' = 'auto') {
  const wallet = Wallet.createRandom();
  const f = await api('/demo/fund', { address: wallet.address });
  assert.equal(f.status, 200, JSON.stringify(f.json));
  const client = new ClauseClient({ signer: wallet, maxPrice: 1_000_000n, decide, extraHeaders: { 'X-Clause-Demo-Session': session } });
  return { wallet, client };
}

const live = () => ctx.demoServiceIds.fxLive!;
const sealed = () => ctx.demoServiceIds.fxSealed!;
const status = (r: ClauseFetchResult) => escrow.callStatus(r.payment!.callId) as Promise<bigint>;
const fault = (session: string, f: string) => api('/demo/seller/fault', { session, fault: f });

describe('circuit flow e2e (hardhat + ClauseEscrow + NetlistProcessor + gateway + seller)', () => {
  before(async () => {
    node = spawn('npx', ['hardhat', 'node', '--port', String(RPC_PORT)], { cwd: CONTRACTS, stdio: ['ignore', 'pipe', 'pipe'], shell: SHELL });
    await new Promise<void>((res, rej) => {
      const t = setTimeout(() => rej(new Error('hardhat node did not start')), 60_000);
      node.stdout!.on('data', (d) => /Started HTTP/.test(String(d)) && (clearTimeout(t), res()));
      node.on('exit', (c) => rej(new Error(`hardhat node exited ${c}`)));
    });
    await exec('npx', ['hardhat', 'run', 'scripts/deploy.cjs', '--network', 'localhost'], { LOCAL_RPC_URL: RPC, DEPLOYMENT_OUT: DEPLOYMENT, DISPUTE_WINDOW: '60' });
    await exec('npx', ['hardhat', 'run', 'scripts/register-services.cjs', '--network', 'localhost'], { LOCAL_RPC_URL: RPC, DEPLOYMENT_OUT: DEPLOYMENT });

    const sellerPort = 46000 + Math.floor(Math.random() * 900);
    const cfg = loadConfig({
      DEPLOYMENT_FILE: DEPLOYMENT,
      RPC_URL: RPC,
      GATEWAY_PRIVATE_KEY: KEYS.gateway,
      SELLER_PRIVATE_KEY: KEYS.seller,
      DEMO_FUNDER_PRIVATE_KEY: KEYS.funder,
      DB_PATH: ':memory:',
      DEMO_SELLER_PORT: String(sellerPort),
      DEMO_SELLER_ADMIN_PORT: String(sellerPort + 1),
      CRANK_INTERVAL_MS: '100000',
      DEMO_SLA_SECONDS: '3',
      SETTLEMENT_FLOW: 'circuit',
    } as any);
    cfg.dbPath = ':memory:';
    const feed = RateFeed.fixed({ USD: 1, NGN: 1358.94, EUR: 0.9214, GBP: 0.7881, JPY: 161.16, GHS: 15.42, KES: 129.3 });
    ctx = await createContext(cfg, process.env.E2E_LOG ? console.log : () => {}, { feed });
    if (ctx.seller) (ctx.seller.o as any).lateMs = 9_000; // past SLA 3 s + grace 5 s
    server = createApp(ctx).listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    ctx.cfg.publicUrl = base;
    provider = new JsonRpcProvider(RPC);
    escrow = new Contract(cfg.escrowAddress, CLAUSE_ESCROW_ABI as unknown as string[], provider);
  });

  after(async () => {
    server?.close();
    await ctx?.close();
    killTree(node);
  });

  test('402 offers circuit settlement', async () => {
    const r = await fetch(`${base}/v1/call/${live()}?pair=USDNGN`);
    assert.equal(r.status, 402);
    const body: any = await r.json();
    assert.equal(body.accepts[0].extra.settlement, 'circuit');
    assert.equal((await api('/v1/config')).json.settlementFlow, 'circuit');
  });

  test('good data → the circuit returns 1 → seller paid, in one transaction', async () => {
    const { wallet, client } = await funded('good');
    const token = ctx.cfg.token.address;
    const r = await client.fetch(`${base}/v1/call/${live()}?pair=USDNGN`);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.payment!.pot, 'paid');
    assert.equal(r.payment!.resolution, 'circuit-paid');
    assert.equal(r.decision, undefined, 'no buyer action needed');
    assert.equal(await status(r), STATUS.paid);
    assert.equal(await escrow.balanceOf(wallet.address, token), 1_000_000n - 10_000n);
    const receipt = (await api(`/v1/receipts/${r.payment!.callId}`)).json;
    assert.equal(receipt.pot.circuitVerdict, 1);
    assert.equal(receipt.verdict, 1);
    assert.equal(receipt.pot.flow, 'circuit');
    assert.match(receipt.pot.resolve.hash, /^0x[0-9a-f]{64}$/);
    // the bytes the receipt shows are the bytes the chain evaluated
    const onchain = await escrow.previewVerdict(live(), receipt.input.hex);
    assert.equal(Number(onchain), 1);
  });

  test('wrong data, signed by the seller as a success → the circuit returns 0 → refund + bond slash', async () => {
    const session = 'drift';
    const { wallet, client } = await funded(session);
    await fault(session, 'drift');
    const r = await client.fetch(`${base}/v1/call/${live()}?pair=USDNGN`);
    assert.equal(r.payment!.resolution, 'circuit-refunded', JSON.stringify(r.payment));
    assert.equal(await status(r), STATUS.refunded);
    assert.equal(await escrow.balanceOf(wallet.address, ctx.cfg.token.address), 1_000_000n + 10_000n, 'refund + the price again from the bond');
    const receipt = (await api(`/v1/receipts/${r.payment!.callId}`)).json;
    assert.equal(receipt.attestation.statusOK, true, 'the seller claimed success');
    assert.equal(receipt.pot.circuitVerdict, 0);
  });

  test('sealed quote, different bytes → the circuit returns 0 → refund', async () => {
    const session = 'tamper';
    const { client } = await funded(session);
    await fault(session, 'tamper');
    const r = await client.fetch(`${base}/v1/call/${sealed()}?pair=EURUSD`);
    assert.equal(r.payment!.resolution, 'circuit-refunded', JSON.stringify(r.payment));
    assert.equal(await status(r), STATUS.refunded);
  });

  test('the API is down → the gateway attests no delivery → the circuit returns 0 → refund', async () => {
    const session = 'dead';
    const { client } = await funded(session);
    await fault(session, 'kill');
    const r = await client.fetch(`${base}/v1/call/${sealed()}?pair=EURUSD`);
    assert.equal(r.status, 502);
    assert.equal(r.payment!.resolution, 'circuit-refunded');
    assert.equal(await status(r), STATUS.refunded);
    const receipt = (await api(`/v1/receipts/${r.payment!.callId}`)).json;
    assert.equal(receipt.attestation.statusOK, false);
    assert.equal(receipt.pot.circuitVerdict, 0);
  });

  test('two inputs one bit apart → opposite verdicts on-chain', async () => {
    const { client } = await funded('bits');
    const r = await client.fetch(`${base}/v1/call/${sealed()}?pair=EURUSD`);
    const hex: string = (await api(`/v1/receipts/${r.payment!.callId}`)).json.input.hex;
    const bytes = Buffer.from(hex.slice(2), 'hex');
    bytes[0] ^= 1; // one bit of the delivered response hash
    assert.equal(Number(await escrow.previewVerdict(sealed(), hex)), 1);
    assert.equal(Number(await escrow.previewVerdict(sealed(), '0x' + bytes.toString('hex'))), 0);
  });

  // ClinicCart procurement sellers: scripted misbehaviour that needs no fault switch (so it also runs on mainnet).
  const cert = () => ctx.demoServiceIds.batchCert!;
  const duty = () => ctx.demoServiceIds.landedCost!;

  test('batch certificate, genuine lot → the sealed document arrives → paid', async () => {
    const { client } = await funded('cert-ok');
    const r = await client.fetch(`${base}/v1/call/${cert()}?lot=NTR-2611-A`);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.payment!.resolution, 'circuit-paid');
    assert.match(r.text, /ASTM D6319-19/);
  });

  test('batch certificate, counterfeit lot → shipped certificate differs → circuit 0 → refund + slash', async () => {
    const { wallet, client } = await funded('cert-fake');
    const r = await client.fetch(`${base}/v1/call/${cert()}?lot=NTR-2611-C`);
    assert.equal(r.payment!.resolution, 'circuit-refunded', JSON.stringify(r.payment));
    assert.equal(await status(r), STATUS.refunded);
    assert.equal(await escrow.balanceOf(wallet.address, ctx.cfg.token.address), 1_000_000n + 10_000n);
  });

  test('landed cost to NG → within the band → paid', async () => {
    const { client } = await funded('duty-ok');
    const r = await client.fetch(`${base}/v1/call/${duty()}?hs=4015.19&origin=MY&dest=NG&value=1900`);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.payment!.resolution, 'circuit-paid');
    assert.equal(JSON.parse(r.text).currency, 'NGN');
  });

  test('landed cost to GH → tariff engine drops the call → circuit 0 → refund', async () => {
    const { client } = await funded('duty-down');
    const r = await client.fetch(`${base}/v1/call/${duty()}?hs=4015.19&origin=MY&dest=GH&value=1900`);
    assert.equal(r.status, 502);
    assert.equal(r.payment!.resolution, 'circuit-refunded');
    assert.equal(await status(r), STATUS.refunded);
  });
});
