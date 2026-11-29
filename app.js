// Регистрация Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => console.log('SW зарегистрирован!'))
    .catch(err => console.log('Ошибка SW:', err));
}

// Открытие / закрытие бокового меню
function toggleMenu() {
  const menu = document.getElementById('sideMenu'); // Исправлено с 'side-menu' на 'sideMenu'
  const overlay = document.getElementById('overlay');
  
  if (menu && overlay) {
    menu.classList.toggle('open');
    overlay.classList.toggle('active');
  }
}

// Переключение экранов и подсветка нижней панели
function showTab(tabId) {
  // Скрываем все страницы
  const pages = document.querySelectorAll('.page');
  pages.forEach(page => {
    page.style.display = 'none';
    page.classList.remove('active');
  });
  
  // Показываем нужную
  const selectedPage = document.getElementById(tabId);
  if (selectedPage) {
    selectedPage.style.display = 'block';
    selectedPage.classList.add('active');
  }
  
  // Автоматически подсвечиваем нужную кнопку в нижней панели
  const navButtons = document.querySelectorAll('.bottom-nav .nav-btn');
  navButtons.forEach(btn => btn.classList.remove('active'));

  // Сопоставляем вкладки с кнопками навигации
  let btnIndex = 0;
  if (tabId === 'tab-home') btnIndex = 0;
  else if (tabId === 'tab-info') btnIndex = 1;
  else if (tabId === 'tab-stories') btnIndex = 2;
  else if (tabId === 'tab-diary') btnIndex = 3;
  else if (tabId === 'tab-support') btnIndex = 4;

  if (navButtons[btnIndex]) {
    navButtons[btnIndex].classList.add('active');
  }
  
  // Возвращаем скролл наверх страницы
  window.scrollTo(0, 0);
}


// === ДНЕВНИК И ТРЕКЕР НАСТРОЕНИЯ ===

const STORAGE_KEY = 'telo_diary_entries';
let selectedMood = null;

const supportMessages = [
  "Мне жаль, что тебе сейчас непросто. Помни: плохие дни бывают, и это не делает тебя слабее. Ты важен — даже сейчас.",
  "Ты не обязан(а) справляться со всем в одиночку. Сделай глубокий вдох, выпей стакан воды и разреши себе немного отдохнуть.",
  "Твои чувства имеют значение. Если мысли давят слишком сильно, попробуй сделать упражнение на заземление во вкладке «Помощь рядом».",
  "Даже самый маленький шаг сегодня — это уже победа. Будь к себе чуть бережнее в этот момент."
];

// Выбор настроения
function selectMood(btn) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  selectedMood = {
    type: btn.dataset.mood,
    label: btn.dataset.label
  };

  const supportBox = document.getElementById('mood-support-box');
  const supportText = document.getElementById('mood-support-text');

  if (selectedMood.type === 'bad' || selectedMood.type === 'sad') {
    const randomMsg = supportMessages[Math.floor(Math.random() * supportMessages.length)];
    supportText.textContent = randomMsg;
    supportBox.style.display = 'block';
  } else {
    supportBox.style.display = 'none';
  }
}

// Сохранение новой записи
function addDiaryEntry() {
  const input = document.getElementById('diaryInput');
  const text = input.value.trim();

  if (!text && !selectedMood) {
    alert('Выберите настроение или напишите пару слов перед сохранением.');
    return;
  }

  const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

  const newEntry = {
    id: Date.now(),
    text: text,
    mood: selectedMood ? selectedMood.label : null,
    timestamp: new Date().toISOString()
  };

  entries.unshift(newEntry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));

  // Сброс формы после сохранения
  input.value = '';
  selectedMood = null;
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  
  const supportBox = document.getElementById('mood-support-box');
  if (supportBox) supportBox.style.display = 'none';

  renderDiaryEntries();
}

// Удаление записи
function deleteDiaryEntry(id) {
  if (!confirm('Точно удалить эту запись?')) return;
  
  let entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  entries = entries.filter(entry => entry.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  renderDiaryEntries();
}

// Определение заголовка дня ("Сегодня", "Вчера" или дата)
function getDayLabel(isoString) {
  const entryDate = new Date(isoString);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isSameDay = (d1, d2) => 
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  if (isSameDay(entryDate, today)) return 'Сегодня';
  if (isSameDay(entryDate, yesterday)) return 'Вчера';

  return entryDate.toLocaleDateString('ru-RU', { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  });
}

// Отрисовка всех записей на экране
function renderDiaryEntries() {
  const container = document.getElementById('diaryEntriesContainer');
  if (!container) return;

  const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

  if (entries.length === 0) {
    container.innerHTML = `
      <div class="info-card" style="text-align: center; opacity: 0.7;">
        <p>В дневнике пока пусто. Отметь настроение или сделай первую запись выше!</p>
      </div>`;
    return;
  }

  const grouped = {};
  entries.forEach(entry => {
    const label = getDayLabel(entry.timestamp);
    if (!grouped[label]) {
      grouped[label] = [];
    }
    grouped[label].push(entry);
  });

  let html = '';
  for (const [dayLabel, dayEntries] of Object.entries(grouped)) {
    html += `<h4 style="margin: 20px 0 10px 4px; color: #555;">${dayLabel}</h4>`;
    
    dayEntries.forEach(entry => {
      const time = new Date(entry.timestamp).toLocaleTimeString('ru-RU', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });

      const moodHtml = entry.mood 
        ? `<div class="entry-mood-badge">${escapeHTML(entry.mood)}</div>` 
        : '';

      const textHtml = entry.text 
        ? `<p style="white-space: pre-wrap; margin: 0;">${escapeHTML(entry.text)}</p>` 
        : '';

      html += `
        <div class="info-card" style="margin-bottom: 12px; position: relative;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 12px; color: #888;">
            <span>🕒 ${time}</span>
            <button onclick="deleteDiaryEntry(${entry.id})" style="background: none; border: none; color: #b55; cursor: pointer; font-size: 14px;">Удалить</button>
          </div>
          ${moodHtml}
          ${textHtml}
        </div>
      `;
    });
  }

  container.innerHTML = html;
}

// Защита от ввода HTML-тегов
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag]));
}

// Первичная отрисовка при загрузке приложения
document.addEventListener('DOMContentLoaded', renderDiaryEntries);

// === ОПРОС: «ДАВАЙ ПРОВЕРИМ ТВОИ ОТНОШЕНИЯ С ЕДОЙ» ===

const quizData = [
  { cat: "1. Эмоциональное состояние", q: "Часто ли ты испытываешь недовольство своим телом или внешностью?" },
  { cat: "1. Эмоциональное состояние", q: "Сравниваешь ли ты свою внешность с другими людьми?" },
  { cat: "1. Эмоциональное состояние", q: "Испытываешь ли чувство вины или тревоги после приёма пищи?" },
  { cat: "1. Эмоциональное состояние", q: "Занимают ли мысли о еде и внешности большую часть твоего времени?" },
  { cat: "1. Эмоциональное состояние", q: "Боишься ли ты изменений своего тела?" },
  { cat: "1. Эмоциональное состояние", q: "Зависит ли твоё настроение от того, насколько ты доволен(на) своей внешностью?" },
  { cat: "1. Эмоциональное состояние", q: "Испытываешь ли ты стыд из-за своих пищевых привычек?" },

  { cat: "2. Пищевое поведение", q: "Случается ли тебе намеренно пропускать приёмы пищи?" },
  { cat: "2. Пищевое поведение", q: "Избегаешь ли ты определённых продуктов из-за страха перед едой?" },
  { cat: "2. Пищевое поведение", q: "Испытываешь ли сильную тревогу, если не можешь придерживаться привычного режима питания?" },
  { cat: "2. Пищевое поведение", q: "Избегаешь ли ты совместных приёмов пищи с друзьями или семьёй?" },
  { cat: "2. Пищевое поведение", q: "Бывает ли у тебя ощущение потери контроля над питанием?" },
  { cat: "2. Пищевое поведение", q: "Случается ли скрывать от окружающих свои пищевые привычки?" },
  { cat: "2. Пищевое поведение", q: "Возникает ли у тебя желание компенсировать съеденное из-за чувства вины?" },

  { cat: "3. Физическое самочувствие", q: "Часто ли ты испытываешь слабость или усталость?" },
  { cat: "3. Физическое самочувствие", q: "Бывают ли у тебя головокружения?" },
  { cat: "3. Физическое самочувствие", q: "Часто ли ты мёрзнешь без очевидной причины?" },
  { cat: "3. Физическое самочувствие", q: "Замечаешь ли ты проблемы с пищеварением?" },
  { cat: "3. Физическое самочувствие", q: "Стало ли сложнее концентрироваться на учёбе или повседневных делах?" },
  { cat: "3. Физическое самочувствие", q: "Замечаешь ли ты нарушения сна?" },
  { cat: "3. Физическое самочувствие", q: "Изменилось ли состояние волос, кожи или ногтей?" },
  { cat: "3. Физическое самочувствие", q: "Замечаешь ли ты изменения менструального цикла (если применимо)?" },

  { cat: "4. Социальная жизнь", q: "Отказываешься ли ты от встреч с друзьями из-за ситуаций, связанных с едой?" },
  { cat: "4. Социальная жизнь", q: "Избегаешь ли фотографий из-за недовольства своей внешностью?" },
  { cat: "4. Социальная жизнь", q: "Замечаешь ли ты, что переживания о еде мешают учёбе, работе или общению?" },
  { cat: "4. Социальная жизнь", q: "Сложно ли тебе говорить с близкими о своих переживаниях, связанных с питанием?" }
];

let currentStep = 0;
let userAnswers = [];
let lastQuizResult = null;

function startQuiz() {
  currentStep = 0;
  userAnswers = [];
  lastQuizResult = null;

  const saveBtn = document.getElementById('quiz-save-btn');
  if (saveBtn) {
    saveBtn.textContent = 'Сохранить в дневник';
    saveBtn.disabled = false;
  }

  document.getElementById('quiz-start').style.display = 'none';
  document.getElementById('quiz-result').style.display = 'none';
  document.getElementById('quiz-body').style.display = 'block';
  renderQuestion();
}

function renderQuestion() {
  const item = quizData[currentStep];
  document.getElementById('quiz-category').textContent = item.cat;
  document.getElementById('quiz-counter').textContent = `${currentStep + 1} / ${quizData.length}`;
  document.getElementById('quiz-question').textContent = `${currentStep + 1}. ${item.q}`;

  const progress = (currentStep / quizData.length) * 100;
  document.getElementById('quiz-progress-fill').style.width = `${progress}%`;

  document.getElementById('quiz-back-btn').style.visibility = currentStep > 0 ? 'visible' : 'hidden';
}

function answerQuiz(points) {
  userAnswers[currentStep] = points;
  currentStep++;

  if (currentStep < quizData.length) {
    renderQuestion();
  } else {
    showQuizResult();
  }
}

function prevQuestion() {
  if (currentStep > 0) {
    currentStep--;
    renderQuestion();
  }
}

function showQuizResult() {
  const totalScore = userAnswers.reduce((sum, val) => sum + val, 0);
  const titleEl = document.getElementById('quiz-result-title');
  const textEl = document.getElementById('quiz-result-text');

  let title = '';
  let text = '';

  if (totalScore >= 27) {
    title = "Стоит обратить внимание на своё состояние";
    text = "Некоторые твои ответы могут указывать на сложности в отношениях с едой и собственным телом. Не игнорируй свои переживания. Попробуй поговорить с психологом или другим квалифицированным специалистом.";
  } else if (totalScore >= 13) {
    title = "Прислушайся к себе";
    text = "Возможно, ты иногда сталкиваешься с тревогой или недовольством своим телом. Обращай внимание на своё эмоциональное состояние. Если переживания повторяются или мешают повседневной жизни, стоит обратиться за поддержкой.";
  } else {
    title = "Заботься о себе";
    text = "Спасибо за прохождение опроса! Помни, что отсутствие отмеченных признаков не гарантирует отсутствия РПП. Если тебя что-то беспокоит, ты всегда можешь обратиться за помощью.";
  }

  lastQuizResult = { title, text };
  titleEl.textContent = title;
  textEl.textContent = text;

  document.getElementById('quiz-body').style.display = 'none';
  document.getElementById('quiz-result').style.display = 'block';
}

function saveQuizToDiary() {
  if (!lastQuizResult) return;

  const diaryText = `📝 Результат опроса «Отношения с едой»:\n${lastQuizResult.title}\n\n${lastQuizResult.text}`;
  
  const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  entries.unshift({
    id: Date.now(),
    text: diaryText,
    timestamp: new Date().toISOString()
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  renderDiaryEntries();

  const saveBtn = document.getElementById('quiz-save-btn');
  if (saveBtn) {
    saveBtn.textContent = '✓ Сохранено в дневник';
    saveBtn.disabled = true;
  }
}
