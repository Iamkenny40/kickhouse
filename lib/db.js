import { Pool } from 'pg';
const pool = globalThis.pool ||= new Pool({ connectionString: process.env.DATABASE_URL });
let ready;
export async function q(text, params) {
  ready ||= pool.query(`create table if not exists docs(kind text, id text, data jsonb not null, primary key(kind,id));
    create table if not exists users(id text primary key, email text unique not null, name text not null, pass text not null);
    create table if not exists images(id text primary key, bytes bytea not null)`).catch(e => { ready = null; throw e; });
  await ready;
  return (await pool.query(text, params)).rows;
}
import { CATS } from './client';
export async function list(kind) {
  const rows = await q('select id,data from docs where kind=$1', [kind]);
  return rows.map(r => ({ ...r.data, id: r.id })).sort((a, b) => b.at - a.at);
}
export async function all() {
  const [products, reviews, replies, settings, saved] = await Promise.all(['products', 'reviews', 'replies', 'settings', 'cats'].map(list));
  return { products, reviews, replies, shop: settings[0] || {}, cats: saved[0]?.names || CATS };
}
