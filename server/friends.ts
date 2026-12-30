// The private room's friends. Their names and pictures are personal, so they live in a secret file
// on the server and never in the repository.
import { readFileSync } from 'node:fs';
import type { Friend } from '../src/protocol.ts';
import { cleanName } from './rooms.ts';

/** Bad contents are reported and skipped, because the rest of the site must still start. */
export function readFriends(file: string): Friend[] {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    return [];
  }
  try {
    // Pasting on a phone can add line breaks.
    const list = JSON.parse(text.replace(/[\r\n]/g, '')) as Friend[];
    return list.map(({ name, picture }) => {
      if (typeof picture !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(picture)) {
        throw new Error('A picture is not base64.');
      }
      return { name: cleanName(name), picture };
    });
  } catch {
    // The error could quote the file, so it is not logged.
    console.error('The list of friends could not be read, so the private room has none.');
    return [];
  }
}
