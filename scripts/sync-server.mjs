import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const PORT = Number(process.env.SYNC_PORT || 4789);
const DATA_FILE = path.resolve(process.cwd(), '.edusarpas-sync-store.json');

function loadStore() {
  try {
    if (!fs.existsSync(DATA_FILE)) return {};
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function getLocalLanUrls(port) {
  const interfaces = os.networkInterfaces();
  const urls = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

const server = http.createServer((req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && reqUrl.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, service: 'EduSarpras Local Sync Server' }));
    return;
  }

  if (req.method === 'GET' && reqUrl.pathname === '/sync') {
    const workspaceId = reqUrl.searchParams.get('workspace_id') || 'sekolah-utama';
    const since = reqUrl.searchParams.get('since');
    const store = loadStore();
    const workspaceMap = store[workspaceId] || {};

    let records = Object.values(workspaceMap);
    if (since) {
      const sinceMs = Date.parse(since);
      if (!Number.isNaN(sinceMs)) {
        records = records.filter(
          (rec) => rec.updated_at && Date.parse(rec.updated_at) > sinceMs,
        );
      }
    }
    records.sort((a, b) => Date.parse(a.updated_at || 0) - Date.parse(b.updated_at || 0));

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ records }));
    return;
  }

  if (req.method === 'POST' && reqUrl.pathname === '/sync') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload terlalu besar' }));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const workspaceId = parsed.workspace_id || 'sekolah-utama';
        const records = Array.isArray(parsed.records) ? parsed.records : [];

        const store = loadStore();
        if (!store[workspaceId]) {
          store[workspaceId] = {};
        }

        for (const rec of records) {
          const key = `${rec.entity_type}:${rec.entity_id}`;
          const existing = store[workspaceId][key];
          if (!existing || String(rec.updated_at) >= String(existing.updated_at)) {
            store[workspaceId][key] = {
              ...rec,
              workspace_id: workspaceId,
            };
          }
        }

        saveStore(store);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, count: records.length }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'JSON tidak valid' }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint tidak ditemukan' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nEduSarpras Local Sync Server aktif di:`);
  console.log(`  • Lokal : http://localhost:${PORT}`);
  for (const url of getLocalLanUrls(PORT)) {
    console.log(`  • LAN/HP: ${url}`);
  }
  console.log(`Penyimpanan: ${DATA_FILE}\n`);
});
