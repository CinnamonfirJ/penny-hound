/**
 * Register the ClinicCart procurement services (batch certificate = Template E, landed cost = Template B) on an
 * existing deployment, with the same processor, signer, gateway, token, price and grace as its FX services, and
 * record their IDs in deployments/<network>.json. Skips a service that is already recorded.
 *
 *   npx hardhat run scripts/register-services.cjs --network xlayerTestnet
 *   BOND_AMOUNT=<base units> …   also post a seller bond on each new service (the deployer must hold the token;
 *                                with the test token it is minted)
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
  const [signer] = await ethers.getSigners();
  const escrow = await ethers.getContractAt('ClauseEscrow', dep.escrow, signer);
  const ref = await escrow.getService(dep.services.fxLive.id);
  console.log(`${hre.network.name} escrow ${dep.escrow} · copying service ${dep.services.fxLive.id} (price ${ref.price}, grace ${ref.grace})`);

  const want = { batchCert: { template: 'E', circuit: dep.circuits.E }, landedCost: { template: 'B', circuit: dep.circuits.B } };
  const created = [];
  for (const [key, w] of Object.entries(want)) {
    if (dep.services[key]) {
      console.log(`${key}: already service ${dep.services[key].id}`);
      continue;
    }
    const tx = await escrow.registerService(ref.processor, w.circuit, ref.payee, ref.signer, ref.gateway, ref.token, ref.price, ref.grace);
    const rc = await tx.wait();
    const ev = rc.logs.map((l) => { try { return escrow.interface.parseLog(l); } catch { return null; } }).find((l) => l && l.name === 'ServiceRegistered');
    const id = ev.args.serviceId.toString();
    dep.services[key] = { id, template: w.template, registerTx: tx.hash };
    created.push(id);
    console.log(`${key}: registered service ${id} (circuit ${w.circuit}) tx ${tx.hash}`);
    fs.writeFileSync(file, JSON.stringify(dep, null, 2));
  }

  const bond = BigInt(process.env.BOND_AMOUNT || (dep.testToken ? (BigInt(ref.price) * 100n).toString() : '0'));
  if (bond > 0n && created.length) {
    const erc20 = await ethers.getContractAt(['function mint(address,uint256)', 'function approve(address,uint256) returns (bool)', 'function balanceOf(address) view returns (uint256)'], ref.token, signer);
    const total = bond * BigInt(created.length);
    if (dep.testToken) await (await erc20.mint(signer.address, total)).wait();
    else if ((await erc20.balanceOf(signer.address)) < total) throw new Error(`deployer needs ${total} token units for BOND_AMOUNT on ${created.length} service(s)`);
    await (await erc20.approve(dep.escrow, total)).wait();
    for (const id of created) await (await escrow.postBond(id, bond)).wait();
    console.log(`seller bond ${bond} on service(s) ${created.join(', ')}`);
  }
  console.log(`wrote ${file}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
