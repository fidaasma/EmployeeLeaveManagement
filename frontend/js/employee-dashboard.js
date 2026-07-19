/* ══════════════════════════════════════════════════════════════
   LMS EMPLOYEE DASHBOARD — employee-dashboard.js  v2.0
   All original functionality preserved + new features added
══════════════════════════════════════════════════════════════ */
console.log("employee-dashboard.js loaded");
let leaveChartInst = null;
/* ─────────────────────────────────────────
   1. DARK / LIGHT THEME
   Reads from localStorage on load, applies
   immediately to avoid flash of wrong theme.
───────────────────────────────────────── */
(function () {
  const saved = localStorage.getItem('hrms_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
})();

function applyTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem('hrms_theme', mode);

  const isDark   = mode === 'dark';
  const sunIcon  = document.getElementById('theme-icon-sun');
  const moonIcon = document.getElementById('theme-icon-moon');
  const label    = document.getElementById('theme-label');

  if (sunIcon)  sunIcon.style.display  = isDark ? 'none'  : 'block';
  if (moonIcon) moonIcon.style.display = isDark ? 'block' : 'none';
  if (label)    label.textContent      = isDark ? 'Dark'  : 'Light';

  // Sync the profile-drawer toggle button
  const pdIcon = document.getElementById('pd-theme-icon');
  const pdText = document.getElementById('pd-theme-text');
  if (pdIcon) pdIcon.textContent = isDark ? '☀️' : '🌙';
  if (pdText) pdText.textContent = isDark ? 'Light Mode' : 'Dark Mode';
}

// Apply on every page load so icons match
applyTheme(localStorage.getItem('hrms_theme') || 'light');

// Top-nav toggle
document.getElementById('theme-toggle-btn').addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
});

// Profile-drawer toggle
document.getElementById('pd-theme-toggle').addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
});


/* ─────────────────────────────────────────
   2. LIVE DATE  (top-nav)
───────────────────────────────────────── */
const dateEl = document.getElementById('top-nav-date');
if (dateEl) {
  dateEl.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  });
}


/* ─────────────────────────────────────────
   3. NOTIFICATIONS
   Seeded with sample data; new entries are
   prepended dynamically when the user takes
   actions (apply / cancel / change password).
───────────────────────────────────────── */
const notifData = [
  { id: 1, type: 'ok',   icon: '✅', title: 'Leave Approved',   msg: 'Your Sick Leave on Jun 10 was approved.',           time: '2h ago',  read: false },
  { id: 2, type: 'red',  icon: '❌', title: 'Leave Rejected',   msg: 'Casual Leave on Jun 5 was rejected by manager.',    time: '1d ago',  read: false },
  { id: 3, type: 'blue', icon: '📝', title: 'Leave Applied',    msg: 'Your WFH request for Jun 20 is pending.',           time: '2d ago',  read: true  },
  { id: 4, type: 'warn', icon: '🔒', title: 'Password Updated', msg: 'Your password was changed successfully.',           time: '3d ago',  read: true  },
];

function renderNotifications() {
  const list   = document.getElementById('notif-list');
  const badge  = document.getElementById('notif-badge');
  const unread = notifData.filter(n => !n.read).length;

  badge.style.display = unread > 0 ? 'block' : 'none';

  list.innerHTML = notifData.map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
      <div class="notif-icon ${n.type}">${n.icon}</div>
      <div class="notif-content">
        <div class="notif-title">${n.title}</div>
        <div class="notif-meta">${n.msg}<br><span>${n.time}</span></div>
      </div>
      ${!n.read ? '<div class="notif-unread-dot"></div>' : ''}
    </div>`).join('');

  list.querySelectorAll('.notif-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = parseInt(el.getAttribute('data-id'));
      const n  = notifData.find(x => x.id === id);
      if (n) { n.read = true; renderNotifications(); }
    });
  });
}

renderNotifications();

// Bell toggle
const notifBtn      = document.getElementById('notif-btn');
const notifDropdown = document.getElementById('notif-dropdown');

notifBtn.addEventListener('click', e => {
  e.stopPropagation();
  notifDropdown.classList.toggle('show');
});
document.addEventListener('click', () => notifDropdown.classList.remove('show'));
notifDropdown.addEventListener('click', e => e.stopPropagation());

document.getElementById('mark-all-read').addEventListener('click', () => {
  notifData.forEach(n => n.read = true);
  renderNotifications();
});

/** Push a new notification to the top */
function pushNotif(type, icon, title, msg) {
  notifData.unshift({ id: Date.now(), type, icon, title, msg, time: 'Just now', read: false });
  renderNotifications();
}


/* ─────────────────────────────────────────
   4. FILE UPLOAD  (Apply Leave form)
   Supports click-to-browse and drag-and-drop.
───────────────────────────────────────── */
const fileInput       = document.getElementById('doc-file-input');
const fileArea        = document.getElementById('file-upload-area');
const fileNameDisplay = document.getElementById('file-name-display');

if (fileInput && fileArea) {
  fileInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if (file) {
      fileArea.classList.add('has-file');
      fileNameDisplay.textContent = '📎 ' + file.name;
      fileNameDisplay.classList.remove('hidden');
    }
  });

  fileArea.addEventListener('dragover', e => {
    e.preventDefault();
    fileArea.style.borderColor = 'var(--blue-mid)';
  });
  fileArea.addEventListener('dragleave', () => {
    fileArea.style.borderColor = '';
  });
  fileArea.addEventListener('drop', e => {
    e.preventDefault();
    fileArea.style.borderColor = '';
    if (e.dataTransfer.files.length) {
      // DataTransfer → input
      const dt  = new DataTransfer();
      dt.items.add(e.dataTransfer.files[0]);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change'));
    }
  });
}

function resetFileUpload() {
  if (fileInput)       fileInput.value = '';
  if (fileArea)        fileArea.classList.remove('has-file');
  if (fileNameDisplay) {
    fileNameDisplay.classList.add('hidden');
    fileNameDisplay.textContent = '';
  }
}


/* ─────────────────────────────────────────
   5. MODAL HELPERS
───────────────────────────────────────── */
function openModal(id)  { document.getElementById(id).classList.add('show');    }
function closeModal(id) { document.getElementById(id).classList.remove('show'); }

// [data-modal] close buttons
document.querySelectorAll('[data-modal]').forEach(el => {
  el.addEventListener('click', () => closeModal(el.getAttribute('data-modal')));
});

// .close-btn inside modals
document.querySelectorAll('.close-btn').forEach(el => {
  el.addEventListener('click', () => {
    const id = el.getAttribute('data-modal') || el.closest('.modal')?.id;
    if (id) closeModal(id);
  });
});

// Click backdrop to close
document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('show');
  });
});

// Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'));
    closeProfileDrawerGlobal();
  }
});


/* ─────────────────────────────────────────
   6. DOWNLOAD APPROVAL REPORT
   Generates a plain-text report and triggers
   a browser download for approved leaves.
───────────────────────────────────────── */
function downloadApprovalReport(leave) {
  const now = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  const content = [
    '╔══════════════════════════════════════════════╗',
    '║        LMS PORTAL — LEAVE APPROVAL REPORT   ║',
    '╚══════════════════════════════════════════════╝',
    '',
    `  Leave ID      : #${leave.id}`,
    `  Employee      : ${leave.employee_name || 'Employee'}`,
    `  Leave Type    : ${leave.leave_type} Leave`,
    `  Duration      : ${leave.duration_type}${leave.half_day_session ? ' (' + leave.half_day_session + ')' : ''}`,
    `  Start Date    : ${leave.start_date}`,
    `  End Date      : ${leave.end_date}`,
    `  Total Days    : ${leave.leave_count || 1}`,
    `  Reason        : ${leave.reason || '—'}`,
    `  Document      : ${leave.document_title || '—'}`,
    `  Status        : ${leave.status}`,
    `  Applied On    : ${leave.created_at ? new Date(leave.created_at).toLocaleDateString('en-IN') : '—'}`,
    `  Generated On  : ${now}`,
    '',
    '  ✅ This leave has been APPROVED by your manager.',
    '',
    '══════════════════════════════════════════════',
    '  Auto-generated by LMS Portal',
    '══════════════════════════════════════════════',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `Leave_#${leave.id}_Approved.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ─────────────────────────────────────────
   7. LEAVE CALENDAR
───────────────────────────────────────── */
function openCalendarModal() {
  calYear  = new Date().getFullYear();
  calMonth = new Date().getMonth();
  renderCalendar();
  clearCalDetails();
  openModal('calendar-modal');
}
 
function buildLeaveMap(leaves) {
  const map  = {};
  const prio = { Pending:4, Approved:3, Rejected:2, Cancelled:1 };
  leaves.forEach(leave => {
    const start = new Date(leave.start_date);
    const end   = new Date(leave.end_date);
    const d     = new Date(start);
    while (d <= end) {
      const key = d.toISOString().split('T')[0];
      if (!map[key] || (prio[leave.status]||0) > (prio[map[key].status]||0)) map[key] = leave;
      d.setDate(d.getDate() + 1);
    }
  });
  return map;
}
 
function renderCalendar() {
  const lbl = document.getElementById('cal-month-label');
  const grid = document.getElementById('cal-grid');
  if (!lbl || !grid) return;
 
  lbl.textContent = new Date(calYear, calMonth, 1).toLocaleString('en-IN', { month:'long', year:'numeric' });
 
  const leaveMap = buildLeaveMap(allLeaves);
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysIn   = new Date(calYear, calMonth + 1, 0).getDate();
  const today    = new Date(); today.setHours(0,0,0,0);
 
  grid.innerHTML = '';
 
  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    const e = document.createElement('div'); e.className = 'cal-empty'; grid.appendChild(e);
  }
 
  // Day cells
  for (let day = 1; day <= daysIn; day++) {
    const dateStr  = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const thisDate = new Date(calYear, calMonth, day);
    const leave    = leaveMap[dateStr];
    const isWeekend = thisDate.getDay() === 0 || thisDate.getDay() === 6;
 
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.textContent = day;
 
    if (isWeekend)                          cell.classList.add('cal-weekend');
    if (thisDate.getTime() === today.getTime()) cell.classList.add('cal-today');
 
    if (leave) {
      cell.classList.add('cal-has-leave', `cal-${leave.status.toLowerCase()}`);
      cell.setAttribute('data-date', dateStr);
      cell.addEventListener('click', () => showCalDetails(dateStr, leaveMap));
    }
    grid.appendChild(cell);
  }
}
 
function showCalDetails(dateStr, leaveMap) {
  document.querySelectorAll('.cal-day.cal-selected').forEach(d => d.classList.remove('cal-selected'));
  document.querySelector(`.cal-day[data-date="${dateStr}"]`)?.classList.add('cal-selected');
 
  const leave = leaveMap[dateStr];
  if (!leave) return;
 
  const panel = document.getElementById('cal-details-panel');
  if (!panel) return;
 
  const chipMap = { Pending:'chip-warn', Approved:'chip-ok', Rejected:'chip-red', Cancelled:'chip-dim' };
  const fmt = d => new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
  let durStr = leave.duration_type;
  if (leave.half_day_session) durStr += ' · ' + leave.half_day_session;
 
  panel.innerHTML = `
    <div class="cal-details-title">📅 Leave Details — ${fmt(dateStr)}</div>
    <div class="cal-details-grid">
      <div><div class="cal-detail-label">Type</div><div class="cal-detail-value">${leave.leave_type}</div></div>
      <div><div class="cal-detail-label">From</div><div class="cal-detail-value">${fmt(leave.start_date)}</div></div>
      <div><div class="cal-detail-label">To</div><div class="cal-detail-value">${fmt(leave.end_date)}</div></div>
      <div><div class="cal-detail-label">Duration</div><div class="cal-detail-value">${durStr}</div></div>
      <div><div class="cal-detail-label">Status</div><div class="cal-detail-value"><span class="chip ${chipMap[leave.status]||'chip-dim'}">${leave.status}</span></div></div>
      <div><div class="cal-detail-label">Days</div><div class="cal-detail-value">${leave.leave_count !== undefined ? leave.leave_count : '—'}</div></div>
    </div>`;
  panel.classList.remove('hidden');
}
 
function clearCalDetails() {
  const p = document.getElementById('cal-details-panel');
  if (p) { p.innerHTML = ''; p.classList.add('hidden'); }
}
 
 
/* ─────────────────────────────────────────
   8. LEAVE ANALYTICS CHART  (Chart.js doughnut)
───────────────────────────────────────── */
function renderLeaveChart(leaves) {
  const canvas = document.getElementById('leave-status-chart');
  if (!canvas) return;
 
  const counts = { Approved:0, Pending:0, Rejected:0, Cancelled:0 };
  leaves.forEach(l => { if (Object.prototype.hasOwnProperty.call(counts, l.status)) counts[l.status]++; });
  const total = Object.values(counts).reduce((a,b) => a+b, 0);
 
  const emptyEl = document.getElementById('chart-empty-state');
  if (leaveChartInst) { leaveChartInst.destroy(); leaveChartInst = null; }
 
  if (total === 0) {
    canvas.style.display = 'none';
    if (emptyEl) emptyEl.classList.remove('hidden');
    return;
  }
 
  canvas.style.display = 'block';
  if (emptyEl) emptyEl.classList.add('hidden');
 
  const isDark  = document.documentElement.getAttribute('data-theme') === 'dark';
  const textClr = isDark ? '#94a3b8' : '#3f5373';
  const bgClr   = isDark ? '#0d1117' : '#f7f9fd';
 
  if (typeof Chart === 'undefined') return;   // Chart.js not loaded yet
 
  leaveChartInst = new Chart(canvas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: ['Approved','Pending','Rejected','Cancelled'],
      datasets: [{
        data: [counts.Approved, counts.Pending, counts.Rejected, counts.Cancelled],
        backgroundColor: ['#10b981','#f59e0b','#be123c','#94a3b8'],
        borderColor: bgClr,
        borderWidth: 3,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { padding:12, font:{size:11,family:'Inter',weight:'600'}, color:textClr,
                    boxWidth:10, boxHeight:10, usePointStyle:true, pointStyle:'circle' }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} (${total > 0 ? Math.round(ctx.raw/total*100) : 0}%)`
          }
        }
      }
    }
  });
}
 
 

/* ══════════════════════════════════════════════════════════════
   MAIN DASHBOARD LOGIC
   Wrapped in DOMContentLoaded so the DOM is ready.
══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  /* ── AUTH GUARD ── */
  const token = localStorage.getItem('access_token');
  if (!token) { window.location.href = 'login.html'; return; }

  /* ── STATE ── */
  let currentUser             = null;
  let allLeaves               = [];
  let selectedLeaveIdToCancel = null;
  let selectedLeaveIdToEdit   = null;

  /* ── DOM REFS ── */
  const navItems  = document.querySelectorAll('.nav-item[data-target]');
  const sections  = document.querySelectorAll('.dashboard-section');
  const sidebar   = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('toggle-sidebar');
  const closeBtn  = document.getElementById('close-sidebar');
  const logoutBtn = document.getElementById('logout-btn');

  /* ═══════════════════════════════════════
     INITIALISE
  ═══════════════════════════════════════ */
  async function initDashboard() {
    try {
      currentUser = await api.getMe();
      if (currentUser.role !== 'employee') {
        window.location.href = 'login.html';
        return;
      }
      updateProfileUI(currentUser);
      loadDashboardOverview();
      setMinDates();
    } catch (err) {
      console.error('Init error:', err);
      handleAuthError();
    }
  }

  initDashboard();


  /* ═══════════════════════════════════════
     NAVIGATION
  ═══════════════════════════════════════ */
  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const id = item.getAttribute('data-target');

      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      sections.forEach(s => s.classList.remove('active'));
      document.getElementById(id).classList.add('active');

      // Close mobile sidebar
      if (window.innerWidth <= 768) sidebar.classList.remove('open');

      // Load section data on demand
      if (id === 'overview-section') loadDashboardOverview();
      if (id === 'history-section')  loadLeaveHistory();
    });
  });

  toggleBtn.addEventListener('click', () => sidebar.classList.add('open'));
  closeBtn.addEventListener('click',  () => sidebar.classList.remove('open'));

  logoutBtn.addEventListener('click', e => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = 'login.html';
  });


  /* ═══════════════════════════════════════
     PROFILE UI  (top-nav + sidebar + banner)
  ═══════════════════════════════════════ */
  function updateProfileUI(user) {
    const displayName = user.name || user.email;
    const firstName   = displayName.split(' ')[0];
    const initial     = displayName.charAt(0).toUpperCase();
    const roleLabel   = user.role.charAt(0).toUpperCase() + user.role.slice(1);

    setEl('display-name',      displayName);
    setEl('display-role',      roleLabel);
    setEl('user-avatar',       initial);
    setEl('sidebar-avatar',    initial);
    setEl('sidebar-name',      displayName);
    setEl('sidebar-role',      roleLabel);
    setEl('welcome-first-name', firstName);

    const h  = new Date().getHours();
    const gt = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    setEl('greeting-text', gt);
  }

  function setEl(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }


  /* ═══════════════════════════════════════
     SECTION 1 — OVERVIEW  (leave balances)
  ═══════════════════════════════════════ */
  async function loadDashboardOverview() {
    const container = document.getElementById('leave-balances-container');
    // Show skeletons while loading
    container.innerHTML = `
      <div class="stat-card skeleton"></div>
      <div class="stat-card skeleton"></div>
      <div class="stat-card skeleton"></div>`;

    try {
      const data = await api.request('/leave-balance', 'GET');
      container.innerHTML = '';

      const types = [
        { key: 'casual', label: 'Casual Leave', color: '#2563eb' },
        { key: 'sick',   label: 'Sick Leave',   color: '#be123c' },
        { key: 'wfh',    label: 'WFH',          color: '#ca8a04' },
      ];

      types.forEach(t => {
        const b   = data[t.key] || { total: 0, taken: 0, remaining: 0 };
        const pct = b.total > 0 ? Math.round((b.taken / b.total) * 100) : 0;

        container.insertAdjacentHTML('beforeend', `
          <div class="stat-card">
            <div class="sc-eyebrow">${t.label}</div>
            <div class="sc-numbers">
              <div class="sc-num-cell">
                <div class="sc-val">${b.total}</div>
                <div class="sc-lbl">Total</div>
              </div>
              <div class="sc-num-cell">
                <div class="sc-val" style="color:var(--text-body)">${b.taken}</div>
                <div class="sc-lbl">Taken</div>
              </div>
              <div class="sc-num-cell">
                <div class="sc-val" style="color:${t.color}">${b.remaining}</div>
                <div class="sc-lbl">Left</div>
              </div>
            </div>
            <div class="prog-bar">
              <div class="prog-fill" style="width:${pct}%;animation:growW 1.4s cubic-bezier(.4,0,.2,1) both;"></div>
            </div>
            <div class="prog-meta">
              <span>${pct}% used</span>
              <span>${b.remaining} remaining</span>
            </div>
          </div>`);
      });

      // Populate the right-side widgets at the same time
      loadSideWidgets();

    } catch (err) {
      console.error('Balance load failed:', err);
      container.innerHTML = '<div class="alert alert-danger">Failed to load leave balances.</div>';
    }
  }


  /* ═══════════════════════════════════════
     SECTION 1 SIDE WIDGETS
     Upcoming Leave + Recent Activity
     Both fed from the /my-leaves endpoint.
  ═══════════════════════════════════════ */
  async function loadSideWidgets() {
    try {
      const leaves = await api.request('/my-leaves', 'GET');

      allLeaves = leaves;

      renderUpcomingLeave(leaves);

      renderRecentActivity(leaves);

      renderLeaveChart(leaves);

    } catch (err) {
      console.error('Side widgets failed:', err);
    }
}

  /* ── Upcoming Leave widget ── */
  function renderUpcomingLeave(leaves) {
    const container = document.getElementById('upcoming-leave-list');
    const today     = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = leaves
      .filter(l => l.status === 'Approved' && new Date(l.start_date) >= today)
      .sort((a, b) => new Date(a.start_date) - new Date(b.start_date))
      .slice(0, 3);

    if (!upcoming.length) {
      container.innerHTML = `
        <div class="upcoming-empty">
          <div class="upcoming-empty-icon">🏖️</div>
          <div class="upcoming-empty-text">No upcoming approved leave</div>
        </div>`;
      return;
    }

    container.innerHTML = upcoming.map(l => {
      const d     = new Date(l.start_date);
      const day   = d.getDate();
      const month = d.toLocaleString('en-IN', { month: 'short' });
      return `
        <div class="upcoming-item">
          <div class="upcoming-date-box">
            <div class="upcoming-day">${day}</div>
            <div class="upcoming-month">${month}</div>
          </div>
          <div class="upcoming-info">
            <div class="upcoming-type">${l.leave_type} Leave</div>
            <div class="upcoming-duration">
              ${l.duration_type}${l.half_day_session ? ' · ' + l.half_day_session : ''}
            </div>
          </div>
          <span class="chip chip-ok">Approved</span>
        </div>`;
    }).join('');
    attachCalendarButton();
  }

  /* ── Recent Activity widget ── */
  function renderRecentActivity(leaves) {
    const container  = document.getElementById('recent-activity-list');
    const dotClass   = { Pending: 'warn', Approved: 'ok', Rejected: 'red', Cancelled: 'dim' };
    const emoji      = { Pending: '⏳',  Approved: '✅', Rejected: '❌', Cancelled: '🚫' };
    const verbMap    = { Pending: 'Applied for', Approved: 'Approved', Rejected: 'Rejected', Cancelled: 'Cancelled' };

    const recent = [...leaves]
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      .slice(0, 5);

    if (!recent.length) {
      container.innerHTML = `
        <div class="upcoming-empty">
          <div class="upcoming-empty-icon">📋</div>
          <div class="upcoming-empty-text">No recent activity</div>
        </div>`;
      return;
    }

    container.innerHTML = recent.map(l => {
      const cls      = dotClass[l.status] || 'dim';
      const em       = emoji[l.status]    || '📝';
      const verb     = verbMap[l.status]  || 'Updated';
      const timeAgo  = l.created_at ? timeAgoStr(l.created_at) : '';
      return `
        <div class="activity-item">
          <div class="activity-dot ${cls}">${em}</div>
          <div class="activity-content">
            <div class="activity-text">${verb} ${l.leave_type} Leave</div>
            <div class="activity-time">${timeAgo}</div>
          </div>
        </div>`;
    }).join('');
  }

  function timeAgoStr(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const m    = Math.floor(diff / 60000);
    if (m < 1)  return 'Just now';
    if (m < 60) return m + 'm ago';
    const h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    const d = Math.floor(h / 24);
    return d + 'd ago';
  }


  /* ═══════════════════════════════════════
     SECTION 2 — APPLY LEAVE
  ═══════════════════════════════════════ */
  const durationType = document.getElementById('duration-type');
  const fullDayOpts  = document.getElementById('full-day-options');
  const halfDayOpts  = document.getElementById('half-day-options');
  const applyForm    = document.getElementById('apply-leave-form');

  // Clear errors on any input
  applyForm.querySelectorAll('input, select, textarea').forEach(f => {
    f.addEventListener('input',  () => hideLeaveAlerts());
    f.addEventListener('change', () => hideLeaveAlerts());
  });

  /* Min dates = today */
  function setMinDates() {
    const today = new Date().toISOString().split('T')[0];
    ['start-date', 'end-date', 'half-date'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.min = today;
    });
  }

  /* Toggle Full Day / Half Day fields */
  durationType.addEventListener('change', e => {
    const isHalf = e.target.value === 'Half Day';
    fullDayOpts.classList.toggle('hidden',  isHalf);
    halfDayOpts.classList.toggle('hidden', !isHalf);

    const req = (id, r) => {
      const el = document.getElementById(id);
      if (!el) return;
      r ? el.setAttribute('required', 'true') : el.removeAttribute('required');
    };
    req('start-date',   !isHalf);
    req('end-date',     !isHalf);
    req('session-type',  isHalf);
    req('half-date',     isHalf);
  });
  durationType.dispatchEvent(new Event('change'));

  /* Reset button */
  document.getElementById('reset-btn').addEventListener('click', () => {
    applyForm.reset();
    durationType.dispatchEvent(new Event('change'));
    hideLeaveAlerts();
    resetFileUpload();
  });

  /* Submit */
  applyForm.addEventListener('submit', async e => {
    e.preventDefault();
    hideLeaveAlerts();

    const type     = document.getElementById('leave-type').value;
    const duration = durationType.value;
    let startDate, endDate, session = null;

    if (duration === 'Full Day') {
      startDate = document.getElementById('start-date').value;
      endDate   = document.getElementById('end-date').value;
      if (new Date(endDate) < new Date(startDate)) {
        showLeaveError('End date cannot be before start date.');
        return;
      }
    } else {
      startDate = document.getElementById('half-date').value;
      endDate   = startDate;
      session   = document.getElementById('session-type').value;
    }

    const payload = {
      leave_type:       type,
      duration_type:    duration,
      start_date:       startDate,
      end_date:         endDate,
      half_day_session: session,
      reason:           document.getElementById('reason').value,
      document_title:   document.getElementById('document-title').value,
    };

    const btn = document.getElementById('submit-leave-btn');
    setLoading(btn, true, 'Submitting…');

    try {
      await api.request('/apply-leave', 'POST', payload);
      showLeaveSuccess('Leave application submitted successfully.');
      applyForm.reset();
      durationType.dispatchEvent(new Event('change'));
      resetFileUpload();
      // Refresh data
      loadDashboardOverview();
      loadLeaveHistory();
      // Push notification
      pushNotif('blue', '📝', 'Leave Applied', `Your ${type} leave request has been submitted.`);
    } catch (err) {
      showLeaveError(err.message || 'Failed to apply for leave.');
    } finally {
      setLoading(btn, false, 'Submit Application');
    }
  });

  function hideLeaveAlerts() {
    document.getElementById('form-error').classList.add('hidden');
    document.getElementById('form-success').classList.add('hidden');
  }
  function showLeaveError(msg) {
    const el = document.getElementById('form-error');
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 4000);
  }
  function showLeaveSuccess(msg) {
    const el = document.getElementById('form-success');
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 4000);
  }


  /* ═══════════════════════════════════════
     SECTION 3 — LEAVE HISTORY TABLE
     Actions:
       Pending   → Edit + Cancel
       Approved  → Download
       Rejected  → View Comment
       Cancelled → —
     Click any row → Leave Details modal
  ═══════════════════════════════════════ */
  async function loadLeaveHistory() {
    const tbody = document.getElementById('leave-history-tbody');
    tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding:32px;color:var(--text-dim);">Loading…</td></tr>`;

    try {
      const leaves = await api.request('/my-leaves', 'GET');
      allLeaves = leaves;
      tbody.innerHTML = '';

      if (!leaves.length) {
        tbody.innerHTML = `
          <tr><td colspan="8" class="text-center" style="padding:48px 16px;">
            <div style="font-size:2rem;margin-bottom:8px;">📋</div>
            <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;color:var(--text-dark);font-size:.95rem;">
              No leave requests yet
            </div>
            <div style="font-size:.8rem;color:var(--text-dim);margin-top:4px;">
              Your leave history will appear here once you apply.
            </div>
          </td></tr>`;
        return;
      }

      const chipMap    = { Pending: 'chip-warn', Approved: 'chip-ok', Rejected: 'chip-red', Cancelled: 'chip-dim' };
      const typeColors = { Casual: '#2563eb', Sick: '#be123c', WFH: '#ca8a04' };

      leaves.forEach(leave => {
        /* ── date / duration strings ── */
        let dateStr = leave.start_date;
        if (leave.start_date !== leave.end_date) dateStr += ` → ${leave.end_date}`;

        let durationStr = leave.duration_type;
        if (leave.half_day_session) durationStr += ` (${leave.half_day_session})`;

        const appliedDate = leave.created_at
          ? new Date(leave.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : '—';

        /* ── per-status action buttons ── */
        let actionHtml = `<span style="color:var(--text-dim);font-size:.75rem;">—</span>`;

        if (leave.status === 'Pending') {
          actionHtml = `
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-outline-dark btn-sm edit-btn" data-id="${leave.id}" title="Edit request">
                <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0
                       002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828
                       15H9v-2.828l8.586-8.586z"/>
                </svg>
                Edit
              </button>
              <button class="btn btn-danger-soft btn-sm cancel-btn" data-id="${leave.id}" title="Cancel request">
                <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
                </svg>
                Cancel
              </button>
            </div>`;

        } else if (leave.status === 'Approved') {
          actionHtml = `
            <button class="btn btn-success-soft btn-sm download-btn" data-id="${leave.id}" title="Download approval report">
              <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
              </svg>
              Download
            </button>`;

        } else if (leave.status === 'Rejected') {
          actionHtml = `
            <button class="btn btn-info-soft btn-sm view-comment-btn"
              data-id="${leave.id}"
              data-comment="${(leave.manager_comment || leave.rejection_reason || '').replace(/"/g, '&quot;')}"
              title="View manager comment">
              <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03
                     8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512
                     15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
              View Comment
            </button>`;
        }

        /* ── table row ── */
        const tr = document.createElement('tr');
        tr.setAttribute('data-id', leave.id);
        tr.setAttribute('title', 'Click to view full details');
        tr.innerHTML = `
          <td style="color:var(--text-dim);font-size:.75rem;font-weight:700;">#${leave.id}</td>
          <td>
            <div class="type-cell">
              <span class="type-dot" style="background:${typeColors[leave.leave_type] || '#7a92b8'}"></span>
              <span style="font-weight:600;">${leave.leave_type}</span>
            </div>
          </td>
          <td style="color:var(--text-body);font-size:.8rem;">${durationStr}</td>
          <td style="font-size:.8rem;font-variant-numeric:tabular-nums;">${dateStr}</td>
          <td style="text-align:center;font-weight:700;">${leave.leave_count !== undefined ? leave.leave_count : '—'}</td>
          <td style="color:var(--text-dim);font-size:.78rem;">${appliedDate}</td>
          <td><span class="chip ${chipMap[leave.status] || 'chip-dim'}">${leave.status}</span></td>
          <td onclick="event.stopPropagation();">${actionHtml}</td>`;

        tbody.appendChild(tr);

        /* Row click → Leave Details modal */
        tr.addEventListener('click', e => {
          if (e.target.closest('button')) return;
          openLeaveDetails(leave);
        });
      });

      /* ── bind action buttons ── */

      // Cancel
      document.querySelectorAll('.cancel-btn').forEach(btn => {
        btn.addEventListener('click', e => {
          selectedLeaveIdToCancel = e.currentTarget.getAttribute('data-id');
          openModal('cancel-modal');
        });
      });

      // Edit
      document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', e => {
          const id    = e.currentTarget.getAttribute('data-id');
          const leave = allLeaves.find(l => String(l.id) === String(id));
          if (leave) openEditModal(leave);
        });
      });

      // Download
      document.querySelectorAll('.download-btn').forEach(btn => {
        btn.addEventListener('click', e => {
          const id    = e.currentTarget.getAttribute('data-id');
          const leave = allLeaves.find(l => String(l.id) === String(id));
          if (leave) downloadApprovalReport(leave);
        });
      });

      // View Manager Comment
      document.querySelectorAll('.view-comment-btn').forEach(btn => {
        btn.addEventListener('click', e => {
          const comment = e.currentTarget.getAttribute('data-comment') || 'No comment provided.';
          document.getElementById('manager-comment-text').textContent = comment;
          openModal('comment-modal');
        });
      });

    } catch (err) {
      console.error('History load failed:', err);
      tbody.innerHTML = `
        <tr><td colspan="8" class="text-center" style="padding:32px;color:var(--danger);">
          Failed to load history. Please try again.
        </td></tr>`;
    }
  }


  /* ═══════════════════════════════════════
     SECTION 4 — EDIT LEAVE MODAL
     Pre-filled with existing leave data.
     Handles Full Day / Half Day toggle.
  ═══════════════════════════════════════ */
  function openEditModal(leave) {
    selectedLeaveIdToEdit = leave.id;

    document.getElementById('edit-leave-type').value      = leave.leave_type    || 'Casual';
    document.getElementById('edit-duration-type').value   = leave.duration_type || 'Full Day';
    document.getElementById('edit-reason').value          = leave.reason         || '';
    document.getElementById('edit-document-title').value  = leave.document_title || '';
    document.getElementById('edit-error').classList.add('hidden');

    const isHalf = leave.duration_type === 'Half Day';
    toggleEditDurationFields(isHalf);

    if (isHalf) {
      document.getElementById('edit-half-day-session').value = leave.half_day_session || '';
      document.getElementById('edit-half-date').value        = leave.start_date        || '';
    } else {
      document.getElementById('edit-start-date').value = leave.start_date || '';
      document.getElementById('edit-end-date').value   = leave.end_date   || '';
    }

    openModal('edit-modal');
  }

  function toggleEditDurationFields(isHalf) {
    document.getElementById('edit-session-group').style.display  = isHalf ? 'block' : 'none';
    document.getElementById('edit-date-row').style.display       = isHalf ? 'none'  : 'grid';
    document.getElementById('edit-halfdate-group').style.display = isHalf ? 'block' : 'none';
  }

  document.getElementById('edit-duration-type').addEventListener('change', e => {
    toggleEditDurationFields(e.target.value === 'Half Day');
  });

  document.getElementById('update-leave-btn').addEventListener('click', async () => {
    if (!selectedLeaveIdToEdit) return;

    const durType = document.getElementById('edit-duration-type').value;
    const isHalf  = durType === 'Half Day';
    let startDate, endDate;

    if (isHalf) {
      startDate = document.getElementById('edit-half-date').value;
      endDate   = startDate;
    } else {
      startDate = document.getElementById('edit-start-date').value;
      endDate   = document.getElementById('edit-end-date').value;
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        showEditError('End date cannot be before start date.');
        return;
      }
    }

    const payload = {
      leave_type:       document.getElementById('edit-leave-type').value,
      duration_type:    durType,
      start_date:       startDate,
      end_date:         endDate,
      half_day_session: isHalf ? document.getElementById('edit-half-day-session').value : null,
      reason:           document.getElementById('edit-reason').value,
      document_title:   document.getElementById('edit-document-title').value,
    };

    const btn = document.getElementById('update-leave-btn');
    setLoading(btn, true, 'Updating…');

    try {
      await api.request(`/leave/${selectedLeaveIdToEdit}/edit`, 'PUT', payload);
      closeModal('edit-modal');
      loadLeaveHistory();
      loadDashboardOverview();
    } catch (err) {
      showEditError(err.message || 'Failed to update leave.');
    } finally {
      setLoading(btn, false, 'Update Leave');
      selectedLeaveIdToEdit = null;
    }
  });

  function showEditError(msg) {
    const el = document.getElementById('edit-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }


  /* ═══════════════════════════════════════
     SECTION 5 — LEAVE DETAILS MODAL
     Opened when clicking any table row.
     Shows all fields + Download if Approved.
  ═══════════════════════════════════════ */
  function openLeaveDetails(leave) {
    document.getElementById('details-modal-title').textContent = `Leave #${leave.id}`;

    const chipMap    = { Pending: 'chip-warn', Approved: 'chip-ok', Rejected: 'chip-red', Cancelled: 'chip-dim' };
    const typeColors = { Casual: '#2563eb', Sick: '#be123c', WFH: '#ca8a04' };

    let dateStr = leave.start_date;
    if (leave.start_date !== leave.end_date) dateStr += ` → ${leave.end_date}`;

    let durationStr = leave.duration_type;
    if (leave.half_day_session) durationStr += ` (${leave.half_day_session})`;

    const appliedDate = leave.created_at
      ? new Date(leave.created_at).toLocaleDateString('en-IN', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        })
      : '—';

    const managerComment = (leave.status === 'Rejected' || leave.manager_comment)
      ? (leave.manager_comment || leave.rejection_reason || 'No comment provided.')
      : '—';

    const rows = [
      {
        icon: `<circle cx="12" cy="12" r="3"/>
               <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83
                        M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>`,
        label: 'Leave Type',
        value: `<div class="type-cell">
                  <span class="type-dot" style="background:${typeColors[leave.leave_type] || '#7a92b8'}"></span>
                  <span style="font-weight:600;">${leave.leave_type} Leave</span>
                </div>`,
      },
      {
        icon: `<rect x="3" y="4" width="18" height="18" rx="2"/>
               <line x1="16" y1="2" x2="16" y2="6"/>
               <line x1="8"  y1="2" x2="8"  y2="6"/>
               <line x1="3"  y1="10" x2="21" y2="10"/>`,
        label: 'Dates',
        value: dateStr,
      },
      {
        icon: `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
        label: 'Duration',
        value: `${durationStr} · ${leave.leave_count || 1} day(s)`,
      },
      {
        icon: `<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
               <polyline points="14 2 14 8 20 8"/>`,
        label: 'Reason',
        value: leave.reason || '— Not provided',
      },
      {
        icon: `<path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
               <polyline points="22 4 12 14.01 9 11.01"/>`,
        label: 'Status',
        value: `<span class="chip ${chipMap[leave.status] || 'chip-dim'}">${leave.status}</span>`,
      },
      {
        icon: `<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
               <circle cx="12" cy="7" r="4"/>`,
        label: 'Manager Comment',
        value: managerComment,
      },
      {
        icon: `<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19
                        a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>`,
        label: 'Supporting Document',
        value: leave.document_title || '— No document attached',
      },
      {
        icon: `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
        label: 'Applied On',
        value: appliedDate,
      },
    ];

    document.getElementById('details-modal-body').innerHTML = `
      <div class="detail-id-header">
        <div class="type-dot" style="background:${typeColors[leave.leave_type] || '#7a92b8'};width:12px;height:12px;border-radius:50%;"></div>
        <span class="detail-id-badge">Leave #${leave.id}</span>
        <span class="chip ${chipMap[leave.status] || 'chip-dim'}">${leave.status}</span>
      </div>
      ${rows.map(r => `
        <div class="detail-row">
          <div class="detail-icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"
                 stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                 width="14" height="14">${r.icon}</svg>
          </div>
          <div style="flex:1;min-width:0;">
            <div class="detail-label">${r.label}</div>
            <div class="detail-value">${r.value}</div>
          </div>
        </div>`).join('')}`;

    // Show Download button only for approved leaves
    const dlBtn = document.getElementById('details-download-btn');
    if (leave.status === 'Approved') {
      dlBtn.classList.remove('hidden');
      dlBtn.onclick = () => downloadApprovalReport(leave);
    } else {
      dlBtn.classList.add('hidden');
    }

    openModal('details-modal');
  }


  /* ═══════════════════════════════════════
     CANCEL LEAVE MODAL
  ═══════════════════════════════════════ */
  document.getElementById('confirm-cancel-btn').addEventListener('click', async () => {
    if (!selectedLeaveIdToCancel) return;

    const reason = document.getElementById('cancel-reason').value;
    const btn    = document.getElementById('confirm-cancel-btn');
    setLoading(btn, true, 'Cancelling…');

    try {
      await api.request(`/leave/${selectedLeaveIdToCancel}/cancel`, 'PUT', {
        cancellation_reason: reason,
      });
      closeModal('cancel-modal');
      document.getElementById('cancel-reason').value = '';
      loadLeaveHistory();
      loadDashboardOverview();
    } catch (err) {
      alert(err.message || 'Failed to cancel leave.');
    } finally {
      setLoading(btn, false, 'Yes, Cancel Leave');
      selectedLeaveIdToCancel = null;
    }
  });


  /* ═══════════════════════════════════════
     QUICK APPLY (banner button)
  ═══════════════════════════════════════ */
  document.getElementById('quick-apply-btn').addEventListener('click', () => {
    document.querySelector('.nav-item[data-target="apply-leave-section"]').click();
  });


  /* ═══════════════════════════════════════
     PROFILE DRAWER
     Open / close from top-nav or sidebar.
  ═══════════════════════════════════════ */
  const profileOverlay = document.getElementById('profile-overlay');
  const profileDrawer  = document.getElementById('profile-drawer');

  // Expose close globally so Escape key (registered earlier) can call it
  function closeProfileDrawerGlobal() {
    profileOverlay.classList.remove('show');
    profileDrawer.classList.remove('open');
    document.body.style.overflow = '';
    ['profile-success', 'profile-error', 'pw-success', 'pw-error'].forEach(hidePdAlert);
  }
  window._closeProfileDrawer = closeProfileDrawerGlobal;

  ['profile-trigger', 'sidebar-profile-trigger'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', openProfileDrawer);
  });

  document.getElementById('pd-close').addEventListener('click', closeProfileDrawerGlobal);
  profileOverlay.addEventListener('click', closeProfileDrawerGlobal);

  function openProfileDrawer() {
    profileOverlay.classList.add('show');
    profileDrawer.classList.add('open');
    document.body.style.overflow = 'hidden';
    loadProfile();
    resetPasswordSection();
  }


  /* ── Load profile from API ── */
  async function loadProfile() {
    // Pre-fill immediately from cached user
    if (currentUser) {
      const name    = currentUser.name || currentUser.email;
      const initial = name.charAt(0).toUpperCase();
      setEl('pd-avatar',      initial);
      setEl('pd-header-name', name);
      setEl('pd-header-role', currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1));
    }

    try {
      const data = await api.request('/profile', 'GET');
      document.getElementById('pd-name').value       = data.name        || '';
      document.getElementById('pd-email').value      = data.email       || '';
      document.getElementById('pd-role').value       = data.role
        ? data.role.charAt(0).toUpperCase() + data.role.slice(1) : '';
      document.getElementById('pd-department').value = data.department  || '';

      const initial = (data.name || data.email || '?').charAt(0).toUpperCase();
      setEl('pd-avatar',      initial);
      setEl('pd-header-name', data.name || data.email);
    } catch (err) {
      console.error('Profile load failed:', err);
      showPdAlert('profile-error', 'Failed to load profile data.');
    }
  }


  /* ── Save profile ── */
  document.getElementById('save-profile-btn').addEventListener('click', async () => {
    hidePdAlert('profile-success');
    hidePdAlert('profile-error');

    const name       = document.getElementById('pd-name').value.trim();
    const department = document.getElementById('pd-department').value.trim();

    if (!name) { showPdAlert('profile-error', 'Name cannot be empty.'); return; }

    const btn = document.getElementById('save-profile-btn');
    setLoading(btn, true, 'Saving…');

    try {
      await api.request('/profile', 'PUT', { name, department });
      showPdAlert('profile-success');
      currentUser.name = name;
      updateProfileUI(currentUser);
      setEl('pd-header-name', name);
      const init = name.charAt(0).toUpperCase();
      setEl('pd-avatar',      init);
      setEl('sidebar-avatar', init);
      setTimeout(() => hidePdAlert('profile-success'), 3500);
    } catch (err) {
      showPdAlert('profile-error', err.message || 'Failed to save profile.');
    } finally {
      setLoading(btn, false, 'Save Changes');
    }
  });


  /* ═══════════════════════════════════════
     PASSWORD CHANGE
     Live validation + strength meter.
  ═══════════════════════════════════════ */
  const newPwInput     = document.getElementById('pd-new-pw');
  const confirmPwInput = document.getElementById('pd-confirm-pw');
  const updatePwBtn    = document.getElementById('update-pw-btn');
  const strengthWrap   = document.getElementById('strength-wrap');
  const strengthFill   = document.getElementById('strength-fill');
  const strengthTag    = document.getElementById('strength-tag');

  const pwRules = {
    'v-len':     pw => pw.length >= 8,
    'v-upper':   pw => /[A-Z]/.test(pw),
    'v-lower':   pw => /[a-z]/.test(pw),
    'v-num':     pw => /[0-9]/.test(pw),
    'v-special': pw => /[^A-Za-z0-9]/.test(pw),
    'v-match':   pw => pw === confirmPwInput.value && pw.length > 0,
  };

  function validatePassword() {
    const pw      = newPwInput.value;
    let allPass   = true;

    Object.entries(pwRules).forEach(([id, test]) => {
      const ok = test(pw);
      if (!ok) allPass = false;
      document.getElementById(id)?.classList.toggle('pass', ok);
    });

    if (allPass) {
      const strong = pw.length >= 12;
      strengthWrap.classList.add('visible');
      strengthFill.className   = `strength-fill ${strong ? 'strong' : 'medium'}`;
      strengthFill.style.width = strong ? '100%' : '60%';
      strengthTag.className    = `strength-tag ${strong ? 'strong' : 'medium'}`;
      strengthTag.textContent  = strong ? '🟢 Strong' : '🟡 Medium';
    } else {
      strengthWrap.classList.remove('visible');
      strengthFill.style.width = '0%';
    }

    updatePwBtn.disabled = !allPass;
  }

  newPwInput.addEventListener('input',     validatePassword);
  confirmPwInput.addEventListener('input', validatePassword);

  function resetPasswordSection() {
    ['pd-current-pw', 'pd-new-pw', 'pd-confirm-pw'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    Object.keys(pwRules).forEach(id => document.getElementById(id)?.classList.remove('pass'));
    strengthWrap.classList.remove('visible');
    strengthFill.style.width = '0%';
    updatePwBtn.disabled = true;
    hidePdAlert('pw-success');
    hidePdAlert('pw-error');
  }

  updatePwBtn.addEventListener('click', async () => {
    hidePdAlert('pw-success');
    hidePdAlert('pw-error');

    const current = document.getElementById('pd-current-pw').value;
    if (!current) { showPdAlert('pw-error', 'Please enter your current password.'); return; }

    setLoading(updatePwBtn, true, 'Updating…');

    try {
      await api.request('/change-password', 'PUT', {
        current_password: current,
        new_password:     newPwInput.value,
        confirm_password: confirmPwInput.value,
      });
      showPdAlert('pw-success');
      resetPasswordSection();
      pushNotif('warn', '🔒', 'Password Updated', 'Your password was changed successfully.');
      setTimeout(() => hidePdAlert('pw-success'), 3500);
    } catch (err) {
      showPdAlert('pw-error', err.message || 'Failed to change password.');
    } finally {
      setLoading(updatePwBtn, false, 'Update Password');
    }
  });

  /* Show/Hide password toggle */
  document.querySelectorAll('.pw-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.getAttribute('data-target'));
      if (input) input.type = input.type === 'password' ? 'text' : 'password';
    });
  });


  /* ═══════════════════════════════════════
     SHARED HELPERS
  ═══════════════════════════════════════ */

  /** Toggle loading state on a button that has .btn-spinner and .btn-label */
  function setLoading(btn, on, label) {
    btn.classList.toggle('loading', on);
    const spinner = btn.querySelector('.btn-spinner');
    const lbl     = btn.querySelector('.btn-label');
    if (spinner) spinner.style.display = on ? 'block' : 'none';
    if (lbl)     lbl.textContent       = label;
    btn.disabled = on;
  }

  function showPdAlert(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (msg) {
      const span = el.querySelector('span');
      if (span) span.textContent = msg;
    }
    el.classList.add('show');
  }
  function hidePdAlert(id) {
    document.getElementById(id)?.classList.remove('show');
  }

  /* ══════════════════════════════════════════════════════════════
   CALENDAR FEATURE — add this block INSIDE the DOMContentLoaded
   callback in employee-dashboard.js.

   WHERE TO PASTE:
   Find the line near the bottom of DOMContentLoaded that says:
       function handleAuthError() {
           localStorage.clear();
           window.location.href = 'login.html';
       }

   Paste this entire block ABOVE that line.

   ALSO:  In the renderUpcomingLeave() function, at the very end
   (after container.innerHTML = upcoming.map(...).join(''))
   add this line:
       attachCalendarButton();
   
   That wires up the "View Calendar" button that appears in the
   Upcoming Leave widget each time it is re-rendered.
══════════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────
   CALENDAR STATE
───────────────────────────────────────── */
let calYear  = new Date().getFullYear();
let calMonth = new Date().getMonth();

/* ─────────────────────────────────────────
   OPEN / CLOSE CALENDAR MODAL
───────────────────────────────────────── */
function openCalendarModal() {
  // Reset to current month each time
  calYear  = new Date().getFullYear();
  calMonth = new Date().getMonth();

  renderCalendar();
  showCalDetailPlaceholder();   // clear any previous selection
  openModal('calendar-modal');
}

// Close button inside the calendar header
const calCloseBtn = document.getElementById('cal-close-btn');
if (calCloseBtn) {
  calCloseBtn.addEventListener('click', () => closeModal('calendar-modal'));
}

// Backdrop click (handled by generic modal listener already in your code)

// Prev / Next month buttons
const calPrevBtn = document.getElementById('cal-prev-btn');
const calNextBtn = document.getElementById('cal-next-btn');
const calTodayBtn = document.getElementById('cal-today-btn');

if (calPrevBtn) {
  calPrevBtn.addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
    showCalDetailPlaceholder();
  });
}
if (calNextBtn) {
  calNextBtn.addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
    showCalDetailPlaceholder();
  });
}
if (calTodayBtn) {
  calTodayBtn.addEventListener('click', () => {
    calYear  = new Date().getFullYear();
    calMonth = new Date().getMonth();
    renderCalendar();
    showCalDetailPlaceholder();
  });
}

/* ─────────────────────────────────────────
   BUILD DATE → LEAVE MAP
   Maps every date string (YYYY-MM-DD) that
   falls within any leave's range to that
   leave object.  If two leaves overlap on
   the same day, the one with higher priority
   status wins (Approved > Pending > Rejected
   > Cancelled).
───────────────────────────────────────── */
function buildLeaveMap(leaves) {
  const map  = {};
  const prio = { Approved: 4, Pending: 3, Rejected: 2, Cancelled: 1 };

  leaves.forEach(leave => {
    const start = new Date(leave.start_date);
    const end   = new Date(leave.end_date);
    const cur   = new Date(start);

    while (cur <= end) {
      const key = cur.toISOString().split('T')[0];
      const existing = map[key];
      if (!existing || (prio[leave.status] || 0) > (prio[existing.status] || 0)) {
        map[key] = leave;
      }
      cur.setDate(cur.getDate() + 1);
    }
  });

  return map;
}

/* ─────────────────────────────────────────
   RENDER CALENDAR GRID
───────────────────────────────────────── */
function renderCalendar() {
  const labelEl = document.getElementById('cal-month-label');
  const gridEl  = document.getElementById('cal-days-grid');
  if (!labelEl || !gridEl) return;

  // Month label
  labelEl.textContent = new Date(calYear, calMonth, 1)
    .toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  // Build the leave map from global allLeaves
  const leaveMap = buildLeaveMap(allLeaves || []);

  const firstDayOfWeek = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
  const daysInMonth    = new Date(calYear, calMonth + 1, 0).getDate();
  const today          = new Date();
  today.setHours(0, 0, 0, 0);

  gridEl.innerHTML = '';

  // Leading empty cells
  for (let i = 0; i < firstDayOfWeek; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-cell other-month';
    // Fill with previous month's trailing days (cosmetic)
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();
    blank.textContent = prevMonthDays - (firstDayOfWeek - 1 - i);
    gridEl.appendChild(blank);
  }

  // Day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr  = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const thisDate = new Date(calYear, calMonth, day);
    const leave    = leaveMap[dateStr];
    const isToday  = thisDate.getTime() === today.getTime();
    const isWeekend = thisDate.getDay() === 0 || thisDate.getDay() === 6;

    const cell = document.createElement('div');
    cell.className = 'cal-cell';
    cell.textContent = day;
    cell.setAttribute('data-date', dateStr);

    if (isWeekend) cell.classList.add('weekend');
    if (isToday)   cell.classList.add('today');

    if (leave) {
      // Don't override today's blue with leave colour — add as secondary class
      const statusClass = `leave-${leave.status.toLowerCase()}`;
      if (!isToday) cell.classList.add(statusClass);
      else          cell.classList.add('today', statusClass); // today overrides visually

      cell.style.cursor = 'pointer';
      cell.setAttribute('title', `${leave.leave_type} Leave — ${leave.status}`);

      cell.addEventListener('click', () => {
        // Deselect previous
        gridEl.querySelectorAll('.cal-cell.selected').forEach(c => c.classList.remove('selected'));
        cell.classList.add('selected');
        showCalDetail(leave, dateStr);
      });
    }

    gridEl.appendChild(cell);
  }

  // Trailing cells to complete the last row
  const totalCells = firstDayOfWeek + daysInMonth;
  const trailing   = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= trailing; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-cell other-month';
    blank.textContent = i;
    gridEl.appendChild(blank);
  }
}

/* ─────────────────────────────────────────
   SHOW / HIDE DETAIL PANEL
───────────────────────────────────────── */
function showCalDetailPlaceholder() {
  const placeholder = document.getElementById('cal-detail-placeholder');
  const card        = document.getElementById('cal-detail-card');
  if (placeholder) placeholder.style.display = 'flex';
  if (card)        card.style.display        = 'none';
  // Clear selected ring
  const gridEl = document.getElementById('cal-days-grid');
  if (gridEl) gridEl.querySelectorAll('.cal-cell.selected').forEach(c => c.classList.remove('selected'));
}

function showCalDetail(leave, dateStr) {
  const placeholder = document.getElementById('cal-detail-placeholder');
  const card        = document.getElementById('cal-detail-card');
  if (!card) return;

  if (placeholder) placeholder.style.display = 'none';
  card.style.display = 'block';

  // Chip colours
  const chipMap = {
    Pending:   'chip-warn',
    Approved:  'chip-ok',
    Rejected:  'chip-red',
    Cancelled: 'chip-dim',
  };

  // Date formatter
  const fmt = d => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  // Duration string
  let durStr = leave.duration_type || '—';
  if (leave.half_day_session) durStr += ' · ' + leave.half_day_session;

  // Status colour for the dot
  const dotColors = {
    Approved: '#22c55e', Pending: '#f59e0b',
    Rejected: '#be123c', Cancelled: '#94a3b8'
  };
  const dotClr = dotColors[leave.status] || '#7a92b8';

  // Render each info row
  function row(elId, label, value) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = `
      <div class="cal-info-label">${label}</div>
      <div class="cal-info-value">${value}</div>`;
  }

  row('cdd-status-row',   'Status',
    `<span class="chip ${chipMap[leave.status] || 'chip-dim'}">${leave.status}</span>`);
  row('cdd-type-row',     'Leave Type',
    `<span style="display:inline-flex;align-items:center;gap:6px;">
       <span style="width:8px;height:8px;border-radius:50%;background:${dotClr};display:inline-block;"></span>
       ${leave.leave_type || '—'} Leave
     </span>`);
  row('cdd-from-row',     'From',         fmt(leave.start_date));
  row('cdd-to-row',       'To',           fmt(leave.end_date));
  row('cdd-duration-row', 'Duration',     durStr);
  row('cdd-days-row',     'Days',         leave.leave_count !== undefined ? leave.leave_count : '—');
  row('cdd-reason-row',   'Reason',       leave.reason || '— Not provided');
  row('cdd-doc-row',      'Document',     leave.document_title || '— None attached');
}

/* ─────────────────────────────────────────
   WIRE UP "View Calendar" BUTTON
   Call this after renderUpcomingLeave().
───────────────────────────────────────── */
function attachCalendarButton() {
  const btn = document.getElementById('open-calendar-btn');
  if (btn) {
    // Remove old listeners by cloning
    const fresh = btn.cloneNode(true);
    btn.parentNode.replaceChild(fresh, btn);
    fresh.addEventListener('click', openCalendarModal);
  }
}

  function handleAuthError() {
    localStorage.clear();
    window.location.href = 'login.html';
  }

  

/* ═══════════════════════════════════════
   PIE CHART
═══════════════════════════════════════ */

let leaveChart = null;

function renderLeaveChart(leaves) {

    const approved =
        leaves.filter(
            l => l.status === 'Approved'
        ).length;

    const pending =
        leaves.filter(
            l => l.status === 'Pending'
        ).length;

    const rejected =
        leaves.filter(
            l => l.status === 'Rejected'
        ).length;

    const cancelled =
        leaves.filter(
            l => l.status === 'Cancelled'
        ).length;

    const canvas =
        document.getElementById(
            'leave-status-chart'
        );

    if (!canvas) return;

    if (leaveChart) {
        leaveChart.destroy();
    }

    leaveChart = new window.Chart(
        canvas,
        {
            type: 'pie',

            data: {
                labels: [
                    'Approved',
                    'Pending',
                    'Rejected',
                    'Cancelled'
                ],

                datasets: [
                    {
                        data: [
                            approved,
                            pending,
                            rejected,
                            cancelled
                        ]
                    }
                ]
            },

            options: {
                responsive: true,

                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        }
    );
}


console.log("renderLeaveChart loaded");
}); // end DOMContentLoaded