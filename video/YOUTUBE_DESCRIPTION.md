# YouTube description (paste everything below the line)

**Title:** PennyHound: refunds for AI agent payments, judged by TapeOut circuits on X Layer

---

x402 proves you paid. PennyHound makes sure you got it.

AI agents now pay for APIs on their own with x402, but once the money moves there's no recourse if the service fails. PennyHound holds every x402 payment in escrow on X Layer. A public TapeOut circuit checks what was promised against what was delivered and returns one bit: 1 pays the seller, 0 refunds the buyer, in the same transaction. Nobody can overrule it, including us.

In this demo, an AI buyer on ClinicCart is about to spend $1,900 on medical gloves. It buys three facts through PennyHound for a cent each. One certificate doesn't match the document the seller sealed, and the duty API crashes. Both are refunded, so the order is stopped. That saves $1,900 for 1 cent.

⏱ Chapters
0:00 The $1,900 order that didn't happen
0:08 The problem with x402
0:23 The research
0:30 How PennyHound works (escrow on X Layer, verdict by TapeOut)
0:55 ClinicCart: three paid checks
1:35 Proof: the circuit running live on X Layer mainnet
1:57 Verify it yourself in the browser
2:06 Second run: all checks pass
2:12 Live on X Layer mainnet

🔗 Try it
Try PennyHound free (testnet): https://www.pennyhound.live (also https://pennyhound.vercel.app)
PennyHound on mainnet: https://pennyhound-mainnet.onrender.com
ClinicCart demo store: https://cliniccart.pxxl.click
Source code: https://github.com/CinnamonfirJ/penny-hound

⛓ On-chain (X Layer mainnet, chain 196)
TapeOut processor: 0x9e2849c04a513fe64db07521cbe52d078d905c0e
Circuit 14: exact document (984 NAND gates)
Circuit 15: value within tolerance (1,566 NAND gates)
ClauseEscrow (native USDC, no owner): 0x0c2a2739Fe03aF5659BA11f630c7e5eF33345CF0
Explorer: https://www.okx.com/web3/explorer/xlayer/address/0x0c2a2739Fe03aF5659BA11f630c7e5eF33345CF0

✅ What PennyHound does
• Escrow per call: every x402 payment waits on X Layer until it's checked
• Every call judged by a TapeOut circuit: 1 pays, 0 refunds, same transaction
• Automatic refunds when an API is down, late or wrong
• Seller bonds: a failure pays a penalty to the buyer
• Public on-chain track record for every API
• No wallet needed: sign up with a name, get an API key
• Checkable receipts and a Verify page that reads X Layer from your browser
• ERC-8183 evaluator for agent jobs

👥 Who it's for
Teams running AI agents that buy data per call, and the small API businesses selling to them (FX, KYC, airtime, supplier data).

💰 Business model
A 1% protocol fee on paid calls only, taken on-chain. Refunded calls pay nothing.

📄 Research
Five Attacks on x402 Agentic Payment Protocol (arXiv:2605.11781): https://arxiv.org/abs/2605.11781
Quantifying Trust: Financial Risk Management for Trustworthy AI Agents (arXiv:2604.03976): https://arxiv.org/abs/2604.03976
ERC-8183 Agentic Commerce: https://eips.ethereum.org/EIPS/eip-8183

Built for the TapeOut × X Layer hackathon with x402, X Layer, TapeOut circuits and native USDC.

#x402 #XLayer #TapeOut #OKX #AIAgents #Web3 #AgentPayments
