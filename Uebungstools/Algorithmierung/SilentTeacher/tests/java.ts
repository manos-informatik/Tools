import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog'
import { mixes } from '../src/mix'
import { Params, type Level } from '../src/model'
import { random } from './random'

const cwd = mkdtempSync(join(tmpdir(), 'java-silent-'))
const rng = random(9145)
const count = Number(process.env.SAMPLES || 36)
const opts = { cwd, timeout: 120000, encoding: 'utf8' as const, maxBuffer: 16_000_000 }
try {
  let total = 0
  for (let offset = 0; offset < count; offset += 60) {
    const source: string[] = [],
      calls: string[] = [],
      expected: string[] = []
    for (const c of [...catalog, ...Object.entries(mixes).map(([id, mix]) => ({ id, ...mix }))]) {
      for (let j = offset; j < Math.min(offset + 60, count); j++) {
        const t = c.generate(new Params((j % 3) as Level, rng))
        if (t.flow && !t.code) continue // A symbol has no Java execution.
        const run = t.flow
          ? `var out = new java.util.ArrayList<Integer>();
             ${t.code.replaceAll('System.out.println(', 'out.add(')}
             System.out.println(out.toString().equals("[${t.flow.output!.join(', ')}]"));`
          : `${t.code}\nSystem.out.println(${t.randomBound ? 'x' : t.query});`
        const name = 'Case' + expected.length
        source.push(`static class ${name} {
          ${t.randomBound ? `
            float random(int high) { return random(0, high); }
            float random(int low, int high) {
              return ${t.randomBound === 'min' ? 'low' : 'Math.nextDown((float) high)'};
            }` : ''}
          ${t.members}
          void run() {
            ${run}
          }
        }`)
        calls.push(`new ${name}().run();`)
        expected.push(c.id === 'fraction' && Number.isInteger(t.answer) ? t.answer + '.0' : String(t.answer))
      }
    }
    writeFileSync(
      join(cwd, 'Test.java'),
      `class Test {
      ${source.join('\n')}
      public static void main(String[] args) {
        ${calls.join('\n')}
      }
    }`,
    )
    execFileSync('javac', ['-encoding', 'UTF-8', '-g:none', 'Test.java'], opts)
    const actual = execFileSync('java', ['-cp', '.', 'Test'], opts).trim().split(/\r?\n/)
    assert.equal(actual.length, expected.length)
    expected.forEach((value, i) =>
      assert.equal(actual[i], value, source[i] + ' → ' + actual[i] + ' statt ' + value),
    )
    total += expected.length
  }
  console.log(`Java bestätigt ${total} Lösungen einschließlich der Diagrammvergleiche.`)
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
