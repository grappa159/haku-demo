'use strict';

const header = document.querySelector('.site-header');
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('#main-nav');
const mobileNav = window.matchMedia('(max-width: 850px)');

function setNavigationOpen(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

header.classList.add('nav-enhanced');
toggle.hidden = false;
toggle.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  setNavigationOpen(open);
  if (open) nav.querySelector('a').focus();
});

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !nav.classList.contains('open')) return;
  setNavigationOpen(false);
  const section = document.getElementById(link.hash.slice(1));
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
  setNavigationOpen(false);
  toggle.focus();
});

document.addEventListener('click', (event) => {
  if (!nav.contains(event.target) && !toggle.contains(event.target)) setNavigationOpen(false);
});

mobileNav.addEventListener('change', () => setNavigationOpen(false));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });

  document.body.classList.add('reveal-ready');
  document.querySelectorAll('.reveal').forEach((section) => observer.observe(section));
}

const filters = document.querySelector('.filters');
const dishList = document.querySelector('#dish-list');
const menuStatus = document.querySelector('#menu-status');
const buttons = [...filters.querySelectorAll('button')];
const panels = [...dishList.querySelectorAll('.menu-panel')];

dishList.classList.add('menu-enhanced');
panels.slice(1).forEach((panel) => { panel.hidden = true; });
filters.hidden = false;

function selectMenuCategory(button) {
  if (button.getAttribute('aria-pressed') === 'true') return;

  const selectedPanel = document.getElementById(button.getAttribute('aria-controls'));
  for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
  for (const panel of panels) {
    panel.hidden = panel !== selectedPanel;
    panel.classList.toggle('is-changing', !panel.hidden);
  }
  menuStatus.textContent = `Категория «${button.textContent.trim()}». Позиций: ${selectedPanel.querySelectorAll('.dish').length}.`;
}

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) selectMenuCategory(button);
});

const bookingForm = document.querySelector('#booking-form');
const bookingDate = document.querySelector('#booking-date');
const bookingTime = document.querySelector('#booking-time');
const bookingGuests = document.querySelector('#booking-guests');
const bookingHint = document.querySelector('#booking-hint');
const bookingResult = document.querySelector('#booking-result');

const restaurantClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23',
});

const visitDateFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC',
  day: 'numeric', month: 'long', year: 'numeric',
});

const minutesPerDay = 24 * 60;
const overnightHint = 'Время после полуночи относится к следующему календарному дню.';
// Closing hours can extend into the next calendar day.
const openingHours = [
  [13, 25], null, null, [18, 25], [18, 25], [18, 28], [18, 28],
];

function moscowNow() {
  const parts = Object.fromEntries(restaurantClock.formatToParts().map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function formatTime(minutes) {
  const hours = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
  const remainder = String(minutes % 60).padStart(2, '0');
  return `${hours}:${remainder}`;
}

function getTimes(date, now) {
  if (!date) return { times: [], hint: 'Укажите дату визита.' };
  const today = Date.parse(`${now.date}T00:00:00Z`);
  if (date.getTime() < today) return { times: [], hint: 'Выберите сегодняшнюю или будущую дату.' };

  const hours = openingHours[date.getUTCDay()];
  if (!hours) return { times: [], hint: 'В этот день бар закрыт. Выберите другую дату.' };

  const [opens, closes] = hours;
  const times = [];
  for (let minute = opens * 60; minute < closes * 60; minute += 30) {
    if (date.getTime() === today && minute <= now.minutes) continue;
    times.push(minute);
  }
  return { times, hint: times.length ? '' : 'Выберите другую дату.' };
}

function updateBookingTimes() {
  const now = moscowNow();
  const { times, hint } = getTimes(bookingDate.valueAsDate, now);
  const previous = bookingTime.value;

  bookingDate.min = now.date;
  bookingTime.replaceChildren(new Option('Выберите', ''), ...times.map((minute) => {
    const time = formatTime(minute);
    const label = minute >= minutesPerDay ? `${time} (+1 день)` : time;
    return new Option(label, String(minute));
  }));
  if (times.some((minute) => String(minute) === previous)) bookingTime.value = previous;
  bookingTime.setCustomValidity('');
  bookingHint.textContent = Number(bookingTime.value) >= minutesPerDay ? overnightHint : hint;
}

bookingDate.min = moscowNow().date;
bookingDate.value = bookingDate.min;
updateBookingTimes();
bookingForm.hidden = false;

bookingForm.addEventListener('input', (event) => {
  bookingResult.textContent = '';
  if (event.target === bookingDate) updateBookingTimes();
  if (event.target === bookingTime) {
    bookingTime.setCustomValidity('');
    bookingHint.textContent = Number(bookingTime.value) >= minutesPerDay ? overnightHint : '';
  }
});

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const selectedTime = bookingTime.value;
  updateBookingTimes();

  if (!bookingDate.reportValidity()) return;
  if (selectedTime !== bookingTime.value) {
    bookingTime.setCustomValidity('Выберите будущее время визита.');
    bookingTime.reportValidity();
    return;
  }
  if (!bookingTime.reportValidity() || !bookingGuests.reportValidity()) return;

  const minutes = Number(selectedTime);
  const visitDate = bookingDate.valueAsDate;
  if (minutes >= minutesPerDay) visitDate.setUTCDate(visitDate.getUTCDate() + 1);
  const guests = bookingGuests.selectedOptions[0].textContent;
  bookingResult.textContent = `Вы выбрали ${visitDateFormat.format(visitDate)} в ${formatTime(minutes)} МСК, ${guests}. Для бронирования `;

  const call = document.createElement('a');
  call.className = 'text-link';
  call.href = 'tel:+79316211515';
  call.textContent = 'позвоните в Haku';
  bookingResult.append(call, '.');
});
