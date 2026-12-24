// tunnel.js
// Online mode: gives this laptop a public https:// address using a free
// Cloudflare "quick tunnel", so people anywhere on the internet can join.
//
// How it works: the cloudflared program on this laptop opens an OUTGOING
// connection to Cloudflare. Cloudflare gives us a random address like
// https://some-words.trycloudflare.com and sends every request for it down that
// connection to http://localhost:PORT. Because the connection goes out from the
// laptop, no router settings (port forwarding) are needed. It's free and needs
// no account. The address is new every time you start, and dies when you stop.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL_RE = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/i;

// Starts cloudflared and calls onUrl(publicUrl) once Cloudflare hands us an address.
async function ensureCloudflared(){
 const dir=path.join(os.homedir(),'.ai-agent-eyes','bin'); fs.mkdirSync(dir,{recursive:true});
 const exe=path.join(dir,process.platform==='win32'?'cloudflared.exe':'cloudflared');
 if(fs.existsSync(exe))return exe;
 const asset=process.platform==='win32'?'cloudflared-windows-amd64.exe':process.platform==='darwin'?'cloudflared-darwin-amd64.tgz':'cloudflared-linux-amd64';
 if(asset.endsWith('.tgz'))return 'cloudflared';
 const r=await fetch(`https://github.com/cloudflare/cloudflared/releases/latest/download/${asset}`);
 if(!r.ok)throw new Error('cloudflared download failed '+r.status);
 fs.writeFileSync(exe,Buffer.from(await r.arrayBuffer())); fs.chmodSync(exe,0o755); return exe;
}
export function startTunnel(port, { onUrl, onExit }) {
  let child;
  const launch=async()=>{
  try {
    child = spawn(await ensureCloudflared(), ['tunnel', '--no-autoupdate', '--url', `http://localhost:${port}`], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) { onExit?.(err); return; }
  let found = false;
  const read = (chunk) => {
    if (found) return;
    const m = String(chunk).match(URL_RE);
    if (m) {
      found = true;
      onUrl(m[0]);
    }
  };
  child.stdout.on('data', read);
  child.stderr.on('data', read); // cloudflared prints its log, including the address, on stderr
  child.on('error', (err) => onExit?.(err)); // e.g. cloudflared is not installed
  child.on('exit', (code) => onExit?.(code === 0 ? null : new Error(`cloudflared stopped (code ${code})`)));
  };
  launch();
  return {kill:()=>child?.kill()};
}

export const INSTALL_HELP = `
  Online mode needs Cloudflare's free "cloudflared" program. Install it once:
    Windows : winget install --id Cloudflare.cloudflared
    macOS   : brew install cloudflared
    Linux   : see https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
  Then run  npm start -- --online  again.`;
