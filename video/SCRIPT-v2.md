# PennyHound: 2:55 demo script (ClinicCart, X Layer mainnet)

**The story:** a purchasing agent restocking a pharmacy is about to spend $1,900 on gloves. Before ordering, it buys three one-cent facts from three sellers through PennyHound. One fact is wrong and one seller is down, so the circuit refunds both and the agent blocks the order. A second run with healthy data places it.

**Length.** About 410 words at a calm pace, so about 2:55. If you go long, I trim pauses, not words.

## How to record (same as last time)

- **Audio only.** Quiet room, mic a hand's width away.
- Read one block, then **pause for about 2 seconds** before the next. I cut the screen on those pauses.
- Fluffed a line? Pause, then read the whole block again. I keep the last good take.
- Send me the file (m4a, mp3, wav or ogg).

---

**[H · ClinicCart: order blocked]** *≈ 9 s*
> This purchasing agent was about to spend nineteen hundred dollars on medical gloves. It didn't. Here's why.

**[P · Slide: the problem]** *≈ 15 s*
> AI agents now pay for data on their own. x402 proves the buyer paid. It doesn't prove the seller delivered. A one-cent data call can ruin a nineteen-hundred-dollar order, and at machine speed, nobody is watching.

**[R · Research papers]** *≈ 12 s* (or reuse your recorded research clip)
> This isn't just our idea. A May 2026 paper found five practical attacks on x402, where agents pay and still get nothing. PennyHound closes that gap on-chain, call by call.

**[S · Slide: the solution]** *≈ 15 s*
> PennyHound holds each payment in escrow on X Layer mainnet. Every call it settles, paid or refunded, is decided by a public TapeOut circuit, in the same transaction. The contract has no owner, no pause and no upgrade.

**[C1 · ClinicCart: run the agent]** *≈ 12 s*
> Here's ClinicCart, a demo pharmacy supplier. The cart holds two hundred boxes of nitrile gloves, nineteen hundred dollars. Before checkout, the agent buys three facts.

**[C2 · Three receipt chips appear]** *≈ 25 s*
> The exchange rate arrives on time and inside the quoted band. The circuit returns one, and the seller is paid. The batch certificate comes back as a different document from the one that was sealed, and the seller still signed it as delivered. The circuit compares the hashes, returns zero, and refunds me, plus a penalty from the seller's bond. The duty API goes down mid-call. Zero again, refunded.

**[C3 · Decision panel: ORDER BLOCKED]** *≈ 8 s*
> So the agent blocks the order. Nineteen hundred dollars not spent, for three cents of data.

**[X · Proof: mainnet eval, one bit, owner()]** *≈ 25 s*
> Here's the proof. This is the TapeOut circuit on mainnet, evaluating the same forty-one bytes shown on the receipt. It returns zero. Now I flip one bit, the hash of the delivered certificate, and the same circuit returns one. That bit decides who gets the money. And owner() reverts: there is no one who can overrule it.

**[V · Verify page, mainnet]** *≈ 15 s*
> Don't trust my server. Paste the call ID. This page reads the chain straight from your browser. Refund amount, recipient, seller not paid, bond paid out. All green, on mainnet.

**[B · Slide: business]** *≈ 22 s*
> Our buyers are procurement teams running purchasing agents. We charge fifteen basis points of the order, two dollars eighty-five here, to protect all nineteen hundred. Sellers pay twenty-nine dollars a month for a verified listing and their on-chain record. Twenty teams is about forty-eight hundred dollars a month; two hundred is about forty-two thousand. Bonds and penalties go to buyers, never to us.

**[C4 · ClinicCart: second run, ORDER PLACED]** *≈ 10 s*
> Second run, healthy sellers. All three circuits return one, the sellers are paid, their track records go up, and the order is placed.

**[E · End card]** *≈ 7 s*
> x402 proves payment. PennyHound guards it until delivery.

---

## What each line rests on (so every claim on camera is true)

| Line | Where it's true |
|---|---|
| "Every call it settles … decided by a circuit, in the same transaction" | The gateway settles with `settleBatch`, which calls `eval()` before moving funds (`ClauseEscrow._settle`). Commit 920ac24. |
| "No owner, no pause, no upgrade" | `ClauseEscrow.sol` line 12; no owner function, no proxy. `owner()` reverts because the function doesn't exist. |
| Rate paid, certificate refunded, duty refunded | Mainnet services 6, 7 and 8 (native USDC). Lot `NTR-2611-C` ships a different certificate; `dest=GH` drops the connection. Both are scripted demo sellers and are labelled as such. |
| "plus a penalty from the seller's bond" | **Only if a bond is posted on mainnet** services 7 and 8 before recording. Without a bond, cut "plus a penalty from the seller's bond" and "bond paid out". |
| "One bit flips the verdict" | `eval()` on the TapeOut processor (a read call) with the receipt's 41 bytes, then the same bytes with one bit of the response hash flipped. Not two settled calls. |
| "Track records go up" | `_settle` increments `reputation(serviceId).paid`. |
| $2.85, $4,760 and $41,800 MRR | 15 bps of $1,900; 20 teams × 200 orders × $600 × 0.15% + 40 × $29; 200 teams likewise + 200 × $29. |

## Lines I changed from the plan you pasted, and why

- "The only function that can move money reads its verdict from the circuit" → **"every call it settles … is decided by the circuit."** The contract still has the older pot functions (confirm, finalize), so the first wording isn't true.
- "Remove the circuit and nothing settles" → dropped. Same reason.
- "Two calls one bit apart, both settled on-chain" → **one circuit evaluation, one bit flipped.** Two real calls that differ by exactly one bit can't be produced on demand.
- "Researchers call these paid-but-denied outcomes" → **the wording from the paper we actually cite.**
- "Two hundred gets us fifty thousand" → **about forty-two thousand** ($36,000 fees + $5,800 subscriptions = $41,800).
