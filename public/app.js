
const $ = id => document.getElementById(id);

let role = "sender";
let socket = null;
let micInputStream = null;
let localStream = null;
let audioContext = null;
let gainNode = null;
let sourceNode = null;

let peers = new Map();
let peerIds = new Set();
let joined = false;
let micOn = false;
let monitorOn = false;

const iceServers = [
  { urls: "stun:stun.l.google.com:19302" }
];

function setStatus(s, good = false) {
  $("status").textContent = s;
  $("status").style.background = good ? "#14543f" : "#303b4c";
}

function wsUrl() {
  return (location.protocol === "https:" ? "wss://" : "ws://") + location.host;
}

function send(data) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  }
}

function setRole(next) {
  if (role === next) return;

  if (micOn) stopMic();
  if (monitorOn) stopMonitor();

  role = next;

  $("senderMode").classList.toggle("active", role === "sender");
  $("receiverMode").classList.toggle("active", role === "receiver");
  $("monitorMode").classList.toggle("active", role === "monitor");

  $("micPanel").classList.toggle("hidden", role !== "sender");
  $("receiverPanel").classList.toggle("hidden", role !== "receiver");
  $("monitorPanel").classList.toggle("hidden", role !== "monitor");

  $("micToggle").disabled = role !== "sender" || !joined;
}

$("senderMode").onclick = () => setRole("sender");
$("receiverMode").onclick = () => setRole("receiver");
$("monitorMode").onclick = () => setRole("monitor");

$("randomRoom").onclick = () => {
  $("room").value = Math.random().toString(36).slice(2, 8).toUpperCase();
};

$("gain").oninput = () => {
  $("gainValue").textContent = $("gain").value + "%";
  if (gainNode) {
    gainNode.gain.value = Number($("gain").value) / 100;
  }
};

$("volume").oninput = () => {
  $("volumeValue").textContent = $("volume").value + "%";
  $("remoteAudio").volume = Number($("volume").value) / 100;
};

$("enableAudio").onclick = async () => {
  try {
    await $("remoteAudio").play();
    $("receiverLabel").textContent = "Đã bật phát âm thanh";
  } catch (e) {
    $("receiverLabel").textContent = "Chạm lại để cho phép phát âm thanh";
  }
};

// Tạo luồng micro đã qua điều chỉnh âm lượng
async function ensureMic() {
  if (localStream && micInputStream) return;

  micInputStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: false
    },
    video: false
  });

  audioContext = new (window.AudioContext || window.webkitAudioContext)();

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  sourceNode = audioContext.createMediaStreamSource(micInputStream);
  gainNode = audioContext.createGain();

  gainNode.gain.value = Number($("gain").value) / 100;

  const destination = audioContext.createMediaStreamDestination();

  sourceNode.connect(gainNode);
  gainNode.connect(destination);

  localStream = destination.stream;
}

// Giải phóng micro và bộ xử lý âm thanh
async function releaseAudio() {
  if (micInputStream) {
    micInputStream.getTracks().forEach(track => track.stop());
    micInputStream = null;
  }

  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }

  sourceNode = null;
  gainNode = null;

  if (audioContext) {
    const ctx = audioContext;
    audioContext = null;
    try {
      await ctx.close();
    } catch (e) {}
  }
}

// Bật micro để truyền sang thiết bị khác
async function startMic() {
  if (!navigator.mediaDevices?.getUserMedia) {
    alert("Trình duyệt không hỗ trợ micro. Hãy mở ứng dụng bằng HTTPS.");
    return;
  }

  try {
    await ensureMic();

    micOn = true;

    $("micToggle").classList.add("on");
    $("micToggle").textContent = "⏹️";
    $("micLabel").textContent = "Micro đang bật";
    $("meterLabel").textContent = "Đang truyền âm thanh";

    for (const id of peerIds) {
      await createPeer(id);
    }
  } catch (e) {
    alert("Không thể mở micro. Hãy kiểm tra quyền sử dụng micro của trình duyệt.");
    await releaseAudio();
  }
}

async function stopMic() {
  micOn = false;

  $("micToggle").classList.remove("on");
  $("micToggle").textContent = "🎙️";
  $("micLabel").textContent = "Micro đang tắt";
  $("meterLabel").textContent = "Đang tắt truyền âm thanh";

  for (const pc of peers.values()) {
    pc.close();
  }

  peers.clear();
  await releaseAudio();
  renderPeers();
}

$("micToggle").onclick = () => {
  if (micOn) stopMic();
  else startMic();
};

// Chế độ một điện thoại: nghe micro qua tai nghe
async function startMonitor() {
  if (!navigator.mediaDevices?.getUserMedia) {
    alert("Trình duyệt không hỗ trợ micro. Hãy mở ứng dụng bằng HTTPS.");
    return;
  }

  try {
    await ensureMic();

    const audio = $("localMonitorAudio");
    audio.srcObject = localStream;
    audio.volume = 1;

    if (audioContext?.state === "suspended") {
      await audioContext.resume();
    }

    await audio.play();

    monitorOn = true;

    $("monitorLabel").textContent = "Đang nghe micro trên điện thoại này";
    $("monitorStart").classList.add("hidden");
    $("monitorStop").classList.remove("hidden");
  } catch (e) {
    $("monitorLabel").textContent = "Chưa bật được âm thanh. Hãy thử lại.";
    alert("Không thể bật tự nghe. Hãy kiểm tra quyền micro và thử chạm nút lần nữa.");
    await releaseAudio();
  }
}

async function stopMonitor() {
  monitorOn = false;

  const audio = $("localMonitorAudio");
  audio.pause();
  audio.srcObject = null;

  await releaseAudio();

  $("monitorLabel").textContent = "Đã tắt tự nghe";
  $("monitorStart").classList.remove("hidden");
  $("monitorStop").classList.add("hidden");
}

$("monitorStart").onclick = startMonitor;
$("monitorStop").onclick = stopMonitor;

// Kết nối phòng
async function connect() {
  const room = $("room").value.toUpperCase().replace(/[^A-Z0-9]/g, "");

  if (room.length < 4) {
    alert("Mã phòng cần ít nhất 4 ký tự.");
    return;
  }

  $("connect").disabled = true;
  setStatus("Đang kết nối...");

  try {
    socket = new WebSocket(wsUrl());

    socket.onopen = () => {
      send({ type: "join", room, role });
    };

    socket.onmessage = async ev => {
      const m = JSON.parse(ev.data);

      if (m.type === "joined") {
        joined = true;

        setStatus("Đã vào phòng " + m.room, true);

        $("connect").classList.add("hidden");
        $("disconnect").classList.remove("hidden");

        $("micToggle").disabled = role !== "sender";

        $("connectionHint").textContent =
          "Đã kết nối máy chủ ghép nối. Hãy mở thiết bị còn lại cùng mã phòng.";
      }

      if (m.type === "error") {
        alert(m.message);
        disconnect();
      }

      if (m.type === "peer-joined") {
        peerIds.add(m.id);
        renderPeers();

        if (role === "sender" && localStream && micOn) {
          await createPeer(m.id);
        }
      }

      if (m.type === "signal") {
        await handleSignal(m.from, m.data);
      }

      if (m.type === "peer-left") {
        closePeer(m.id);
        renderPeers();
      }
    };

    socket.onerror = () => {
      setStatus("Lỗi kết nối");
      $("connect").disabled = false;
    };

    socket.onclose = () => {
      if (joined) disconnect(false);
    };
  } catch (e) {
    setStatus("Không kết nối được");
    $("connect").disabled = false;
  }
}

// Tạo kết nối WebRTC
async function createPeer(id) {
  if (!localStream || peers.has(id)) return;

  const pc = new RTCPeerConnection({ iceServers });
  peers.set(id, pc);

  localStream.getTracks().forEach(track => {
    pc.addTrack(track, localStream);
  });

  pc.onicecandidate = e => {
    if (e.candidate) {
      send({
        type: "signal",
        to: id,
        data: { candidate: e.candidate }
      });
    }
  };

  pc.onconnectionstatechange = renderPeers;

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);

  send({
    type: "signal",
    to: id,
    data: { description: pc.localDescription }
  });

  renderPeers();
}

// Nhận tín hiệu WebRTC
async function handleSignal(id, data) {
  let pc = peers.get(id);

  if (role === "receiver" && !pc) {
    pc = new RTCPeerConnection({ iceServers });
    peers.set(id, pc);

    pc.ontrack = e => {
      $("remoteAudio").srcObject = e.streams[0];
      $("receiverLabel").textContent = "Đã nhận tín hiệu micro";

      $("remoteAudio").play().catch(() => {
        $("receiverLabel").textContent = "Hãy bấm Bật âm thanh";
      });
    };

    pc.onicecandidate = e => {
      if (e.candidate) {
        send({
          type: "signal",
          to: id,
          data: { candidate: e.candidate }
        });
      }
    };

    pc.onconnectionstatechange = renderPeers;
  }

  if (!pc) return;

  if (data.description) {
    await pc.setRemoteDescription(data.description);

    if (data.description.type === "offer") {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      send({
        type: "signal",
        to: id,
        data: { description: pc.localDescription }
      });
    }
  } else if (data.candidate) {
    try {
      await pc.addIceCandidate(data.candidate);
    } catch (e) {}
  }

  renderPeers();
}

function closePeer(id) {
  const pc = peers.get(id);

  if (pc) pc.close();

  peers.delete(id);
  peerIds.delete(id);
}

function renderPeers() {
  const ids = [...peers.keys()];

  $("peers").innerHTML = ids.length
    ? ids.map(id =>
        `<li>Thiết bị ${id.slice(0, 6)} • ${peers.get(id).connectionState || "đang ghép nối"}</li>`
      ).join("")
    : '<li class="hint">Đang chờ thiết bị khác...</li>';
}

// Ngắt kết nối
async function disconnect(update = true) {
  joined = false;
  micOn = false;

  for (const id of [...peers.keys()]) {
    closePeer(id);
  }

  peerIds.clear();

  if (monitorOn) {
    await stopMonitor();
  } else {
    await releaseAudio();
  }

  $("remoteAudio").pause();
  $("remoteAudio").srcObject = null;

  if (socket) {
    const s = socket;
    socket = null;
    s.close();
  }

  $("connect").classList.remove("hidden");
  $("connect").disabled = false;
  $("disconnect").classList.add("hidden");

  $("micToggle").disabled = true;
  $("micToggle").classList.remove("on");
  $("micToggle").textContent = "🎙️";

  $("micLabel").textContent = "Kết nối trước khi bật micro";
  $("meterLabel").textContent = "Micro đang tắt";
  $("receiverLabel").textContent = "Đang chờ micro...";

  $("peers").innerHTML = '<li class="hint">Chưa có thiết bị nào.</li>';

  if (update) setStatus("Đã ngắt kết nối");
}

$("connect").onclick = connect;
$("disconnect").onclick = () => disconnect();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
