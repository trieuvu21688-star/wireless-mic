const $ = id => document.getElementById(id);
let role = "sender", socket = null, localStream = null, audioContext = null, gainNode = null, sourceNode = null;
let peers = new Map(), peerIds = new Set(), joined = false, micOn = false;
const iceServers = [{urls:"stun:stun.l.google.com:19302"}];

function setStatus(s, good=false){$("status").textContent=s;$("status").style.background=good?"#14543f":"#303b4c"}
function wsUrl(){return (location.protocol==="https:"?"wss://":"ws://")+location.host}
function send(data){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data))}
function setRole(next){
  role=next;$("senderMode").classList.toggle("active",role==="sender");$("receiverMode").classList.toggle("active",role==="receiver");
  $("micPanel").classList.toggle("hidden",role!=="sender");$("receiverPanel").classList.toggle("hidden",role!=="receiver");
}
$("senderMode").onclick=()=>setRole("sender");$("receiverMode").onclick=()=>setRole("receiver");
$("randomRoom").onclick=()=>{$("room").value=Math.random().toString(36).slice(2,8).toUpperCase()};
$("gain").oninput=()=>{$("gainValue").textContent=$("gain").value+"%";if(gainNode)gainNode.gain.value=Number($("gain").value)/100};
$("volume").oninput=()=>{$("volumeValue").textContent=$("volume").value+"%";$("remoteAudio").volume=Number($("volume").value)/100};
$("enableAudio").onclick=async()=>{try{await $("remoteAudio").play();$("receiverLabel").textContent="Đã bật phát âm thanh"}catch(e){$("receiverLabel").textContent="Chạm lại để cho phép phát âm thanh"}};

async function connect(){
  const room=$("room").value.toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(room.length<4){alert("Mã phòng cần ít nhất 4 ký tự.");return}
  $("connect").disabled=true;setStatus("Đang kết nối...");
  try{
    socket=new WebSocket(wsUrl());
    socket.onopen=()=>send({type:"join",room,role});
    socket.onmessage=async ev=>{const m=JSON.parse(ev.data);
      if(m.type==="joined"){joined=true;setStatus("Đã vào phòng "+m.room,true);$("connect").classList.add("hidden");$("disconnect").classList.remove("hidden");$("micToggle").disabled=role!=="sender";$("connectionHint").textContent="Đã kết nối máy chủ ghép nối. Hãy mở thiết bị còn lại cùng mã phòng."}
      if(m.type==="error"){alert(m.message);disconnect()}
      if(m.type==="peer-joined"){peerIds.add(m.id);renderPeers();if(role==="sender"&&localStream)await createPeer(m.id)}
      if(m.type==="signal")await handleSignal(m.from,m.data);
      if(m.type==="peer-left"){closePeer(m.id);renderPeers()}
    };
    socket.onerror=()=>{setStatus("Lỗi kết nối");$("connect").disabled=false};
    socket.onclose=()=>{if(joined)disconnect(false)};
  }catch(e){setStatus("Không kết nối được");$("connect").disabled=false}
}
async function ensureMic(){
  if(localStream)return;
  localStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false},video:false});
  audioContext=new (window.AudioContext||window.webkitAudioContext)();
  sourceNode=audioContext.createMediaStreamSource(captureStream);gainNode=audioContext.createGain();gainNode.gain.value=Number($("gain").value)/100;
  const destination=audioContext.createMediaStreamDestination();sourceNode.connect(gainNode);gainNode.connect(destination);
  localStream=destination.stream;
}
async function startMic(){
  if(!navigator.mediaDevices?.getUserMedia){alert("Trình duyệt không hỗ trợ micro. Hãy mở bằng HTTPS.");return}
  try{
    await ensureMic();micOn=true;$("micToggle").classList.add("on");$("micLabel").textContent="Micro đang bật";$("meterLabel").textContent="Đang truyền âm thanh";
    $("micToggle").textContent="⏹️";
    for(const id of peerIds)await createPeer(id);
  }catch(e){alert("Không thể mở micro. Hãy cấp quyền sử dụng micro cho trình duyệt.");}
}
function stopMic(){
  micOn=false;$("micToggle").classList.remove("on");$("micToggle").textContent="🎙️";$("micLabel").textContent="Micro đang tắt";$("meterLabel").textContent="Đang tắt truyền âm thanh";
  for(const [id,pc] of peers){pc.close();}peers.clear();renderPeers();
}
$("micToggle").onclick=()=>micOn?stopMic():startMic();

async function createPeer(id){
  if(!localStream||peers.has(id))return;
  const pc=new RTCPeerConnection({iceServers});peers.set(id,pc);
  localStream.getTracks().forEach(t=>pc.addTrack(t,localStream));
  pc.onicecandidate=e=>{if(e.candidate)send({type:"signal",to:id,data:{candidate:e.candidate}})};
  pc.onconnectionstatechange=()=>{renderPeers()};
  const offer=await pc.createOffer();await pc.setLocalDescription(offer);
  send({type:"signal",to:id,data:{description:pc.localDescription}});
  renderPeers();
}
async function handleSignal(id,data){
  let pc=peers.get(id);
  if(role==="receiver"&&!pc){
    pc=new RTCPeerConnection({iceServers});peers.set(id,pc);
    pc.ontrack=e=>{$("remoteAudio").srcObject=e.streams[0];$("receiverLabel").textContent="Đã nhận tín hiệu micro";$("remoteAudio").play().catch(()=>{})};
    pc.onicecandidate=e=>{if(e.candidate)send({type:"signal",to:id,data:{candidate:e.candidate}})};
    pc.onconnectionstatechange=()=>renderPeers();
  }
  if(!pc)return;
  if(data.description){
    await pc.setRemoteDescription(data.description);
    if(data.description.type==="offer"){
      const answer=await pc.createAnswer();await pc.setLocalDescription(answer);
      send({type:"signal",to:id,data:{description:pc.localDescription}});
    }
  }else if(data.candidate){try{await pc.addIceCandidate(data.candidate)}catch(e){}}
  renderPeers();
}
function closePeer(id){const pc=peers.get(id);if(pc)pc.close();peers.delete(id);peerIds.delete(id)}
function renderPeers(){
  const ids=[...peers.keys()];
  $("peers").innerHTML=ids.length?ids.map(id=>`<li>Thiết bị ${id.slice(0,6)} • ${peers.get(id).connectionState||"đang ghép nối"}</li>`).join(""):'<li class="hint">Đang chờ thiết bị khác...</li>';
}
function disconnect(update=true){
  joined=false;micOn=false;
  for(const id of [...peerIds])closePeer(id);
  if(localStream){localStream.getTracks().forEach(t=>t.stop());localStream=null}\n  if(captureStream){captureStream.getTracks().forEach(t=>t.stop());captureStream=null}
  if(audioContext){audioContext.close().catch(()=>{});audioContext=null}
  if(socket){const s=socket;socket=null;s.close()}
  $("remoteAudio").srcObject=null;$("connect").classList.remove("hidden");$("connect").disabled=false;$("disconnect").classList.add("hidden");
  $("micToggle").disabled=true;$("micToggle").classList.remove("on");$("micToggle").textContent="🎙️";
  $("micLabel").textContent="Kết nối trước khi bật micro";$("receiverLabel").textContent="Đang chờ micro...";
  $("peers").innerHTML='<li class="hint">Chưa có thiết bị nào.</li>';
  if(update)setStatus("Đã ngắt kết nối");
}
$("connect").onclick=connect;$("disconnect").onclick=()=>disconnect();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
