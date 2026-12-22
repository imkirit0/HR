// eSSL / ZKTeco ADMS push ("iclock") for terminals such as the eSSL X990-C. Point the terminal's
// Cloud/ADMS server at this app; it is identified by its serial number, which must be registered under Attendance > Devices.
import * as db from '@/lib/server/db.js';
import { iclockAllowed, iclockPush, iclockSeen } from '@/lib/server/hr.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const text = (body, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/plain' } });

async function run(req, { params }) {
  const { path } = await params; const url = new URL(req.url); const sn = url.searchParams.get('SN');
  const what = (path[0] || '').replace(/\.aspx$/, ''); // some firmware appends .aspx
  if (!iclockAllowed(req.headers.get('x-forwarded-for'))) { console.warn(`iclock: refused ${req.headers.get('x-forwarded-for')} SN=${sn}. Add the office's public IP to ICLOCK_ALLOWED_IPS.`); return text('Forbidden', 403); }
  try {
    if (what === 'cdata' && req.method === 'GET') { // handshake: tell the terminal to push attendance logs in real time
      await db.withStore(() => iclockSeen(sn));
      return text([`GET OPTION FROM: ${sn}`, 'ATTLOGStamp=None', 'OPERLOGStamp=9999', 'ATTPHOTOStamp=None', 'ErrorDelay=30', 'Delay=10',
        'TransTimes=00:00;14:05', 'TransInterval=1', 'TransFlag=TransData AttLog', 'Realtime=1', 'Encrypt=None'].join('\n'));
    }
    if (what === 'cdata' && req.method === 'POST') {
      const body = await req.text();
      if (url.searchParams.get('table') !== 'ATTLOG') { await db.withStore(() => iclockSeen(sn)); return text('OK'); } // user lists, operation logs: not stored (BR-18)
      const r = await db.withStore(async () => { await db.reserve(100 + body.split('\n').length); return iclockPush(sn, body); }); // the first upload is every stored punch
      return text(`OK: ${r.saved + r.duplicates}`); // the terminal moves its stamp past every line it gets OK for
    }
    if (what === 'getrequest' || what === 'devicecmd') { await db.withStore(() => iclockSeen(sn)); return text('OK'); } // no commands queued
    return text('Not found', 404);
  } catch (e) {
    if (!e.status) console.error('iclock', e); else console.warn(`iclock: ${e.message} SN=${sn} from ${what}`); // shows the exact serial to register
    return text(e.status ? e.message : 'Error', e.status || 500);
  }
}
export { run as GET, run as POST };
