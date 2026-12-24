import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
export function audit(user,action,type,id,details={}){db.prepare('INSERT INTO audit_log(id,hospital_id,user_id,action,resource_type,resource_id,details_json) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),user?.hospitalId||null,user?.id||null,action,type||null,id||null,JSON.stringify(details));}
