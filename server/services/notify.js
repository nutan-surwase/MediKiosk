import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
export function notify({hospitalId,recipient,channel='console',message}){const provider=process.env.NOTIFY_PROVIDER||'console';const status=provider==='console'?'LOGGED':'QUEUED';const id=randomUUID();db.prepare('INSERT INTO notifications(id,hospital_id,recipient,channel,message,status) VALUES(?,?,?,?,?,?)').run(id,hospitalId,recipient,provider,message,status);if(provider==='console')console.info('[MediKiosk demo notification]',message);return {id,status,provider};}
