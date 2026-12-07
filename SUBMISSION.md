# SUBMISSION: evidence (PRD §13)

Fill these in only with real, verifiable values. **Do not** substitute local results for mainnet evidence.

| Item | Value | How to get it | Status |
|---|---|---|---|
| Processor contract address (X Layer) | `0x9e2849c04a513fe64db07521cbe52d078d905c0e` | `npm run tapeout -- --network xlayer` | ✅ taped out |
| Circuit ID: Template E | 14 | same | ✅ |
| Circuit ID: Template B | 15 | same | ✅ |
| ClauseEscrow address (X Layer 196) | `0x0c2a2739Fe03aF5659BA11f630c7e5eF33345CF0` | `deployments/xlayer.json` | ✅ |
| `tape://` name | — | DeWEB publish of `packages/web/dist` | pending |
| App URLs | testnet (free credit): https://www.pennyhound.live (also https://pennyhound.vercel.app) · mainnet (real USDC): https://pennyhound-mainnet.onrender.com | Vercel / Render | ✅ |
| Features used | TapeOut circuit adjudication (TAP-02 netlists), X Layer, DeWEB/TapeKit-ready static site | — | — |

## Live on X Layer mainnet (chain 196), Dec 7, 2026

Disputes are judged by TapeOut's processor on X Layer mainnet: both TAP-02 circuits were taped out on it, and all 10,008 reference vectors return the same verdict from it (`verify-processor.cjs`: 0 mismatches, 0 errors). The token is Circle's native USDC ([`0xB6CE…3061`](https://www.okx.com/web3/explorer/xlayer/address/0xB6CEceAB302E2E4948951eE7843FC24E92933061)). Every call is settled through `settleBatch`, which calls the circuit's `eval()` and pays or refunds in the same transaction.

| Item | Value |
|---|---|
| Mainnet app (real USDC; receipts and Verify read mainnet) | https://pennyhound-mainnet.onrender.com |
| Testnet app (free test credit, for trying everything) | https://www.pennyhound.live (also https://pennyhound.vercel.app) |
| ClauseEscrow (USDC, 1% fee, 120 s dispute window) | [0x0c2a2739…5CF0](https://www.okx.com/web3/explorer/xlayer/address/0x0c2a2739Fe03aF5659BA11f630c7e5eF33345CF0) |
| TapeOut processor | [0x9e2849c0…5c0e](https://www.okx.com/web3/explorer/xlayer/address/0x9e2849c04a513fe64db07521cbe52d078d905c0e) |
| Circuit 14 = Template E (984 gates), tape-out tx | [0xbf4c73e7…7152](https://www.okx.com/web3/explorer/xlayer/tx/0xbf4c73e79f645bc404935586d43fff290fa36ac142f93de6a188c45d66327152) |
| Circuit 15 = Template B (1,566 gates), tape-out tx | [0x1343f2b5…b2ef](https://www.okx.com/web3/explorer/xlayer/tx/0x1343f2b54beb91904158ced602811dd2323cb8bc4fb8a3f0a162fa45d022b2ef) |
| Services (native USDC) | 5 = FX sealed (circuit 14), 6 = FX live (circuit 15), 7 = batch certificate (circuit 14), 8 = landed cost (circuit 15). Earlier ids 1–4 used a bridged token and are kept in `deployments/xlayer.json` under `previous` |
| ERC-8183 job escrow / evaluator | [0x19a61547…0915](https://www.okx.com/web3/explorer/xlayer/address/0x19a61547C6Cd4A3b8836c922922d91130AB40915) / [0x06483382…A32E](https://www.okx.com/web3/explorer/xlayer/address/0x064833828463a28742b34748069cb948e3cbA32E) |
| Measured `eval` gas on TapeOut | Template E ~2.41M, Template B ~3.74M |
| Payment tx / refund tx | pending: the demo wallet needs USDC first |

## Live on X Layer testnet (chain 1952), Dec 6, 2026

Everything here is real and on the public testnet explorer. The token is cdUSD, a test stablecoin, so no real funds moved. Disputes are judged by Clause's `Tap02Processor`, which runs the same TAP-02 circuit bytes; it is not TapeOut's processor yet.

| Item | Value |
|---|---|
| ClauseEscrow | [0xe866e7d8Db7a3D5f05709FC9d1eb708fdD15e6F7](https://www.okx.com/web3/explorer/xlayer-test/address/0xe866e7d8Db7a3D5f05709FC9d1eb708fdD15e6F7) |
| Tap02Processor (circuit 1 = Template E, circuit 2 = Template B) | [0x302AbCe08cB9231661067Ec343d414440Ea33729](https://www.okx.com/web3/explorer/xlayer-test/address/0x302AbCe08cB9231661067Ec343d414440Ea33729) |
| Payment tx (call delivered, seller paid) | [0xc8fbec1d…63c9](https://www.okx.com/web3/explorer/xlayer-test/tx/0xc8fbec1d865011f210b749e7714e2d144cd4410ce8aa7f1c83521ba28fcf63c9) |
| Refund tx (seller down, zero human action, bond slashed to buyer) | [0x64e7724a…f2b1](https://www.okx.com/web3/explorer/xlayer-test/tx/0x64e7724a2b66c0ce63c8005f0c3358097b79ba2abf12b6302717fd090a95f2b1) |
| Refund tx (wrong data, circuit verdict 0 on-chain) | [0x8a193c91…9787](https://www.okx.com/web3/explorer/xlayer-test/tx/0x8a193c9155ea1e29554ce756e05db3c6ba78a91eaee514b699cf3a6cb1399787) |
| ERC-8183 job escrow / evaluator | [0x82469c0D…6352](https://www.okx.com/web3/explorer/xlayer-test/address/0x82469c0DDf84d548560E2d3e06169F719bCa6352) / [0x891AcA90…752B](https://www.okx.com/web3/explorer/xlayer-test/address/0x891AcA90C7d749bb957f777EE88AC0c1F22D752B), two jobs run: [docs/ERC-8183.md](docs/ERC-8183.md) |

Demo script for this deployment: [docs/TESTNET_DEMO.md](docs/TESTNET_DEMO.md).

## Rubric → evidence

| Rubric item | Evidence | Status |
|---|---|---|
| Refund tx (seller killed, zero human action) | explorer link | pending deployment. Locally verified: Verify page shows `PotOpened → Refunded → Resolved(gateway-failed)` |
| Payment tx | explorer link | pending deployment |
| TapeOut compatibility | 256/256 live outputs of X Layer TapeOut circuit 1 reproduced by Clause's evaluator and by `Tap02Processor` (`packages/core/fixtures/`); dry-run `tapeout` of Template E accepted up to the transistor burn (needs 984) | ✅ verified read-only |
| Measured gas | `Tap02Processor.eval`: Template E 278,293, Template B 385,811 (incl. 21k base) on Hardhat. Local pot flow: open 164,593, signed-failure refund 56,441. Live TapeOut eval gas not measured (TAP-02 reports ~2,317 gas/gate) | partial |
| Tests | see `docs/TEST_RESULTS.md` | ✅ |
| Live links | https://www.pennyhound.live (also https://pennyhound.vercel.app) (testnet) · https://pennyhound-mainnet.onrender.com (mainnet) · https://cliniccart.pxxl.click · video https://youtu.be/IHkISnZFbRI | ✅ |

## Description

The full submission write-up is in [docs/HACKATHON.md](docs/HACKATHON.md). It covers the product, the circuits and processor, access links, the TapeOut features used, target users and how we reach them, the revenue model, why users pay and keep using it, what was added during the event, and the research.
