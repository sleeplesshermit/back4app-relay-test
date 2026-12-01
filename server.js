// ws-relay — a small WebSocket-to-TCP relay for development/testing.
// HTTP  GET /            -> "ok" (health check)
// WS    /relay?host=<h>&port=<p>&key=<k>  -> pipes the socket to host:port
const http = require('http');
const net = require('net');
const { WebSocketServer } = require('ws');

const PORT = parseInt(process.env.PORT || '3000', 10);
const KEY = process.env.RELAY_KEY || '';

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok\n');
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found\n');
  }
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch { socket.destroy(); return; }
  if (url.pathname !== '/relay') { socket.destroy(); return; }
  if (KEY && url.searchParams.get('key') !== KEY) { socket.destroy(); return; }
  const host = url.searchParams.get('host');
  const port = parseInt(url.searchParams.get('port') || '443', 10);
  if (!host || !port) { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const upstream = net.connect(port, host);
    upstream.on('data', (chunk) => { if (ws.readyState === ws.OPEN) ws.send(chunk); });
    ws.on('message', (data) => { upstream.write(Buffer.isBuffer(data) ? data : Buffer.from(data)); });
    const killUp = () => { try { upstream.destroy(); } catch {} };
    upstream.on('error', () => { try { ws.close(); } catch {} });
    upstream.on('close', () => { try { ws.close(); } catch {} });
    ws.on('error', killUp);
    ws.on('close', killUp);
    console.log(`[relay] open -> ${host}:${port}`);
  });
});

server.listen(PORT, '0.0.0.0', () => console.log(`[relay] listening on :${PORT}`));
