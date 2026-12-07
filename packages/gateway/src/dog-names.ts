import { createHash } from 'node:crypto';

/** A dog breed and a word that has no business being next to it: "Dalmatian Rubix", "Basset Jetpack". */
const BREEDS = [
  'Dalmatian', 'Beagle', 'Corgi', 'Husky', 'Poodle', 'Shiba', 'Pug', 'Basset', 'Whippet', 'Greyhound', 'Labrador', 'Rottweiler',
  'Samoyed', 'Akita', 'Boxer', 'Schnauzer', 'Terrier', 'Spaniel', 'Collie', 'Mastiff', 'Chihuahua', 'Dachshund', 'Bulldog',
  'Pointer', 'Retriever', 'Malamute', 'Pomeranian', 'Weimaraner', 'Vizsla', 'Bloodhound', 'Shepherd', 'Doberman', 'Basenji',
  'Saluki', 'Newfoundland', 'Papillon', 'Maltese', 'Havanese', 'Komondor', 'Leonberger', 'Borzoi', 'Sheltie', 'Pinscher', 'Setter',
];
const WORDS = [
  'Rubix', 'Bottle', 'Turbo', 'Nebula', 'Pixel', 'Waffle', 'Rocket', 'Quasar', 'Biscuit', 'Jetpack', 'Mango', 'Disco', 'Tornado',
  'Velvet', 'Comet', 'Noodle', 'Gizmo', 'Thunder', 'Pretzel', 'Zigzag', 'Banjo', 'Cosmo', 'Kazoo', 'Sprocket', 'Marble', 'Pickle',
  'Laser', 'Yeti', 'Tango', 'Bolt', 'Nugget', 'Saturn', 'Dynamo', 'Taco', 'Vortex', 'Muffin', 'Glitch', 'Paprika', 'Hologram',
  'Bazooka', 'Origami', 'Meteor', 'Jukebox', 'Cactus',
];

/** Deterministic per wallet, so signing in again (or reading an older account) always shows the same name. */
export function dogName(seed: string): string {
  const h = createHash('sha256').update(seed.toLowerCase()).digest();
  return `${BREEDS[h.readUInt32BE(0) % BREEDS.length]} ${WORDS[h.readUInt32BE(4) % WORDS.length]}`;
}

/** Wallet sign-ups used to be named after the shortened address ("0x5D81…fbe2"). */
export const isAddressName = (name: string) => /^0x[0-9a-fA-F]{4}…[0-9a-fA-F]{4}$/.test(name);
