// ── State ──────────────────────────────────────────────────────────────────
const PARTITION_SIZE = 40;
let allQuestions = [];
let partitions = [];        // [[q1..q40], [q41..q80], ...]
let currentPartition = 0;  // 0-indexed
let currentIndex = 0;      // within partition
let answers = [];           // per question: null | 'correct' | 'wrong' | 'skipped'
let shuffledOptions = [];   // per question shuffled answer array
let partitionDone = false;
let transitioning = false;

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  const res = await fetch('questions.json');
  allQuestions = await res.json();

  // Build partitions (5 × 40)
  for (let i = 0; i < allQuestions.length; i += PARTITION_SIZE) {
    partitions.push(allQuestions.slice(i, i + PARTITION_SIZE));
  }

  renderPartitionTabs();
  startPartition(0);
}

// ── Partition helpers ──────────────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function startPartition(idx) {
  currentPartition = idx;
  currentIndex = 0;
  partitionDone = false;

  const qs = partitions[idx];
  answers = new Array(qs.length).fill(null);
  shuffledOptions = qs.map(q => shuffle(q.answers));

  document.getElementById('summary').classList.add('hidden');
  document.getElementById('quiz-area').classList.remove('hidden');

  renderPartitionTabs();
  renderQuestion();
}

// ── Tabs ───────────────────────────────────────────────────────────────────
function renderPartitionTabs() {
  const wrap = document.getElementById('partition-tabs');
  wrap.innerHTML = '';
  partitions.forEach((_, i) => {
    const btn = document.createElement('button');
    btn.className = 'partition-tab';
    btn.textContent = `Партия ${i + 1}`;
    if (i === currentPartition) btn.classList.add('active');
    btn.addEventListener('click', () => {
      startPartition(i);
    });
    wrap.appendChild(btn);
  });
}

// ── Question render ────────────────────────────────────────────────────────
function renderQuestion() {
  const qs = partitions[currentPartition];
  const q = qs[currentIndex];
  const opts = shuffledOptions[currentIndex];
  const letters = ['A', 'B', 'C', 'D', 'E'];

  // Number
  document.getElementById('q-number').textContent =
    `Вопрос ${currentIndex + 1} / ${qs.length}  ·  Партия ${currentPartition + 1}`;

  // Text
  document.getElementById('q-text').textContent = q.question;

  // Answers
  const ansWrap = document.getElementById('answers');
  ansWrap.innerHTML = '';
  opts.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'answer-btn';
    btn.innerHTML = `<span class="letter">${letters[i]}</span><span>${opt.text}</span>`;
    btn.addEventListener('click', () => selectAnswer(btn, opt, i));
    ansWrap.appendChild(btn);
  });

  // Progress
  const answered = answers.filter(a => a !== null).length;
  const pct = (answered / qs.length) * 100;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-left').textContent =
    `${answered} из ${qs.length} отвечено`;
  document.getElementById('progress-right').textContent =
    `${Math.round(pct)}%`;
}

// ── Answer selection ───────────────────────────────────────────────────────
function selectAnswer(clickedBtn, opt, idx) {
  if (transitioning) return;
  const allBtns = document.querySelectorAll('.answer-btn');
  allBtns.forEach(b => b.disabled = true);

  const isCorrect = opt.correct;

  if (isCorrect) {
    clickedBtn.classList.add('correct');
    answers[currentIndex] = 'correct';
  } else {
    clickedBtn.classList.add('wrong');
    clickedBtn.classList.add('shake');
    answers[currentIndex] = 'wrong';
    // Reveal correct
    const opts = shuffledOptions[currentIndex];
    allBtns.forEach((btn, i) => {
      if (opts[i].correct) btn.classList.add('correct');
    });
  }

  // Auto-advance
  transitioning = true;
  setTimeout(() => {
    transitioning = false;
    advance();
  }, 800);
}

function advance() {
  const qs = partitions[currentPartition];
  if (currentIndex < qs.length - 1) {
    currentIndex++;
    renderQuestion();
  } else {
    showSummary();
  }
}

// ── Summary ────────────────────────────────────────────────────────────────
function showSummary() {
  partitionDone = true;
  document.getElementById('quiz-area').classList.add('hidden');
  document.getElementById('summary').classList.remove('hidden');

  const correct = answers.filter(a => a === 'correct').length;
  const wrong = answers.filter(a => a === 'wrong').length;
  const skipped = answers.filter(a => a === null).length;
  const total = partitions[currentPartition].length;

  document.getElementById('s-correct').textContent = correct;
  document.getElementById('s-wrong').textContent = wrong;
  document.getElementById('s-skipped').textContent = skipped;
  document.getElementById('s-score').textContent =
    `Результат: ${correct} из ${total} (${Math.round(correct/total*100)}%)`;

  renderPartitionTabs();
}

// ── Controls ───────────────────────────────────────────────────────────────
function restartCurrent() {
  startPartition(currentPartition);
}

function goToFirst() {
  startPartition(0);
}

function finishCurrent() {
  // Mark unanswered as skipped and show summary
  answers = answers.map(a => a === null ? 'skipped' : a);
  showSummary();
}

function nextPartition() {
  const next = (currentPartition + 1) % partitions.length;
  startPartition(next);
}

// ── Boot ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-restart').addEventListener('click', restartCurrent);
  document.getElementById('btn-first').addEventListener('click', goToFirst);
  document.getElementById('btn-finish').addEventListener('click', finishCurrent);
  document.getElementById('btn-next').addEventListener('click', nextPartition);

  init();
});
