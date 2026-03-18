// ===== DOM Elements =====
const chatArea = document.getElementById('chatArea');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const resetBtn = document.getElementById('resetBtn');
const scoreBar = document.getElementById('scoreBar');
const scoreValue = document.getElementById('scoreValue');
const bkashSection = document.getElementById('bkashSection');
const bkashInput = document.getElementById('bkashInput');
const claimBtn = document.getElementById('claimBtn');
const winAmount = document.getElementById('winAmount');
const successSection = document.getElementById('successSection');
const successMessage = document.getElementById('successMessage');
const playAgainBtn = document.getElementById('playAgainBtn');
const inputArea = document.getElementById('inputArea');

let isTyping = false;
let hasWon = false;

// ===== Initialize Stars Background =====
function createStars() {
  const container = document.getElementById('bgStars');
  const starCount = 60;

  for (let i = 0; i < starCount; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    star.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      width: ${Math.random() * 3 + 1}px;
      height: ${Math.random() * 3 + 1}px;
      --duration: ${Math.random() * 3 + 2}s;
      --max-opacity: ${Math.random() * 0.6 + 0.2};
      animation-delay: ${Math.random() * 5}s;
    `;
    container.appendChild(star);
  }
}

createStars();

// ===== Chat Functions =====
function getTimeString() {
  return new Date().toLocaleTimeString('bn-BD', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });
}

function removeWelcome() {
  const welcome = chatArea.querySelector('.welcome-message');
  if (welcome) {
    welcome.style.opacity = '0';
    welcome.style.transform = 'translateY(-10px)';
    welcome.style.transition = 'all 0.3s ease';
    setTimeout(() => welcome.remove(), 300);
  }
}

function addUserMessage(text) {
  removeWelcome();
  const row = document.createElement('div');
  row.className = 'message-row user';
  row.innerHTML = `
    <div class="bubble user">
      ${escapeHtml(text)}
      <span class="time">${getTimeString()}</span>
    </div>
  `;
  chatArea.appendChild(row);
  scrollToBottom();
}

function addBotMessage(text) {
  const row = document.createElement('div');
  row.className = 'message-row bot';
  row.innerHTML = `
    <div class="bot-avatar">🧔</div>
    <div class="bubble bot">
      ${escapeHtml(text)}
      <span class="time">${getTimeString()}</span>
    </div>
  `;
  chatArea.appendChild(row);
  scrollToBottom();
}

function addErrorMessage(text) {
  const row = document.createElement('div');
  row.className = 'message-row bot';
  row.innerHTML = `
    <div class="bot-avatar">🧔</div>
    <div class="bubble bot error-bubble">
      ⚠️ ${escapeHtml(text)}
    </div>
  `;
  chatArea.appendChild(row);
  scrollToBottom();
}

function showTyping() {
  const typing = document.createElement('div');
  typing.className = 'typing-indicator';
  typing.id = 'typingIndicator';
  typing.innerHTML = `
    <div class="bot-avatar">🧔</div>
    <div class="typing-dots">
      <span></span><span></span><span></span>
    </div>
  `;
  chatArea.appendChild(typing);
  scrollToBottom();
}

function hideTyping() {
  const typing = document.getElementById('typingIndicator');
  if (typing) typing.remove();
}

function updateScore(score) {
  scoreBar.style.width = score + '%';
  scoreValue.textContent = score + '%';

  // Color changes based on score
  if (score >= 80) {
    scoreBar.style.background = 'linear-gradient(90deg, #2ecc71, #ffd700, #ff6b6b)';
  } else if (score >= 50) {
    scoreBar.style.background = 'linear-gradient(90deg, #00c9a7, #ffd700)';
  } else {
    scoreBar.style.background = 'linear-gradient(90deg, #00c9a7, #00a389)';
  }
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatArea.scrollTop = chatArea.scrollHeight;
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== Show Win Screen =====
function showWinScreen(amount) {
  hasWon = true;
  inputArea.style.display = 'none';
  bkashSection.style.display = 'flex';
  winAmount.textContent = `${amount} টাকা সালামি!`;
  createConfetti();
}

// ===== Confetti =====
function createConfetti() {
  const card = document.querySelector('.bkash-card');
  const colors = ['#ffd700', '#00c9a7', '#e91e8e', '#2ecc71', '#ff6b6b', '#00a389'];

  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.cssText = `
      left: ${Math.random() * 100}%;
      top: -10px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      --fall-duration: ${Math.random() * 2 + 1.5}s;
      animation-delay: ${Math.random() * 0.8}s;
      width: ${Math.random() * 8 + 4}px;
      height: ${Math.random() * 8 + 4}px;
    `;
    card.appendChild(piece);
  }
}

// ===== API Calls =====
async function sendMessage(text) {
  if (isTyping || !text.trim()) return;

  isTyping = true;
  sendBtn.disabled = true;
  addUserMessage(text);
  messageInput.value = '';
  messageInput.style.height = 'auto';

  showTyping();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    });

    hideTyping();

    if (!response.ok) {
      const err = await response.json();
      addErrorMessage(err.error || 'সমস্যা হয়েছে, আবার চেষ্টা করো!');
      return;
    }

    const data = await response.json();
    addBotMessage(data.message);
    updateScore(data.score);

    if (data.won) {
      setTimeout(() => showWinScreen(data.amount), 1500);
    }
  } catch (err) {
    hideTyping();
    addErrorMessage('সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। ইন্টারনেট চেক করো!');
  } finally {
    isTyping = false;
    sendBtn.disabled = false;
    messageInput.focus();
  }
}

async function claimSalami() {
  const number = bkashInput.value.trim();

  if (!/^01[3-9]\d{8}$/.test(number)) {
    bkashInput.style.borderColor = '#e91e8e';
    bkashInput.style.animation = 'shake 0.5s ease';
    setTimeout(() => {
      bkashInput.style.borderColor = '';
      bkashInput.style.animation = '';
    }, 500);
    return;
  }

  claimBtn.disabled = true;
  claimBtn.textContent = 'পাঠানো হচ্ছে...';

  try {
    const response = await fetch('/api/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bkashNumber: number })
    });

    const data = await response.json();

    if (data.success) {
      bkashSection.style.display = 'none';
      successSection.style.display = 'flex';
      successMessage.textContent = data.message;
    } else {
      addErrorMessage(data.error);
    }
  } catch (err) {
    addErrorMessage('সমস্যা হয়েছে, আবার চেষ্টা করো!');
  } finally {
    claimBtn.disabled = false;
    claimBtn.textContent = 'সালামি নাও! 🎁';
  }
}

async function resetGame() {
  try {
    await fetch('/api/reset', { method: 'POST' });
  } catch (e) {
    // ignore
  }

  // Reset UI
  hasWon = false;
  bkashSection.style.display = 'none';
  successSection.style.display = 'none';
  inputArea.style.display = 'block';
  bkashInput.value = '';
  updateScore(0);

  // Clear chat and show welcome
  chatArea.innerHTML = `
    <div class="welcome-message">
      <div class="welcome-icon">🌙✨</div>
      <h2>আস্সালামু আলাইকুম!</h2>
      <p>আমি সালামি চাচা। ঈদের সালামি চাও? আমাকে কনভিন্স করো কেন তুমি সালামি পাওয়ার যোগ্য! 😏</p>
      <div class="hint-chips">
        <button class="chip" data-msg="আস্সালামু আলাইকুম চাচা! ঈদ মোবারক! 🌙">ঈদ মোবারক বলো 🌙</button>
        <button class="chip" data-msg="চাচা আমি গরীব ছাত্র, সালামি দেন প্লিজ 🥺">গরীব ছাত্র কার্ড 🥺</button>
        <button class="chip" data-msg="চাচা, আমি সারা বছর ভালো ছিলাম! সালামি পাওয়ার যোগ্য আমি!">ভালো বাচ্চা কার্ড ⭐</button>
      </div>
    </div>
  `;

  messageInput.focus();
}

// ===== Event Listeners =====
sendBtn.addEventListener('click', () => sendMessage(messageInput.value));

messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage(messageInput.value);
  }
});

// Auto-resize textarea
messageInput.addEventListener('input', () => {
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
});

// Chip click handlers (using event delegation)
chatArea.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (chip) {
    const msg = chip.getAttribute('data-msg');
    if (msg) sendMessage(msg);
  }
});

resetBtn.addEventListener('click', resetGame);
claimBtn.addEventListener('click', claimSalami);
playAgainBtn.addEventListener('click', resetGame);

// bKash input: only numbers
bkashInput.addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '');
});

// Focus input on load
messageInput.focus();

// Add shake animation keyframes
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-8px); }
    40% { transform: translateX(8px); }
    60% { transform: translateX(-8px); }
    80% { transform: translateX(8px); }
  }
`;
document.head.appendChild(shakeStyle);
