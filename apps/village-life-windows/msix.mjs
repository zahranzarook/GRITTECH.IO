// Puts the packed game into an MSIX package for the Microsoft Store: out/VillageLife.msix. Run after "npm run pack"; works on any system.
// store.json holds the identity that Partner Center gives (Product identity). The package is not signed: Microsoft signs it after the review.
// An MSIX is a zip with a manifest and a block map: the SHA-256 of every 64 KB of every file, plus the size each block takes in the zip.
import { createHash } from 'node:crypto'; import { closeSync, openSync, readFileSync, readdirSync, writeSync } from 'node:fs'; import { join, relative, sep } from 'node:path'; import { constants as Z, crc32, deflateRawSync } from 'node:zlib';
import { Jimp } from 'jimp';
process.chdir(import.meta.dirname);
const id = JSON.parse(readFileSync('store.json', 'utf8')), version = JSON.parse(readFileSync('package.json', 'utf8')).version + '.0', app = 'out/Village Life-win32-x64', GREEN = 0x1c4a3cff, BLOCK = 65536;
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const manifest = `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10" xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10" xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities" IgnorableNamespaces="uap rescap">
  <Identity Name="${esc(id.name)}" Publisher="${esc(id.publisher)}" Version="${version}" ProcessorArchitecture="x64" />
  <Properties><DisplayName>Village Life</DisplayName><PublisherDisplayName>${esc(id.publisherName)}</PublisherDisplayName><Logo>assets\\store.png</Logo></Properties>
  <Resources><Resource Language="en-us" /></Resources>
  <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" /></Dependencies>
  <Capabilities><Capability Name="internetClient" /><rescap:Capability Name="runFullTrust" /></Capabilities>
  <Applications>
    <Application Id="VillageLife" Executable="app\\VillageLife.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="Village Life" Description="Village life and village cricket" BackgroundColor="#1c4a3c" Square150x150Logo="assets\\tile.png" Square44x44Logo="assets\\small.png"><uap:DefaultTile Wide310x150Logo="assets\\wide.png" /></uap:VisualElements>
    </Application>
  </Applications>
</Package>
`;
const icon = await Jimp.read('icon.png');
async function logo(w, h, k = 1) { const p = new Jimp({ width: w, height: h, color: k === 1 ? 0 : GREEN }), s = Math.round(h * k), i = icon.clone().resize({ w: s, h: s }); p.composite(i, (w - s) >> 1, (h - s) >> 1); return p.getBuffer('image/png'); }

const files = [];
for (const e of readdirSync(app, { recursive: true, withFileTypes: true })) if (e.isFile()) { const p = join(e.parentPath, e.name); files.push(['app/' + relative(app, p).split(sep).join('/'), () => readFileSync(p)]); }
for (const [n, d] of [['store', await logo(50, 50)], ['tile', await logo(150, 150, .7)], ['small', await logo(44, 44)], ['wide', await logo(310, 150, .7)]]) files.push([`assets/${n}.png`, () => d]);
files.push(['AppxManifest.xml', () => Buffer.from(manifest)]);

const out = openSync('out/VillageLife.msix', 'w'), central = []; let at = 0, map = '';
const put = (b) => { writeSync(out, b); at += b.length; };
function add(name, data, mapped = true) {
  const blocks = [], sizes = []; let list = '';
  for (let i = 0; i < data.length; i += BLOCK) { const b = data.subarray(i, i + BLOCK), z = deflateRawSync(b, { level: 9, finishFlush: Z.Z_FULL_FLUSH }); blocks.push(z); sizes.push(z.length); list += `<Block Hash="${createHash('sha256').update(b).digest('base64')}" Size="${z.length}"/>`; }
  blocks.push(Buffer.from([3, 0]));                                             // the empty last block that ends the stream
  const body = Buffer.concat(blocks), n = Buffer.from(mapped ? encodeURI(name) : name), h = Buffer.alloc(26), start = at;
  h.writeUInt16LE(20, 0); h.writeUInt16LE(8, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE(0x5b9b, 8); h.writeUInt32LE(crc32(data), 10); h.writeUInt32LE(body.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(n.length, 22);
  put(Buffer.concat([Buffer.from('PK\x03\x04'), h, n])); put(body);
  const end = Buffer.alloc(14); end.writeUInt32LE(start, 10); central.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), h, end, n]));
  if (mapped) map += `<File Name="${esc(name.replaceAll('/', '\\'))}" Size="${data.length}" LfhSize="${30 + n.length}">${list}</File>`;
}
for (const [name, read] of files) add(name, read());
add('AppxBlockMap.xml', Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="no"?><BlockMap xmlns="http://schemas.microsoft.com/appx/2010/blockmap" HashMethod="http://www.w3.org/2001/04/xmlenc#sha256">${map}</BlockMap>`), false);
const bare = files.map(([n]) => n).filter((n) => !/\.[^./]+$/.test(n)), kinds = new Set(files.map(([n]) => /\.([^./]+)$/.exec(n)?.[1]?.toLowerCase()).filter((k) => k && k !== 'xml'));
add('[Content_Types].xml', Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${[...kinds].map((k) => `<Default Extension="${k}" ContentType="${k === 'png' ? 'image/png' : 'application/octet-stream'}"/>`).join('')}<Default Extension="xml" ContentType="application/vnd.ms-appx.manifest+xml"/><Override PartName="/AppxBlockMap.xml" ContentType="application/vnd.ms-appx.blockmap+xml"/>${bare.map((n) => `<Override PartName="/${encodeURI(n)}" ContentType="application/octet-stream"/>`).join('')}</Types>`), false);
const from = at; for (const c of central) put(c); const e = Buffer.alloc(18); e.writeUInt16LE(central.length, 4); e.writeUInt16LE(central.length, 6); e.writeUInt32LE(at - from, 8); e.writeUInt32LE(from, 12); put(Buffer.concat([Buffer.from('PK\x05\x06'), e])); closeSync(out);
console.log(`out/VillageLife.msix ${version}, ${(at / 1e6).toFixed(0)} MB, ${files.length} files`);
