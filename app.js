/* =============================================================
   TYPEQUEST — APP LOGIC  (with PayPal Premium)
   ============================================================= */

// ===== CONFIG =====
// Premium unlock: static-site friendly (PayPal link + code, no backend)
// Valid codes (plaintext) are sent by the owner after payment. Only hashes live here.
// Current codes: QUEST-2026-ALPHA / QUEST-2026-BETA / QUEST-2026-GAMMA
var CODE_HASHES = ["775f5ec1", "41adfd97", "77c5dd7e"];
var PAYMENT_URL = "https://www.paypal.com/ncp/payment/F7Y5J7URYJAY6";

function djb2(s) {
  var x = 5381;
  for (var i = 0; i < s.length; i++) { x = (((x << 5) + x) + s.charCodeAt(i)) >>> 0; }
  return ("00000000" + x.toString(16)).slice(-8);
}
function verifyUnlockCode() {
  var inp = document.getElementById('unlockCode');
  var msg = document.getElementById('unlockMsg');
  if (!inp) return;
  var raw = inp.value.trim().toUpperCase();
  if (raw && CODE_HASHES.indexOf(djb2(raw)) >= 0) {
    localStorage.setItem('tq_premium', 'true');
    state.premiumUnlocked = true;
    if (msg) msg.textContent = 'Unlocked! Loading your full report…';
    setTimeout(function () { location.reload(); }, 600);
  } else {
    if (msg) msg.textContent = 'Invalid code. Please check and retry.';
  }
}
// Backend (temporary Railway — switch to CF Worker /api/* once bound)
const API_BASE = 'https://typequest-mbti-production.up.railway.app';

const state = {
  current: 0,
  answers: {},
  currentType: null,    // 当前用户的 MBTI 类型
  premiumUnlocked: false,
};

const $ = (id) => document.getElementById(id);

/* ---------- Page switching ---------- */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Start test ---------- */
function startTest() {
  state.current = 0;
  state.answers = {};
  state.premiumUnlocked = false;
  showPage('test');
  renderQuestion();
  updateProgress();
}

/* ---------- Render question ---------- */
function renderQuestion() {
  const q = QUESTIONS[state.current];
  $('currentNum').textContent = state.current + 1;
  $('totalNum').textContent = QUESTIONS.length;
  $('questionText').textContent = q.text;

  const wrap = $('optionsWrap');
  wrap.innerHTML = '';
  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt.label;
    if (state.answers[q.id] === opt.value) btn.classList.add('selected');
    btn.addEventListener('click', () => selectOption(q.id, opt.value));
    wrap.appendChild(btn);
  });

  // Reset fade animation
  const card = $('questionCard');
  card.style.animation = 'none';
  card.offsetHeight;
  card.style.animation = '';

  $('btnPrev').style.visibility = state.current === 0 ? 'hidden' : 'visible';
  $('btnNext').textContent = state.current === QUESTIONS.length - 1 ? 'See Results ✨' : 'Next →';
  $('btnNext').disabled = !state.answers[q.id];
  $('btnNext').style.opacity = state.answers[q.id] ? '1' : '0.5';
}

/* ---------- Select option ---------- */
function selectOption(qid, value) {
  state.answers[qid] = value;
  const e = window.event;
  document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
  if (e && e.currentTarget) e.currentTarget.classList.add('selected');
  updateProgress();
  $('btnNext').disabled = false;
  $('btnNext').style.opacity = '1';
}

/* ---------- Progress bar ---------- */
function updateProgress() {
  const answered = Object.keys(state.answers).length;
  const pct = (answered / QUESTIONS.length) * 100;
  $('progressFill').style.width = pct + '%';
}

/* ---------- Nav ---------- */
function nextQuestion() {
  if (!state.answers[QUESTIONS[state.current].id]) return;
  if (state.current < QUESTIONS.length - 1) {
    state.current++;
    renderQuestion();
  } else {
    showLoadingAndResult();
  }
}
function prevQuestion() {
  if (state.current > 0) {
    state.current--;
    renderQuestion();
  }
}

/* ---------- Compute & show result ---------- */
function showLoadingAndResult() {
  showPage('loading');
  setTimeout(() => {
    const { type, breakdown } = computeResult();
    state.currentType = type;
    checkPremiumStatus();
    renderResult(type, breakdown);
    showPage('result');
    // 尝试加载 PayPal Smart Buttons
    initPayPalButtons(type);
  }, 1400);
}

function computeResult() {
  const scores = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  QUESTIONS.forEach(q => {
    const ans = state.answers[q.id];
    if (ans) scores[ans]++;
  });
  const breakdown = {
    EI: scores.E / (scores.E + scores.I) * 100,
    SN: scores.S / (scores.S + scores.N) * 100,
    TF: scores.T / (scores.T + scores.F) * 100,
    JP: scores.J / (scores.J + scores.P) * 100,
  };
  const type =
    (breakdown.EI >= 50 ? 'E' : 'I') +
    (breakdown.SN >= 50 ? 'S' : 'N') +
    (breakdown.TF >= 50 ? 'T' : 'F') +
    (breakdown.JP >= 50 ? 'J' : 'P');
  return { type, breakdown };
}

function checkPremiumStatus() {
  // 只认通过解锁码验证后写入的 localStorage 标记（不再用可伪造的 URL 参数）
  if (localStorage.getItem('tq_premium') === 'true') {
    state.premiumUnlocked = true;
  }
}

function renderResult(type, breakdown) {
  const p = TYPES[type];
  if (!p) return;

  $('resultType').textContent = type;
  $('resultName').textContent = p.name;
  $('resultTagline').textContent = p.tagline;

  // Dimensions
  const dims = [
    { key: 'EI', left: 'Introversion', right: 'Extraversion', pct: breakdown.EI },
    { key: 'SN', left: 'Intuition',    right: 'Sensing',     pct: breakdown.SN },
    { key: 'TF', left: 'Feeling',      right: 'Thinking',    pct: breakdown.TF },
    { key: 'JP', left: 'Perceiving',   right: 'Judging',     pct: breakdown.JP },
  ];
  const wrap = $('dimensionsWrap');
  wrap.innerHTML = '';
  dims.forEach(d => {
    const row = document.createElement('div');
    row.className = 'dim-row';
    row.innerHTML = `
      <div class="dim-label">
        <span class="dim-l">${d.left}</span>
        <span class="dim-r">${d.right}</span>
      </div>
      <div class="dim-bar">
        <div class="dim-marker" id="mk-${d.key}" style="left:${d.pct}%"></div>
      </div>`;
    wrap.appendChild(row);
  });

  // Free content
  $('strengthsList').innerHTML = p.strengths.map(s => `<li>${s}</li>`).join('');
  $('weaknessesList').innerHTML = p.weaknesses.map(w => `<li>${w}</li>`).join('');

  // Premium content
  $('careersList').innerHTML = p.careers.map(c => `<li>${c}</li>`).join('');
  $('relationshipText').textContent = p.relationship;

  // 生成 Growth Roadmap（从类型的 weaknesses 引申）
  const roadmap = p.weaknesses.slice(0, 3).map(w => `Work on "${w}" — journal 3 small wins this week`);
  $('roadmapList').innerHTML = roadmap.map(r => `<li>${r}</li>`).join('');

  // 付费墙显示/隐藏
  if (state.premiumUnlocked) {
    $('premiumLocked').style.display = 'none';
    $('premiumContent').style.display = 'block';
  } else {
    $('premiumLocked').style.display = 'block';
    $('premiumContent').style.display = 'none';
  }
}

/* ---------- PayPal Smart Buttons ---------- */
let paypalLoaded = false;

async function initPayPalButtons(type) {
  try {
    if (state.premiumUnlocked) return;
    // 1. 从后端拿 PayPal client_id
    const configRes = await fetch(`${API_BASE}/api/config`);
    if (!configRes.ok) throw new Error('Backend unreachable');
    const { paypal_client_id } = await configRes.json();
    if (!paypal_client_id) {
      showPayPalHint('PayPal 未配置。');
      return;
    }
    // 2. 动态加载 PayPal JS SDK
    await loadPayPalSDK(paypal_client_id);
    paypalLoaded = true;
    // 3. 渲染 Smart Buttons
    renderPayPalButtons(type);
  } catch (err) {
    console.warn('PayPal init failed:', err.message);
    showPayPalHint('支付服务暂不可用。');
  }
}

function loadPayPalSDK(clientId) {
  return new Promise((resolve, reject) => {
    if (window.paypal) return resolve();
    const script = document.createElement('script');
    script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD&intent=capture&components=buttons&disable-funding=card`;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('PayPal SDK load failed'));
    document.head.appendChild(script);
  });
}

function renderPayPalButtons(type) {
  const container = $('paypal-button-container');
  if (!container || !window.paypal) return;
  container.innerHTML = '';

  // 一次性购买（$4.99）
  window.paypal.Buttons({
    style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'pay' },

    createOrder: async () => {
      const res = await fetch(`${API_BASE}/api/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ typeId: type }),
      });
      if (!res.ok) throw new Error('Create order failed');
      const { orderId } = await res.json();
      return orderId;
    },

    onApprove: async (data) => {
      // 后端验证 capture
      const res = await fetch(`${API_BASE}/api/capture-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: data.orderID }),
      });
      const result = await res.json();
      if (result.success) {
        unlockPremium();
      } else {
        alert('Payment verification failed. Please contact support.');
      }
    },

    onError: (err) => {
      console.error('PayPal error:', err);
      alert('PayPal encountered an error. Please try again.');
    },
  }).render('#paypal-button-container');
}

function unlockPremium() {
  state.premiumUnlocked = true;
  localStorage.setItem('tq_premium', 'true');
  $('premiumLocked').style.display = 'none';
  $('premiumContent').style.display = 'block';
  window.scrollTo({ top: document.querySelector('.premium-content').offsetTop - 60, behavior: 'smooth' });
}

function showPayPalHint(msg) {
  const container = $('paypal-button-container');
  if (container) {
    container.innerHTML = `<div style="text-align:center;padding:16px;color:#6b6e8a;font-size:13px;border:1px dashed #22224a;border-radius:12px;">${msg}</div>`;
  }
}

/* ---------- Share ---------- */
function shareResult() {
  const type = $('resultType').textContent;
  const name = $('resultName').textContent;
  const text = `I'm ${type} — ${name}! Take the TypeQuest personality test to find your type too. ✦`;
  if (navigator.share) {
    navigator.share({ title: 'TypeQuest Result', text, url: location.href }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text + ' ' + location.href);
    alert('Result copied to clipboard! Paste anywhere to share.');
  }
}

/* ---------- Retake ---------- */
function retakeTest() {
  startTest();
}

/* ---------- Build 16 types grid ---------- */
function buildTypesGrid() {
  const grid = $('typesGrid');
  if (!grid) return;
  Object.entries(TYPES).forEach(([code, p]) => {
    const card = document.createElement('div');
    card.className = 'type-card';
    card.innerHTML = `<div class="code">${code}</div><div class="role">${p.name}</div>`;
    card.addEventListener('click', () => {
      alert(`${code} — ${p.name}\n\n${p.tagline}\n\n(Full profiles available after taking the test!)`);
    });
    grid.appendChild(card);
  });
}

/* ---------- Init ---------- */
buildTypesGrid();

/* ---------- Share card (growth/viral) ---------- */
function generateShareCard() {
  const code = state.currentType;
  if (!code || !TYPES[code]) return;
  const p = TYPES[code];
  const canvas = document.getElementById('shareCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  // background gradient
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0e1430'); g.addColorStop(1, '#1b2352');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // gold border
  ctx.strokeStyle = '#d9b86f'; ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  ctx.textAlign = 'center';
  // brand
  ctx.fillStyle = '#d9b86f'; ctx.font = '600 26px Georgia';
  ctx.fillText('TYPEQUEST', W/2, 100);
  ctx.font = '18px Georgia'; ctx.fillStyle = '#a8a6c8';
  ctx.fillText('Discover your true personality', W/2, 140);

  // big type code
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 150px Georgia';
  ctx.fillText(code, W/2, 330);

  // name
  ctx.fillStyle = '#d9b86f'; ctx.font = 'italic 42px Georgia';
  ctx.fillText(p.name, W/2, 410);

  // tagline (wrap)
  ctx.fillStyle = '#e8e6f5'; ctx.font = '26px Georgia';
  wrapText(ctx, p.tagline, W/2, 480, W - 140, 40);

  // divider
  ctx.strokeStyle = 'rgba(217,184,111,.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, 720); ctx.lineTo(W-120, 720); ctx.stroke();

  // CTA watermark
  ctx.fillStyle = '#d9b86f'; ctx.font = 'bold 28px Georgia';
  ctx.fillText('Find your type — free test', W/2, 800);
  ctx.fillStyle = '#a8a6c8'; ctx.font = '22px Georgia';
  ctx.fillText('mbti.879879.xyz', W/2, 845);

  // download
  try {
    const link = document.createElement('a');
    link.download = 'typequest-' + code + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (e) { console.warn('share card download failed', e); }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  let line = '', yy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line + words[i] + ' ';
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, yy); line = words[i] + ' '; yy += lineHeight;
    } else { line = test; }
  }
  ctx.fillText(line.trim(), x, yy);
}
