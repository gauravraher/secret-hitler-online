// Every sentence that players can see must exist in every language.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import de from '../web/src/languages/de.ts';
import es from '../web/src/languages/es.ts';
import fr from '../web/src/languages/fr.ts';
import pt from '../web/src/languages/pt.ts';

const QUOTED = `'((?:[^'\\\\]|\\\\.)*)'`;
const find = (text: string, pattern: string) =>
  [...text.matchAll(new RegExp(pattern, 'g'))].map((match) => match[1]!);

/** Sentences are written out in the code, either inside t() or in the lists of these two files. */
function sentencesInCode(): Set<string> {
  const found: string[] = [];
  for (const name of readdirSync('web/src').filter((n) => /\.tsx?$/.test(n))) {
    const code = readFileSync(`web/src/${name}`, 'utf8');
    found.push(...find(code, `\\b(?:t|parts)\\(\\s*${QUOTED}`));
    if (['text.ts', 'coach.ts'].includes(name)) {
      found.push(...find(code, QUOTED).filter((s) => /^([A-Z{]|\d )/.test(s)));
    }
    // The button on the board: "Nominate {name}" and so on.
    if (name === 'game.tsx') found.push(...find(code, `: '([A-Z]\\w+ \\{name\\})'`));
  }
  for (const name of ['server/rooms.ts', 'server/app.ts']) {
    const code = readFileSync(name, 'utf8');
    found.push(...find(code, `RoomError\\(\\s*'\\w+',\\s*${QUOTED}`));
    found.push(...find(code, `(?:message:|return)\\s+'([A-Z](?:[^'\\\\]|\\\\.)*)'`));
  }
  return new Set(found);
}

const gaps = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

test.each(Object.entries({ de, es, fr, pt }))('%s has every sentence, with its gaps', (_, table) => {
  const needed = sentencesInCode();
  expect(needed.size).toBeGreaterThan(400);
  expect([...needed].filter((s) => !table[s])).toEqual([]);
  // Sentences that nobody uses any more.
  expect(Object.keys(table).filter((s) => !needed.has(s))).toEqual([]);
  for (const [english, other] of Object.entries(table)) expect(gaps(other)).toEqual(gaps(english));
});
