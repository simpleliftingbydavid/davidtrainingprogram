import { appVersionLabel } from './app-version.js';
import { NUTRITION_ENABLED } from './features.js';
import { I18N_PUBLIC, bindLangSwitch, langSwitchMarkup, t } from './i18n.js';
import { installFieldLabels } from './field-labels.js';

const ICONS = Object.freeze({
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5V20H4z"/><path d="M9 20v-6h6v6"/></svg>',
  training: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 7.5v9M17.5 7.5v9M3.5 10v4M20.5 10v4M6.5 12h11"/></svg>',
  nutrition: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c5-3 7-7.2 7-12.5C14.2 8.5 10.2 10.8 9 15c-.8-3.2.2-6.2 3-9-4.7.3-7 3.2-7 7 0 4.4 3 7 7 8Z"/><path d="M9 15c1.8-1.7 4-3 7-4"/></svg>',
  habits: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.3 2.4 2.4 4.6-5.2"/></svg>',
  progress: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 17 5-5 4 3 7-8"/><path d="M15 7h5v5"/></svg>',
  review: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h5"/><circle cx="17" cy="17" r="3"/></svg>',
  programs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/></svg>',
  students: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20c.4-4 2.2-6 5.5-6s5.1 2 5.5 6"/><circle cx="17" cy="9" r="2"/><path d="M15.5 14.5c3.3-.6 5 1.2 5 4.5"/></svg>',
  collapse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>',
  account: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21c.5-5 2.8-7.5 7-7.5s6.5 2.5 7 7.5"/></svg>',
});

const NAV_ITEMS = Object.freeze({
  student: Object.freeze([
    { id: 'home', key: 'shell.nav.home', href: 'home.html' },
    { id: 'training', key: 'shell.nav.training', href: 'client.html' },
    { id: 'nutrition', key: 'shell.nav.nutrition', href: 'nutrition.html' },
    { id: 'habits', key: 'shell.nav.habits', href: 'habits.html' },
    { id: 'progress', key: 'shell.nav.progress', href: 'progress-photos.html' },
  ]),
  // Công cụ của coach nằm dưới từng mục (audit 2026-11-13: thay hàng nút cũ ở đầu trang coach).
  coach: Object.freeze([
    { id: 'programs', key: 'shell.nav.programs', shortKey: 'shell.nav.programsShort', href: 'program-library.html', tools: [
      { key: 'shell.tool.dosePlanner', href: 'dose-planner.html' },
      { key: 'shell.tool.programLibrary', href: 'program-library.html' },
      { key: 'shell.tool.templates', href: 'templates.html' },
    ] },
    { id: 'nutrition', key: 'shell.nav.nutrition', href: 'coach.html?focus=nutrition#student-groups', tools: [
      { key: 'shell.tool.coachDishes', href: 'coach-dishes.html' },
      { key: 'shell.tool.labelFoods', href: 'label-foods.html' },
      { key: 'shell.tool.mealPlanIntake', href: 'meal-plan-intake.html' },
      { key: 'shell.tool.nutritionReview', href: 'nutrition-review.html' },
    ] },
    { id: 'students', key: 'shell.nav.students', href: 'coach.html?focus=students#student-groups', tools: [
      { key: 'shell.tool.overview', href: 'overview.html' },
    ] },
  ]),
});

/** Các mục của thanh điều hướng, chữ theo ngôn ngữ đang dùng. Mỗi lần gọi trả về bản sao.
 *  Mục Dinh dưỡng chỉ có khi tính năng đang bật (features.js). */
export function appShellItems(role, { nutrition = NUTRITION_ENABLED } = {}) {
  const withLabel = (entry) => ({ ...entry, label: t(entry.key) });
  return (NAV_ITEMS[role] || []).filter((item) => nutrition || item.id !== 'nutrition').map((item) => ({ ...withLabel(item), ...(item.tools ? { tools: item.tools.map(withLabel) } : {}) }));
}

/** Tên file của trang đang mở, để đánh dấu công cụ đang chọn. */
export function shellPageFile(pathname = '') {
  return String(pathname).split('?')[0].split('#')[0].split('/').pop() || '';
}

const toolLinks = (tools, page, className) => tools.map((tool) => {
  const current = tool.href === page;
  return `<a class="${className}${current ? ' active' : ''}" href="${tool.href}" ${current ? 'aria-current="page"' : ''} data-i18n="${tool.key}">${tool.label}</a>`;
}).join('');

/** Thanh bên: mỗi mục kèm các công cụ của nó. */
function sideNavMarkup(items, active, page) {
  return `<nav class="app-shell-side-links" aria-label="${t('shell.nav.label')}" data-i18n-aria-label="shell.nav.label">${items.map((item) => `
    <a class="app-shell-link${item.id === active ? ' active' : ''}" href="${item.href}" ${item.id === active ? 'aria-current="page"' : ''} data-shell-destination="${item.id}">
      <span class="app-shell-icon">${ICONS[item.id]}</span><span class="app-shell-label" data-i18n="${item.key}">${item.label}</span>
    </a>${item.tools?.length ? `<div class="app-shell-tools" data-shell-tools="${item.id}">${toolLinks(item.tools, page, 'app-shell-tool')}</div>` : ''}`).join('')}</nav>`;
}

// `short`: thanh dưới trên điện thoại, chỗ hẹp: mục nào có shortKey thì dùng nhãn ngắn.
function navMarkup(items, active, className, short = false) {
  return `<nav class="${className}" aria-label="${t('shell.nav.label')}" data-i18n-aria-label="shell.nav.label">${items.map((item) => `
    <a class="app-shell-link${item.id === active ? ' active' : ''}" href="${item.href}" ${item.id === active ? 'aria-current="page"' : ''} data-shell-destination="${item.id}">
      <span class="app-shell-icon">${ICONS[item.id]}</span><span class="app-shell-label" data-i18n="${short && item.shortKey ? item.shortKey : item.key}">${short && item.shortKey ? t(item.shortKey) : item.label}</span>
    </a>`).join('')}</nav>`;
}

function setWorkoutState() {
  const workout = document.getElementById('day-content');
  if (!workout) return;
  const active = getComputedStyle(workout).display !== 'none';
  document.body.classList.toggle('app-shell-workout-active', active);
}

function removeShell() {
  document.getElementById('app-shell-sidebar')?.remove();
  document.getElementById('app-shell-bottom')?.remove();
  document.getElementById('app-shell-toolstrip')?.remove();
  document.getElementById('app-shell-account')?.remove();
  document.getElementById('app-shell-account-menu')?.remove();
}

export function mountAppShell({ role, active, logoutButtonId = 'logout-btn', nutritionHref = '' } = {}) {
  if (!NAV_ITEMS[role]) return null;
  removeShell();

  const items = appShellItems(role);
  if (role === 'coach' && nutritionHref) {
    const nutrition = items.find((item) => item.id === 'nutrition');
    if (nutrition) nutrition.href = nutritionHref;
  }

  const page = shellPageFile(location.pathname);
  const collapsed = localStorage.getItem('dc_app_shell_collapsed') === '1';
  document.body.classList.add('has-app-shell');
  // Lets the client pages' look (client-ui.css) restyle the shell without touching the coach's.
  document.body.dataset.shellRole = role;
  // Trang coach: nhãn .field được nối với ô nhập cho trình đọc màn hình (rà giao diện 2026-11-25).
  if (role === 'coach') installFieldLabels(document);
  document.body.classList.toggle('app-shell-collapsed', collapsed);

  const sidebar = document.createElement('aside');
  sidebar.id = 'app-shell-sidebar';
  sidebar.className = 'app-shell-sidebar';
  sidebar.innerHTML = `
    <a class="app-shell-brand" href="${role === 'coach' ? 'coach.html' : 'home.html'}" aria-label="David Coaching">
      <span class="app-shell-brand-mark">DC</span><span class="app-shell-brand-copy"><strong>David Coaching</strong></span>
    </a>
    ${sideNavMarkup(items, active, page)}
    <button type="button" class="app-shell-collapse" aria-label="${t('shell.collapse.aria')}" data-i18n-aria-label="shell.collapse.aria" aria-pressed="${collapsed}">${ICONS.collapse}<span data-i18n="shell.collapse">${t('shell.collapse')}</span></button>`;
  document.body.prepend(sidebar);

  const bottom = document.createElement('div');
  bottom.id = 'app-shell-bottom';
  bottom.className = 'app-shell-bottom';
  bottom.innerHTML = navMarkup(items, active, 'app-shell-bottom-links', true);
  document.body.appendChild(bottom);

  // Màn hẹp (không có thanh bên đầy đủ): công cụ của mục đang chọn nằm trên một dải cuộn ngang.
  const activeTools = items.find((item) => item.id === active)?.tools || [];
  if (activeTools.length) {
    const strip = document.createElement('nav');
    strip.id = 'app-shell-toolstrip';
    strip.className = 'app-shell-toolstrip';
    strip.setAttribute('aria-label', t('shell.tools.label'));
    strip.dataset.i18nAriaLabel = 'shell.tools.label';
    strip.innerHTML = toolLinks(activeTools, page, 'app-shell-tool');
    const header = document.querySelector('.app-header');
    if (header) header.after(strip); else document.body.prepend(strip);
  }

  const account = document.createElement('button');
  account.id = 'app-shell-account';
  account.className = 'app-shell-account';
  account.type = 'button';
  account.setAttribute('aria-label', t('shell.account.open'));
  account.dataset.i18nAriaLabel = 'shell.account.open';
  account.setAttribute('aria-expanded', 'false');
  account.innerHTML = ICONS.account;
  document.body.appendChild(account);

  const menu = document.createElement('div');
  menu.id = 'app-shell-account-menu';
  menu.className = 'app-shell-account-menu';
  menu.hidden = true;
  // Phiên bản chỉ coach cần xem; học viên không thấy thông tin nội bộ (audit 2026-11-13).
  // Nút VI / EN: coach luôn thấy (để duyệt bản dịch); học viên thấy khi bản dịch đã đủ mọi trang.
  const showLang = role === 'coach' || I18N_PUBLIC;
  menu.innerHTML = `<strong data-i18n="shell.account.title">${t('shell.account.title')}</strong>${showLang ? langSwitchMarkup() : ''}${role === 'coach' ? `<div class="app-shell-version"><span data-i18n="shell.account.version">${t('shell.account.version')}</span><b>${appVersionLabel()}</b></div>` : ''}<button type="button" data-shell-logout data-i18n="shell.account.logout">${t('shell.account.logout')}</button>`;
  document.body.appendChild(menu);
  if (showLang) bindLangSwitch(menu);

  const originalLogout = document.getElementById(logoutButtonId);
  if (originalLogout) originalLogout.dataset.appShellHidden = 'true';

  account.addEventListener('click', () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    account.setAttribute('aria-expanded', String(opening));
  });
  document.addEventListener('click', (event) => {
    if (menu.hidden || account.contains(event.target) || menu.contains(event.target)) return;
    menu.hidden = true;
    account.setAttribute('aria-expanded', 'false');
  });
  menu.querySelector('[data-shell-logout]').addEventListener('click', () => originalLogout?.click());

  sidebar.querySelector('.app-shell-collapse').addEventListener('click', (event) => {
    const next = !document.body.classList.contains('app-shell-collapsed');
    document.body.classList.toggle('app-shell-collapsed', next);
    localStorage.setItem('dc_app_shell_collapsed', next ? '1' : '0');
    event.currentTarget.setAttribute('aria-pressed', String(next));
  });

  document.querySelectorAll('.app-shell-link').forEach((link) => link.addEventListener('click', () => {
    const destination = link.dataset.shellDestination;
    document.querySelectorAll('.app-shell-link').forEach((candidate) => {
      const isActive = candidate.dataset.shellDestination === destination;
      candidate.classList.toggle('active', isActive);
      if (isActive) candidate.setAttribute('aria-current', 'page');
      else candidate.removeAttribute('aria-current');
    });
  }));

  document.querySelectorAll('.app-header a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (items.some((item) => href === item.href || href.split('?')[0] === item.href.split('?')[0])) {
      link.dataset.appShellHidden = 'true';
    }
  });

  const workout = document.getElementById('day-content');
  if (role === 'student' && workout) {
    setWorkoutState();
    new MutationObserver(setWorkoutState).observe(workout, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
  }

  if (location.hash) {
    requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView({ block: 'start' }));
  }
  return { items };
}
