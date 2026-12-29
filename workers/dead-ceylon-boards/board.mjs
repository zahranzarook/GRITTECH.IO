// Puts a sponsor's picture on a board of Dead Ceylon, takes it off, and checks the whole list.
//   node board.mjs set kandy_4 picture.jpg            the picture stands on that board
//   node board.mjs set shop_galle_2 p.png '{"city":"galle","kind":"shop","at":[37.4,68.2],"side":1,"up":3,"wide":4,"high":0.8}'
//                                                     a new board, or another place for an old one
//   node board.mjs hide kandy_4                       nothing stands there
//   node board.mjs remove kandy_4                     back to the board built into the game
//   node board.mjs producer "Name" "Company" logo.png an executive producer (three at most) ; producer-remove "Name"
//   node board.mjs check
// Only pictures the sponsor has approved, and only after they have paid. Nothing religious, no real person without consent, no red or pink ground.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'public'), LIST = join(DIR, 'boards.json')
const fail = (t) => { throw new Error(t) }
process.on('uncaughtException', (e) => { console.error('Not done: ' + e.message); process.exit(1) })
const sha = (b) => createHash('sha256').update(b).digest('hex')

export function size(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20), 'png']
  if (b[0] === 0xff && b[1] === 0xd8)
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff || b[i + 1] === 0xff) { i++; continue }
      const m = b[i + 1]
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5), 'jpg']
      if ((m >= 0xd0 && m <= 0xd9) || m === 1) i += 2
      else i += 2 + b.readUInt16BE(i + 2)
    }
  return null
}
// the same limits as in the game (SponsorNet.cs): a picture beyond them would silently not appear
function picture(b, name) {
  const s = size(b) || fail(`${name} is not a jpg or png`)
  if (b.length > 3_000_000) fail(`${name} has ${(b.length / 1e6).toFixed(1)} MB, at most 3`)
  if (Math.max(s[0], s[1]) > 2048 || Math.min(s[0], s[1]) < 64) fail(`${name} is ${s[0]} x ${s[1]}, the longer side may have 2048 at most`)
  return s
}
const read = () => JSON.parse(readFileSync(LIST, 'utf8'))
const id = (t) => /^[a-z0-9_-]{2,40}$/.test(t || '') ? t : fail(`"${t}" is not a board id (small letters, digits, _ and -)`)

function keep(file, name) {
  if (!file || !existsSync(file)) fail(`no picture ${file}`)
  const b = readFileSync(file), s = picture(b, file), h = sha(b), f = `${name}_${h.slice(0, 8)}.${s[2]}`
  writeFileSync(join(DIR, f), b)
  return { file: f, sha: h, s }
}
function save(l) {
  l.boards.sort((a, b) => a.id < b.id ? -1 : 1)
  const before = readFileSync(LIST, 'utf8')
  writeFileSync(LIST, JSON.stringify(l, null, 2) + '\n')
  try { check() } catch (e) { writeFileSync(LIST, before); prune(JSON.parse(before)); throw e } // a wrong entry changes nothing
  prune(l)
}
function prune(l) {
  const used = new Set([...l.boards, ...l.producers].map((e) => e.file))
  for (const f of readdirSync(DIR)) if (/\.(jpg|png)$/.test(f) && !used.has(f)) unlinkSync(join(DIR, f)) // pictures nobody uses any more
}
function check() {
  const l = read(), seen = new Set()
  if (!Array.isArray(l.boards) || !Array.isArray(l.producers)) fail('boards.json needs "boards" and "producers"')
  if (l.boards.length > 200 || l.producers.length > 3) fail('at most 200 boards and 3 executive producers')
  for (const e of l.boards) {
    id(e.id); if (seen.has(e.id)) fail(`${e.id} is there twice`); seen.add(e.id)
    if (e.city && !['colombo', 'galleroad', 'galle', 'kandy', 'anuradhapura', 'jaffna'].includes(e.city)) fail(`${e.id}: no city ${e.city}`)
    if (e.city && !(e.wide > 0 && e.high > 0 && (e.at?.length === 2 || e.along >= 0))) fail(`${e.id}: a new board needs wide, high and at or along`)
  }
  for (const p of l.producers) if (!p.name) fail('an executive producer without a name')
  for (const e of [...l.boards, ...l.producers]) {
    if (e.hide || (!e.file && !e.id)) continue
    if (!/^[a-z0-9_-][a-z0-9_.-]{0,79}$/.test(e.file || '') || e.file.includes('..')) fail(`${e.id || e.name}: file name ${e.file}`)
    if (!existsSync(join(DIR, e.file))) fail(`${e.file} is missing`)
    const b = readFileSync(join(DIR, e.file)), s = picture(b, e.file)
    if (sha(b) !== e.sha) fail(`${e.file} is not the picture of the list`)
    const want = e.wide && e.high ? e.wide / e.high : e.id && !e.city ? 2 : 0
    if (want && Math.abs(s[0] / s[1] / want - 1) > 0.04) fail(`${e.id}: the picture is ${(s[0] / s[1]).toFixed(2)} : 1, the board ${want.toFixed(2)} : 1, it would look stretched`)
  }
  console.log(`Right: ${l.boards.length} boards, ${l.producers.length} executive producers.`)
}

const [what, a, b, c] = process.argv.slice(2)
if (what === 'set') {
  const l = read(), k = keep(b, id(a)), old = l.boards.find((e) => e.id === a)
  l.boards = l.boards.filter((e) => e.id !== a)
  const { hide, ...place } = old || {}
  l.boards.push({ ...place, ...(c ? JSON.parse(c) : {}), id: a, file: k.file, sha: k.sha })
  save(l)
} else if (what === 'hide' || what === 'remove') {
  const l = read(); id(a)
  l.boards = l.boards.filter((e) => e.id !== a)
  if (what === 'hide') l.boards.push({ id: a, hide: true })
  save(l)
} else if (what === 'producer') {
  const l = read(); if (!a) fail('no name')
  const k = c ? keep(c, 'producer') : {}
  l.producers = l.producers.filter((p) => p.name !== a)
  l.producers.push({ name: a, company: b || '', ...(k.file ? { file: k.file, sha: k.sha } : {}) })
  save(l)
} else if (what === 'producer-remove') {
  const l = read(); l.producers = l.producers.filter((p) => p.name !== a); save(l)
} else if (what === 'check') check()
else fail('set, hide, remove, producer, producer-remove or check')
