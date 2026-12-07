# PennyHound: TapeOut × X Layer hackathon submission

## Project description

PennyHound adds the missing guarantee to agent payments: delivery. x402 lets an AI agent pay per API call, but once the money moves there's no recourse if the service fails. Research on x402 shows agents can pay and still get nothing ([Five Attacks on x402](https://arxiv.org/abs/2605.11781)). PennyHound closes that gap. It works like this:

- **Escrow per call.** Every x402 payment is held in an escrow contract on X Layer, in native USDC, until the call is checked.
- **Every call judged by a TapeOut circuit.** The escrow passes 41 signed bytes (what was promised, what was delivered, and when) to a TapeOut circuit on X Layer mainnet. Circuit #14 checks that a document is exactly the one the seller sealed. Circuit #15 checks that a value is within tolerance. The circuit returns one bit: 1 pays the seller, 0 refunds the buyer, in the same transaction. The escrow has no owner and no admin key, so nobody can overrule the verdict, including us.
- **Automatic refunds.** If the API is down, late or returns the wrong data, the buyer is refunded with no clicks and no support ticket.
- **Seller bonds.** Sellers stake a bond, and each failure pays a penalty out of it to the buyer. Failing costs the seller, not the buyer.
- **Public track record.** Each API's bond and its paid, refunded, disputes-won, disputes-lost and slashed totals are on-chain, so agents can choose whom to trust.
- **No wallet needed.** Developers sign up with just a name and get an API key; PennyHound holds the wallet for them. Wallet users sign one message (no gas) and get a dog-breed name.
- **Checkable receipts.** Every call gets a receipt that links each step to its X Layer transaction and shows the 41 bytes the circuit judged. A verify page reads the chain directly from the browser, so nobody has to trust our server.
- **ERC-8183 evaluator.** PennyHound also judges [ERC-8183](https://eips.ethereum.org/EIPS/eip-8183) agent jobs: the circuit decides whether the provider is paid, and a provider who fails loses part of their bond.

Built with x402, X Layer, TapeOut circuits (TAP-02 format) and native USDC. Live on X Layer mainnet.

## Circuits (processor contract and circuit IDs)

| Item | Value |
|---|---|
| Network | X Layer mainnet, chain 196 |
| TapeOut processor | [`0x9e2849c04a513fe64db07521cbe52d078d905c0e`](https://www.okx.com/web3/explorer/xlayer/address/0x9e2849c04a513fe64db07521cbe52d078d905c0e) |
| Circuit **14**: Template E, exact document (984 NAND gates) | tape-out tx [`0xbf4c73e7…7152`](https://www.okx.com/web3/explorer/xlayer/tx/0xbf4c73e79f645bc404935586d43fff290fa36ac142f93de6a188c45d66327152) |
| Circuit **15**: Template B, value within tolerance (1,566 NAND gates) | tape-out tx [`0x1343f2b5…b2ef`](https://www.okx.com/web3/explorer/xlayer/tx/0x1343f2b54beb91904158ced602811dd2323cb8bc4fb8a3f0a162fa45d022b2ef) |
| ClauseEscrow (native USDC, 1% fee, no owner) | [`0x0c2a2739Fe03aF5659BA11f630c7e5eF33345CF0`](https://www.okx.com/web3/explorer/xlayer/address/0x0c2a2739Fe03aF5659BA11f630c7e5eF33345CF0) |
| Token: native USDC (Circle) | [`0xB6CEceAB302E2E4948951eE7843FC24E92933061`](https://www.okx.com/web3/explorer/xlayer/address/0xB6CEceAB302E2E4948951eE7843FC24E92933061) |
| Registered services | 5 FX sealed (circuit 14), 6 FX live (circuit 15), 7 batch certificate (circuit 14), 8 landed cost (circuit 15) |
| ERC-8183 job escrow / evaluator | [`0x19a61547…0915`](https://www.okx.com/web3/explorer/xlayer/address/0x19a61547C6Cd4A3b8836c922922d91130AB40915) / [`0x06483382…A32E`](https://www.okx.com/web3/explorer/xlayer/address/0x064833828463a28742b34748069cb948e3cbA32E) |
| Cross-check | all 10,008 reference vectors return the same verdict from the TapeOut processor as from our reference model (0 mismatches): `packages/contracts/scripts/verify-processor.cjs` |
| Measured `eval` gas | circuit 14 ≈ 2.41M, circuit 15 ≈ 3.74M (≈ $0.0001 in OKB at 0.02 gwei) |

## Access links

| What | Link |
|---|---|
| PennyHound app: try it free (X Layer testnet, free test credit) | https://www.pennyhound.live (also https://pennyhound.vercel.app) |
| PennyHound app: mainnet (real USDC; check and verify mainnet calls) | https://pennyhound-mainnet.onrender.com |
| ClinicCart, a medical-supply store that checks factory-direct orders through PennyHound | https://cliniccart.pxxl.click |
| Source code | https://github.com/CinnamonfirJ/penny-hound |
| Demo video | https://youtu.be/IHkISnZFbRI |

## TapeOut ecosystem features used

- **TapeOut circuits on X Layer:** two TAP-02 NAND netlists taped out on the TapeOut processor (circuits 14 and 15).
- **`eval()` in the settlement path:** `ClauseEscrow.settleBatch` calls `processor.eval(circuitId, input)` for every call and routes the money by the returned bit.
- **On-chain data on X Layer:** escrow pots, seller bonds and reputation counters are read straight from X Layer by the Verify page, the receipts and the Provably Refundable badge.
- **Public replay:** anyone can call `eval()` on the same 41 bytes (a free read call) and get the same verdict. The rule tester and Verify page do this in the browser.
- **DeWEB-ready site:** the website is a static build with relative paths and hash routing, ready to publish on X Layer DeWEB (not yet published).

## Product, users and how to reach them

**Product.** A trust layer for x402 payments. It is an escrow plus a circuit verdict for every paid API call, with a website, an API gateway, receipts and a verify page.

**Target users.**
- **Buyers:** teams running AI agents that buy data or actions per call, such as procurement assistants, trading and research agents, and coding agents.
- **Sellers:** small API businesses selling to agents, such as FX and financial data, KYC and identity, airtime and telecom, and supplier data like certificates and import duties. We built with Nigerian and African developer businesses in mind.

**How we reach them (plan).**
- List PennyHound-protected APIs in x402 directories and marketplaces, with the Provably Refundable badge as the hook.
- Ship an MCP server so agent frameworks can buy through PennyHound with no code change. ClinicCart already exposes one with `search_products`, `get_product`, `check_order` and `place_order`.
- Run pilots with procurement teams buying from factory-direct suppliers, which is the ClinicCart use case.
- Do developer outreach in African API communities, where many sellers are small and need a way to be trusted by agents they have never met.

## Revenue model

- **Implemented:** a 1% protocol fee on *paid* calls only, taken on-chain by the escrow (`feeBps = 100`, fixed per deployment). Refunded calls pay no fee.
- **Proposed (no billing built yet):** paid "Provably Refundable" listings and higher placement for sellers with strong on-chain records, plus a hosted gateway plan for teams that don't want to run their own.

## Why users pay and keep using it

- **Buyers** pay nothing extra, and every failed call is refunded automatically. A single bad 1-cent answer can wreck a large order, as in the ClinicCart demo, where it is a $1,900 order. Once an agent's spend runs through PennyHound, switching back means accepting silent losses again.
- **Sellers** pay 1% only when they deliver. In return they get the badge and a public track record that agents can check before buying, so they get the traffic of an agent ecosystem that would otherwise not trust an unknown API. A good record builds up over time and only stays useful if they keep selling through PennyHound.

## What was added during the event

PennyHound started on Nov 25, 2026 as the "Clause" MVP. That MVP had an escrow, a gateway, a demo seller and five screens, and it ran without TapeOut. Everything below was added afterwards, during the hackathon (see `git log`):

| Date | Added |
|---|---|
| Dec 2–6 | TAP-02 netlists (Templates E and B), TAP-02 exporter and evaluator, live TapeOut cross-check (256/256 outputs) |
| Dec 6 | Seller bonds and slashing, on-chain reputation, ERC-8183 job escrow with PennyHound as the evaluator, the PennyHound product website (wallet-free accounts, receipts, Verify page, rule tester, seller console, badge), X Layer testnet deployment with real payment and refund transactions |
| Dec 7 | Both circuits taped out on X Layer mainnet (14, 15); ClauseEscrow and ERC-8183 contracts on mainnet; every call settled through `eval()` (`settleBatch`); native USDC services 5–8; the ClinicCart procurement store and its MCP server; hosted mainnet and testnet gateways; MetaMask-style address copy and dog-breed names for wallet sign-ups |

## Research behind it

- Five Attacks on x402 Agentic Payment Protocol (arXiv:2605.11781, May 2026): https://arxiv.org/abs/2605.11781. It shows five practical attacks, including "paid-but-denied" outcomes where the agent pays and gets nothing.
- Quantifying Trust: Financial Risk Management for Trustworthy AI Agents (arXiv:2604.03976): https://arxiv.org/abs/2604.03976. It argues for predefined, contractually enforceable compensation when execution fails, which is what seller bonds provide.
- ERC-8183: Agentic Commerce: https://eips.ethereum.org/EIPS/eip-8183

## Known limitations

- The gateway is trusted for `statusOK` and, within ±3 s of the seller's signed send time, for arrival. It can force a refund but cannot take funds.
- On mainnet, the services are registered and the circuits are live. The recorded payment and refund transactions are on testnet ([SUBMISSION.md](../SUBMISSION.md)).
- No independent security audit yet.
