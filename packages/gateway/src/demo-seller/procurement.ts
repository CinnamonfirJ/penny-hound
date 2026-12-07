/**
 * Procurement demo sellers for the ClinicCart story (a $1,900 nitrile-glove order). Two more Clause sellers on the
 * same demo server, signed by the same seller key. Their data is ILLUSTRATIVE (fictional lots, an illustrative tariff
 * table); the landed cost uses the live FX feed. Each has one SCRIPTED misbehaviour that needs no test-network fault
 * switch, so it also runs on mainnet, and every response says it is scripted:
 *
 *   /cert/{quote,deliver}?lot=…   Template E (sealed). The quote is the batch certificate on the issuer's register.
 *       lot NTR-2611-C (scripted counterfeit): the delivery is the certificate shipped with the boxes, a different
 *       document, still signed as a success → hashes differ → the circuit returns 0 → refund + bond slash.
 *   /duty/{quote,deliver}?hs=…&origin=…&dest=…&value=…   Template B (band). Landed cost in whole units of the
 *       destination currency: customs value × live FX × (1 + duty + VAT + levies).
 *       dest=GH (scripted outage): the tariff engine drops the connection at delivery → the gateway attests no
 *       delivery → the circuit returns 0 → refund + bond slash.
 */
import { createHash } from 'node:crypto';
import { utf8 } from '@clause/core';

export interface Lot {
  lot: string;
  product: string;
  units: number;
  manufacturer: string;
  standard: string;
  aql: string;
  tested: string;
  lab: string;
  scripted?: 'counterfeit';
}

export const LOTS: Lot[] = [
  { lot: 'NTR-2611-A', product: 'Nitrile exam gloves, powder-free, size M', units: 100_000, manufacturer: 'Kelana Gloves Sdn Bhd (fictional)', standard: 'ASTM D6319-19', aql: '1.5', tested: '2026-11-02', lab: 'Meridian Test Labs (fictional)' },
  { lot: 'NTR-2611-B', product: 'Nitrile exam gloves, powder-free, size L', units: 100_000, manufacturer: 'Kelana Gloves Sdn Bhd (fictional)', standard: 'ASTM D6319-19', aql: '1.5', tested: '2026-11-04', lab: 'Meridian Test Labs (fictional)' },
  { lot: 'NTR-2611-C', product: 'Nitrile exam gloves, powder-free, size M', units: 100_000, manufacturer: 'Kelana Gloves Sdn Bhd (fictional)', standard: 'ASTM D6319-19', aql: '1.5', tested: '2026-11-05', lab: 'Meridian Test Labs (fictional)', scripted: 'counterfeit' },
];

/** Illustrative tariff table for HS 4015.19 (gloves of vulcanised rubber, other than surgical). Not legal advice. */
export const DESTS: Record<string, { currency: string; pair: string; dutyPct: number; vatPct: number; leviesPct: number; scripted?: 'outage' }> = {
  NG: { currency: 'NGN', pair: 'USDNGN', dutyPct: 20, vatPct: 7.5, leviesPct: 1.5 },
  KE: { currency: 'KES', pair: 'USDKES', dutyPct: 25, vatPct: 16, leviesPct: 2.5 },
  GH: { currency: 'GHS', pair: 'USDGHS', dutyPct: 20, vatPct: 15, leviesPct: 2.5, scripted: 'outage' },
};
export const ORIGINS = ['MY', 'TH', 'VN', 'CN'];
const FREIGHT_USD = 180; // illustrative sea-freight + insurance for one pallet

export function certificate(l: Lot, shipped = false) {
  // The quote is the certificate on the issuer's register; the delivery is the one shipped with the boxes. Same
  // bytes for a genuine lot.  The counterfeit lot ships with a lookalike: other lab, other date.
  const doc = shipped && l.scripted === 'counterfeit' ? { ...l, tested: '2026-08-19', lab: 'Meridian Testing Laboratories' } : l;
  const pdf = `CERTIFICATE OF ANALYSIS\n${doc.product}\nLot ${doc.lot} · ${doc.units} units\nManufacturer ${doc.manufacturer}\nStandard ${doc.standard} · AQL ${doc.aql}\nTested ${doc.tested} by ${doc.lab}\n`;
  const text = JSON.stringify({
    lot: doc.lot,
    product: doc.product,
    units: doc.units,
    manufacturer: doc.manufacturer,
    standard: doc.standard,
    aql: doc.aql,
    tested: doc.tested,
    lab: doc.lab,
    documentSha256: createHash('sha256').update(pdf).digest('hex'),
    demo: l.scripted === 'counterfeit' ? 'scripted demo lot: the shipped certificate differs from the register' : 'demo data (fictional lot)',
  });
  return { bytes: utf8(text), value: doc.units };
}

export function parseDuty(q: URLSearchParams) {
  const hs = q.get('hs') ?? '4015.19';
  const origin = (q.get('origin') ?? 'MY').toUpperCase();
  const dest = (q.get('dest') ?? 'NG').toUpperCase();
  const value = Number(q.get('value') ?? '1900');
  if (hs !== '4015.19') return { error: 'only HS 4015.19 (non-surgical rubber gloves) is in this demo tariff table' };
  if (!ORIGINS.includes(origin)) return { error: `origin must be one of ${ORIGINS.join(', ')}` };
  if (!DESTS[dest]) return { error: `dest must be one of ${Object.keys(DESTS).join(', ')}` };
  if (!Number.isFinite(value) || value < 1 || value > 50_000) return { error: 'value (customs value in USD) must be 1–50000' };
  return { hs, origin, dest, value: Math.round(value) };
}

export function landedCost(p: { hs: string; origin: string; dest: string; value: number }, fx: { rate: number; source: string; asOf: number }) {
  const d = DESTS[p.dest];
  const cif = (p.value + FREIGHT_USD) * fx.rate;
  const duty = cif * (d.dutyPct / 100);
  const levies = cif * (d.leviesPct / 100);
  const vat = (cif + duty + levies) * (d.vatPct / 100);
  const landed = Math.round(cif + duty + levies + vat);
  const text = JSON.stringify({
    hs: p.hs,
    origin: p.origin,
    dest: p.dest,
    customsValueUSD: p.value,
    freightUSD: FREIGHT_USD,
    fx: { pair: d.pair, rate: fx.rate, source: fx.source, asOf: fx.asOf },
    dutyPct: d.dutyPct,
    vatPct: d.vatPct,
    leviesPct: d.leviesPct,
    landedCost: landed,
    currency: d.currency,
    demo: d.scripted === 'outage' ? 'scripted demo route: the tariff engine drops the connection at delivery' : 'illustrative tariff table; FX is live',
  });
  return { bytes: utf8(text), value: landed };
}
