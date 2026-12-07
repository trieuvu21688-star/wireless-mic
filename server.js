const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const path = require("path");
const crypto = require("crypto");

const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ ok: true, app: "Wireless Mic" }));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const rooms = new Map();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function roomPeers(room) {
  return [...(rooms.get(room)?.values() || [])];
}
wss.on("connection", ws => {
  ws.id = crypto.randomUUID();
  ws.room = null;
  ws.role = null;

  ws.on("message", raw => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.type === "join") {
      const room = String(msg.room || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      const role = msg.role === "sender" ? "sender" : "receiver";
      if (room.length < 4) return send(ws, { type: "error", message: "Mã phòng cần ít nhất 4 ký tự." });

      if (ws.room) {
        const old = rooms.get(ws.room);
        if (old) { old.delete(ws.id); if (!old.size) rooms.delete(ws.room); }
      }
      if (!rooms.has(room)) rooms.set(room, new Map());
      ws.room = room; ws.role = role;
      rooms.get(room).set(ws.id, ws);

      send(ws, { type: "joined", id: ws.id, room, role });
      for (const peer of roomPeers(room)) {
        if (peer.id !== ws.id) {
          send(ws, { type: "peer-joined", id: ws.id, role });
          send(peer, { type: "peer-joined", id: ws.id, role });
        }
      }
      return;
    }

    if (msg.type === "signal" && ws.room && msg.to) {
      const target = rooms.get(ws.room)?.get(msg.to);
      if (target) send(target, { type: "signal", from: ws.id, data: msg.data });
    }
  });

  ws.on("close", () => {
    if (!ws.room) return;
    const room = rooms.get(ws.room);
    if (!room) return;
    room.delete(ws.id);
    for (const peer of room.values()) send(peer, { type: "peer-left", id: ws.id });
    if (!room.size) rooms.delete(ws.room);
  });
});

const port = process.env.PORT || 3000;
server.listen(port, "0.0.0.0", () => console.log(`Wireless Mic listening on ${port}`));