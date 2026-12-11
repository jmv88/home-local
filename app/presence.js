// Who is at home: the family's phones on the home Wi-Fi (ARP scan with nmap - sleeping phones still answer ARP).
// Nothing is installed on the phones and nothing leaves the house.
// Tip for iPhones: Settings > Wi-Fi > (network) > Private Wi-Fi Address = "Fixed", so the address stays the same.
'use strict';
const os = require('node:os');
const { execFile } = require('node:child_process');

function subnet() {
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    if (/^(docker|br-|veth|lo|tailscale|tun|wg)/.test(name)) continue;
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) continue;
      const bits = a.cidr ? Number(a.cidr.split('/')[1]) : 24;
      return { cidr: a.address.split('.').slice(0, 3).join('.') + '.0/' + Math.max(bits, 22), self: a.address, mac: a.mac };
    }
  }
  return null;
}
function run(cmd, args, ms = 120000) {
  return new Promise((ok, bad) => execFile(cmd, args, { timeout: ms, maxBuffer: 8e6 }, (e, out) => e ? bad(e) : ok(out)));
}
function arpTable() {
  try {
    return require('node:fs').readFileSync('/proc/net/arp', 'utf8').split('\n').slice(1).map(l => l.trim().split(/\s+/))
      .filter(c => c.length >= 4 && c[2] === '0x2' && /^[0-9a-f:]{17}$/.test(c[3]) && c[3] !== '00:00:00:00:00:00').map(c => ({ ip: c[0], mac: c[3] }));
  } catch { return []; }
}
// -> [{ip, mac, vendor, host}]
async function scan() {
  if (process.env.HOSTED === '1') return [];   // hosted on our server: our own network is not the customer's home
  const net = subnet(); if (!net) throw new Error('no home network found');
  const xml = await run('nmap', ['-sn', '-T4', '--max-retries', '2', net.cidr, '-oX', '-']);
  const out = [], hosts = new Map();
  for (const h of xml.split('<host').slice(1)) {
    if (!/state="up"/.test(h)) continue;
    const ip = (/addr="([\d.]+)" addrtype="ipv4"/.exec(h) || [])[1];
    const m = /addr="([0-9A-F:]{17})" addrtype="mac"(?: vendor="([^"]*)")?/.exec(h);
    const host = (/<hostname name="([^"]+)"/.exec(h) || [])[1];
    if (ip && m) out.push({ ip, mac: m[1].toLowerCase(), vendor: m[2] || '', host: host ? host.replace(/\.(fritz\.box|local|lan|home)$/i, '') : '' });
    else if (ip) hosts.set(ip, host ? host.replace(/\.(fritz\.box|local|lan|home)$/i, '') : '');
  }
  // without root nmap cannot read MAC addresses, but its probes fill the kernel's ARP table: take them from there
  // (a sleeping phone still answers ARP even when it ignores the TCP probe)
  const seen = new Set(out.map(d => d.ip)); const pre = net.cidr.split('.').slice(0, 2).join('.') + '.';
  for (const line of arpTable()) if (!seen.has(line.ip) && line.ip.startsWith(pre)) out.push({ ip: line.ip, mac: line.mac, vendor: '', host: hosts.get(line.ip) || '' });
  // names from the router's DNS (FRITZ!Box and most home routers answer reverse lookups for their clients)
  const dns = require('node:dns').promises;
  await Promise.all(out.filter(d => !d.host).map(d => Promise.race([dns.reverse(d.ip).then(n => { if (n[0]) d.host = n[0].replace(/\.(fritz\.box|local|lan|home|localdomain)$/i, ''); }), new Promise(r => setTimeout(r, 1500))]).catch(() => {})));
  return out;
}
// phones: known names/makers, or a private (locally administered) MAC as iOS and Android use per network
const looksLikePhone = d => /iphone|ipad|android|galaxy|pixel|xiaomi|redmi|huawei|oneplus|samsung|oppo|motorola|nokia|handy|phone/i.test(d.host + ' ' + d.vendor) || /^[0-9a-f][26ae]:/.test(d.mac);

// simulated family for the online demo
function demoScan(state) {
  const all = [
    { ip: '192.168.178.23', mac: 'a6:31:8e:20:11:7c', vendor: '', host: 'Annas-iPhone' },
    { ip: '192.168.178.31', mac: '3a:9f:02:5b:c4:e1', vendor: '', host: 'Pixel-8-Tom' },
    { ip: '192.168.178.40', mac: '00:17:88:6a:2b:10', vendor: 'Philips Lighting', host: 'hue-bridge' },
    { ip: '192.168.178.55', mac: 'b8:27:eb:44:19:02', vendor: 'Raspberry Pi Foundation', host: 'raspberrypi' },
    { ip: '192.168.178.61', mac: '44:65:0d:91:aa:3f', vendor: 'Amazon Technologies', host: 'echo-dot' },
  ];
  return all.filter(d => !(state.gone && /iPhone|Pixel/.test(d.host)));
}

module.exports = { subnet, scan, demoScan, looksLikePhone };
