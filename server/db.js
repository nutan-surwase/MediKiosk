import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
const file = process.env.DATABASE_FILE || './data/medikiosk.sqlite';
fs.mkdirSync(path.dirname(file), {recursive:true});
export const db = new Database(file);
db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS hospitals(id TEXT PRIMARY KEY,name TEXT NOT NULL,status TEXT DEFAULT 'ACTIVE');
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,hospital_id TEXT,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL,status TEXT NOT NULL,specialization TEXT,password_hash TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(hospital_id) REFERENCES hospitals(id));
CREATE TABLE IF NOT EXISTS patients(id TEXT PRIMARY KEY,hospital_id TEXT,name TEXT,mobile TEXT,abha_id TEXT,age INTEGER,gender TEXT,data_json TEXT DEFAULT '{}');
CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,hospital_id TEXT NOT NULL,patient_id TEXT,token TEXT,status TEXT,priority TEXT,department TEXT,assigned_admin_id TEXT,assigned_doctor_id TEXT,data_json TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS consultations(id TEXT PRIMARY KEY,case_id TEXT NOT NULL,doctor_id TEXT,status TEXT,data_json TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY,case_id TEXT NOT NULL,original_name TEXT,stored_name TEXT,mime_type TEXT,size INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,hospital_id TEXT,patient_id TEXT,code TEXT UNIQUE,mobile TEXT,test_name TEXT,slot TEXT,status TEXT DEFAULT 'CONFIRMED',revision_json TEXT DEFAULT '[]',data_json TEXT DEFAULT '{}',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS xray_requests(id TEXT PRIMARY KEY,case_id TEXT,data_json TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,hospital_id TEXT,recipient TEXT,channel TEXT,message TEXT,status TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS audit_log(id TEXT PRIMARY KEY,hospital_id TEXT,user_id TEXT,action TEXT,resource_type TEXT,resource_id TEXT,details_json TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
try { db.exec('ALTER TABLE bookings ADD COLUMN hospital_id TEXT'); } catch {}
const hospital = db.prepare('SELECT id FROM hospitals WHERE id=?').get('H001');
if (!hospital) {
 db.prepare('INSERT INTO hospitals(id,name) VALUES(?,?)').run('H001','MediKiosk Demo Hospital');
 const add = db.prepare('INSERT OR IGNORE INTO users(id,hospital_id,email,name,role,status,specialization,password_hash) VALUES(?,?,?,?,?,?,?,?)');
 const staff=[['admin-demo','admin@demo.medikiosk','Demo Admin','ADMIN','ACTIVE',null],['sp-1','doctor@demo.medikiosk','Dr. Anjali Sharma','DOCTOR','ACTIVE','Cardiology'],['sp-3','priya@demo.medikiosk','Dr. Priya Shah','DOCTOR','ACTIVE','General Medicine'],['pending-doc-01','kavita.pending@demo.medikiosk','Dr. Kavita Menon','DOCTOR','PENDING_APPROVAL','Pulmonology']];
 for(const [id,email,name,role,status,spec] of staff) add.run(id,'H001',email,name,role,status,spec,bcrypt.hashSync('demo1234',10));
}
