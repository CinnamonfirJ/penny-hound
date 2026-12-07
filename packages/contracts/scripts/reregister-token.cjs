/**
 * Re-register every service of a deployment with a different payment token, on the same escrow. The token is a
 * per-service field (the escrow is token-agnostic), so this is all a token switch needs. Each new service copies
 * processor, circuit, payee, signer, gateway, price and grace from the service it replaces. The old token and
 * service ids are kept under `previous` in the deployment file.
 *
 *   NEW_TOKEN=0x… npx hardhat run scripts/reregister-token.cjs --network xlayer
 *
 * Spends gas from DEPLOYER_PRIVATE_KEY (registerService is permissionless). Mainnet: confirm before running.
 */
const fs = require('fs');
const path = require('path');
const hre = require('hardhat');
const { ethers } = hre;

async function main() {
  const file = process.env.DEPLOYMENT_OUT ? path.resolve(process.env.DEPLOYMENT_OUT) : path.join(__dirname, '..', 'deployments', `${hre.network.name}.json`);
  const dep = JSON.parse(fs.readFileSync(file, 'utf8'));
  const newToken = ethers.getAddress(process.env.NEW_TOKEN || '');
  const [signer] = await ethers.getSigners();
  const escrow = await ethers.getContractAt('ClauseEscrow', dep.escrow, signer);
  const erc20 = await ethers.getContractAt(['function symbol() view returns (string)', 'function decimals() view returns (uint8)'], newToken, signer);
  console.log(`${hre.network.name} escrow ${dep.escrow} · new token ${newToken} (${await erc20.symbol()}, ${await erc20.decimals()} decimals)`);
  if (ethers.getAddress(dep.token) === newToken) throw new Error('deployment already uses this token');

  dep.previous = dep.previous || { token: dep.token, services: JSON.parse(JSON.stringify(dep.services)) };
  const next = {};
  for (const [key, s] of Object.entries(dep.services)) {
    const old = await escrow.getService(s.id);
    if (ethers.getAddress(old.token) === newToken) {
      next[key] = s;
      console.log(`${key}: service ${s.id} already uses the new token`);
      continue;
    }
    const tx = await escrow.registerService(old.processor, old.circuitId, old.payee, old.signer, old.gateway, newToken, old.price, old.grace);
    const rc = await tx.wait();
    const ev = rc.logs.map((l) => { try { return escrow.interface.parseLog(l); } catch { return null; } }).find((l) => l && l.name === 'ServiceRegistered');
    const id = ev.args.serviceId.toString();
    next[key] = { id, template: s.template, registerTx: tx.hash };
    console.log(`${key}: service ${s.id} → ${id} (circuit ${old.circuitId}) tx ${tx.hash}`);
    dep.services = { ...dep.services, [key]: next[key] };
    fs.writeFileSync(file, JSON.stringify(dep, null, 2));
  }
  dep.token = newToken;
  fs.writeFileSync(file, JSON.stringify(dep, null, 2));
  console.log(`wrote ${file}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
