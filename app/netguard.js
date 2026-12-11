// Hosted mode (HOSTED=1: a Home that runs for a customer on our server, not in their house): every address a customer
// can type in (FRITZ!Box via MyFRITZ!, cameras, calendars, push endpoints) must point to the public internet. Without
// this a customer could make our server call its own internal services (SSRF). At home (not hosted) nothing changes:
// there the devices ARE on the private network.
'use strict';
const dns = require('node:dns').promises;
const net = require('node:net');
const HOSTED = () => process.env.HOSTED === '1';

function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const x = ip.toLowerCase();
  if (x === '::' || x === '::1') return true;
  const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(x); if (m) return privateIp(m[1]);
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(x) || x.startsWith('64:ff9b:') || x.startsWith('2001:db8');
}
// throws 'address' when the host is (or resolves to) a private / loopback / link-local address
async function assertPublic(url) {
  if (!HOSTED()) return;
  const u = new URL(url); const host = u.hostname.replace(/^\[|\]$/g, '');
  // home-network names: single labels and local suffixes (fritz.box even resolves to a public address on some DNS servers)
  if (!net.isIP(host) && (!host.includes('.') || /(^|\.)(localhost|local|internal|lan|home|box|localdomain|home\.arpa|intranet|corp|private)$/i.test(host))) throw new Error('address');
  const addrs = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => { throw new Error('address'); })).map(a => a.address);
  if (!addrs.length || addrs.some(privateIp)) throw new Error('address');
}
module.exports = { assertPublic, privateIp, HOSTED };
