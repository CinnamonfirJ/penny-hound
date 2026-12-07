# PennyHound: 2:25 demo script (ClinicCart, X Layer mainnet)

About 325 words. At a relaxed, conversational pace that's about 2:10 of speech, and about 2:25 with short pauses. That leaves 5 seconds of room under 2:30.

**How to read it:** talk to one person, not to a room. Contractions are fine, and so is a small "um". Leave about one second between blocks; I cut on those pauses. If you fluff a line, pause and say the whole block again.

---

**[H · ClinicCart: order stopped]** *≈ 9 s*
> Hey everyone, this is PennyHound. This AI buyer was about to spend nineteen hundred dollars on medical gloves. It didn't, and I'll show you why.

**[P · Slide: the problem]** *≈ 15 s*
> So, AI agents pay for things on their own now, with x402. And x402 proves you paid. It never proves you got what you paid for. So one bad one-cent answer can wreck a nineteen-hundred-dollar order, and nobody's watching.

**[R · Research papers]** *≈ 6 s*
> And this is real. A May 2026 paper found five ways agents pay and still get nothing.

**[S · Slide: how it works, TapeOut + X Layer]** *≈ 22 s*
> Here's what PennyHound does. Every payment waits in escrow on X Layer until the data is checked. And the check isn't our server. It's a TapeOut circuit, live on X Layer, that anyone can run. It compares what was promised with what was delivered and returns one bit. One pays the seller. Zero refunds the buyer. Same transaction.

**[C1 · ClinicCart: the order]** *≈ 11 s*
> Okay, let's see it. This is ClinicCart, a medical supplier. An AI assistant is ordering two hundred boxes of gloves, nineteen hundred dollars. First, ClinicCart buys three facts through PennyHound, a cent each.

**[C2 · The three checks]** *≈ 18 s*
> The exchange rate comes back on time and in range. The circuit says one, so the seller's paid. The batch certificate is signed as delivered, but it's not the document the seller sealed. Zero. Refunded. Then the duty API crashes mid-call. Zero again. Refunded.

**[C3 · Order stopped]** *≈ 5 s*
> So the order's stopped. Nineteen hundred dollars saved, for one cent.

**[X · Proof: eval on mainnet, one bit, owner()]** *≈ 20 s*
> But don't take my word for it. This is that circuit running live on mainnet, on the exact bytes from the receipt. Zero. Now I flip one bit, the certificate's fingerprint, and it's one. That bit decides who gets paid. And if I ask the contract for its owner? It fails. There isn't one.

**[V · Verify page]** *≈ 8 s*
> Or check it yourself. Paste a call ID, and your browser reads X Layer directly, not our server. All green.

**[C4 · Second run: order confirmed]** *≈ 6 s*
> Second run, healthy sellers. Three ones, sellers paid, track records up, order placed.

**[N · What's next]** *≈ 5 s*
> PennyHound is live on X Layer mainnet today. Next up, pilots with procurement teams.

**[E · End card]** *≈ 4 s*
> x402 proves you paid. PennyHound makes sure you got it.

**Total ≈ 2:09 of speech + ≈ 12 s of pauses ≈ 2:21–2:27.**

---

## Where TapeOut and X Layer come in (said in S, X, V and N)

| Piece | What it does in PennyHound | Line that says it |
|---|---|---|
| **TapeOut** | Every call PennyHound settles is decided by `eval()` on a TapeOut circuit (14 for sealed documents, 15 for values within a tolerance). The verdict bit decides paid or refunded. | S: "It's a TapeOut circuit… returns one bit." X: the live eval and the one-bit flip. |
| **X Layer** | The escrow, the native USDC, the TapeOut processor and the circuits all live on X Layer mainnet. Checking and paying happen in one X Layer transaction (`settleBatch` → `eval` → pay or refund). | S: "waits in escrow on X Layer… Same transaction." V: "reads X Layer directly". N. |

## What each line rests on

| Line | Why it's true |
|---|---|
| "a cent each", "for one cent" | Price 10000 base units = $0.01 per call. The rate call is paid; the other two are refunded. That leaves 1 cent spent, not counting the gateway's gas. |
| "anyone can run" | `eval()` on the TapeOut processor `0x9e28…905c0e` is a public read call. |
| "Same transaction" | `ClauseEscrow.settleBatch` calls `eval()` before it moves funds (commit 920ac24). |
| "There isn't one" | The contract has no `owner()` function, so the call reverts. |
| "live on X Layer mainnet today" | Services 5–8, native USDC (commit 105a37b). **This becomes true once Render is redeployed and the mainnet run is recorded.** |
| Certificate and duty faults | They're scripted in the demo sellers: lot NTR-2611-C, and delivery to Ghana. |

## What I changed from your draft

- **Removed the business slide.** That's 22 seconds saved.
- **Named TapeOut and X Layer** where your draft said "a public rule", in S, X, V and N.
- **"The cost: three cents" became "for one cent".** Two of the three cents are refunded, so the true cost is one cent.
- **Dropped "plus a penalty from the seller's deposit" and "deposit paid out".** No bonds are posted on mainnet services 7 and 8. If you post bonds before recording, add "plus a penalty from the seller's bond" after "Refunded" in C2. That adds about 2 seconds.
- **Made it conversational:** "So", "Okay, let's see it", "But don't take my word for it", and shorter sentences.

## Footage notes

- **C1 to C4:** either the ClinicCart checkout on the website, or the purchasing assistant using ClinicCart's MCP server in Claude Desktop. The MCP version matches "An AI assistant is ordering" more closely.
- **Before recording:**
  1. Redeploy the mainnet Render service.
  2. Fund the buyer's PennyHound account with native USDC.
  3. Point ClinicCart at mainnet.
