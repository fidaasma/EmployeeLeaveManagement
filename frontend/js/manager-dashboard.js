// frontend/js/manager-dashboard.js

document.addEventListener('DOMContentLoaded', () => {
    // 1. Authentication Check
    const token = localStorage.getItem('access_token');
    if (!token) { window.location.href = 'login.html'; return; }

    // --- State Variables ---
    let currentUser = null;
    let selectedLeaveId = null;
    let allLeaveRequestsData = [];
    let leaveChartInst = null;
    
    // Team Status Tracking
    let employeesOnLeaveToday = [];
    let employeesPresentToday = [];
    let uniqueTeamMembers = [];

    // --- Core DOM Elements ---
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    const sections = document.querySelectorAll('.dashboard-section');
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggle-sidebar');
    const closeBtn = document.getElementById('close-sidebar');
    const logoutBtn = document.getElementById('logout-btn');
    const filterSelect = document.getElementById('filter-status');
    const searchInput = document.getElementById('search-history');

    // Initialize Dashboard
    initDashboard();

    /* ══════════════════════════════════════
       THEME MANAGEMENT
    ══════════════════════════════════════ */
    (function () {
        const saved = localStorage.getItem('hrms_theme') || 'light';
        document.documentElement.setAttribute('data-theme', saved);
    })();

    function applyTheme(mode) {
        document.documentElement.setAttribute('data-theme', mode);
        localStorage.setItem('hrms_theme', mode);
        const isDark = mode === 'dark';
        
        const sunIcon  = document.getElementById('theme-icon-sun');
        const moonIcon = document.getElementById('theme-icon-moon');
        const label    = document.getElementById('theme-label');
        if (sunIcon)  sunIcon.style.display  = isDark ? 'none' : 'block';
        if (moonIcon) moonIcon.style.display = isDark ? 'block' : 'none';
        if (label)    label.textContent      = isDark ? 'Dark' : 'Light';
        
        if(allLeaveRequestsData.length > 0) renderLeaveChart();
    }
    
    applyTheme(localStorage.getItem('hrms_theme') || 'light');

    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme');
        applyTheme(cur === 'dark' ? 'light' : 'dark');
    });

    /* ══════════════════════════════════════
       INITIALIZATION
    ══════════════════════════════════════ */
    async function initDashboard() {
        try {
            currentUser = await api.getMe();
            
            if (currentUser.role !== 'manager') {
                alert('Access Denied. You do not have manager privileges.');
                localStorage.clear();
                window.location.href = 'login.html';
                return;
            }

            updateProfileUI(currentUser);
            setCurrentDate();
            await refreshAllData();
            
        } catch (error) {
            console.error("Initialization Error:", error);
            handleAuthError();
        }
    }

    function setCurrentDate() {
        const dateEl = document.getElementById('top-nav-date');
        const subDateEl = document.getElementById('team-status-subtitle');
        const options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
        const dateStr = new Date().toLocaleDateString('en-IN', options);
        if (dateEl) dateEl.textContent = dateStr;
        if (subDateEl) subDateEl.textContent = `As of ${dateStr}`;
    }

    function updateProfileUI(user) {
        const displayName = user.name || user.email;
        const firstName   = displayName.split(' ')[0];
        const initial     = displayName.charAt(0).toUpperCase();

        document.getElementById('display-name').textContent = displayName;
        document.getElementById('user-avatar').textContent = initial;
        document.getElementById('sidebar-name').textContent = displayName;
        document.getElementById('sidebar-avatar').textContent = initial;
        
        const welcomeEl = document.getElementById('welcome-first-name');
        if(welcomeEl) welcomeEl.textContent = firstName;
    }

    /* ══════════════════════════════════════
       NAVIGATION & UI TRIGGERS
    ══════════════════════════════════════ */
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');

            if (window.innerWidth <= 768) sidebar.classList.remove('open');
            if (targetId === 'all-requests-section') applyFilters(); // refresh filters if navigating
        });
    });

    toggleBtn.addEventListener('click', () => sidebar.classList.add('open'));
    closeBtn.addEventListener('click', () => sidebar.classList.remove('open'));
    logoutBtn.addEventListener('click', (e) => { e.preventDefault(); localStorage.clear(); window.location.href = 'login.html'; });

    /* ══════════════════════════════════════
       DATA REFRESH FLOW
    ══════════════════════════════════════ */
    async function refreshAllData() {
        await Promise.all([
            loadDashboardSummary(),
            loadPendingRequests(),
            loadAllRequests() 
        ]);
    }

    function formatDuration(leave) {
        return (leave.duration_type === 'Half Day' && leave.half_day_session) 
            ? `Half Day (${leave.half_day_session})` 
            : (leave.duration_type || 'Full Day');
    }

    function formatDates(leave) {
        return (leave.start_date === leave.end_date) ? leave.start_date : `${leave.start_date} → ${leave.end_date}`;
    }

    /* ══════════════════════════════════════
       SECTION 1: OVERVIEW STATS & CHART
    ══════════════════════════════════════ */
    async function loadDashboardSummary() {
        try {
            const data = await api.request('/manager/dashboard-summary', 'GET');
            document.getElementById('count-pending').textContent = data.pending || data.Pending || 0;
            document.getElementById('count-approved').textContent = data.approved || data.Approved || 0;
            document.getElementById('count-rejected').textContent = data.rejected || data.Rejected || 0;
            document.getElementById('count-cancelled').textContent = data.cancelled || data.Cancelled || 0;
        } catch (error) {
            console.error("Failed to load summary:", error);
        }
    }

    function renderLeaveChart() {
        const canvas = document.getElementById('leave-status-chart');
        if (!canvas || allLeaveRequestsData.length === 0) return;

        const metrics = {
            Approved: allLeaveRequestsData.filter(l => l.status === 'Approved').length,
            Pending: allLeaveRequestsData.filter(l => l.status === 'Pending').length,
            Rejected: allLeaveRequestsData.filter(l => l.status === 'Rejected').length,
            Cancelled: allLeaveRequestsData.filter(l => l.status === 'Cancelled').length
        };

        if (leaveChartInst) leaveChartInst.destroy();

        const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
        leaveChartInst = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: ['Approved', 'Pending', 'Rejected', 'Cancelled'],
                datasets: [{
                    data: [metrics.Approved, metrics.Pending, metrics.Rejected, metrics.Cancelled],
                    backgroundColor: ['#15803d', '#f59e0b', '#be123c', '#94a3b8'],
                    borderWidth: 3, borderColor: isDarkMode ? '#161b22' : '#ffffff', hoverOffset: 6
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: {
                    legend: { position: 'bottom', labels: { font: { family: 'Inter', size: 11, weight: '600' }, color: isDarkMode ? '#94a3b8' : '#3f5373', boxWidth: 10, boxHeight: 10, usePointStyle: true } }
                }
            }
        });
    }

    /* ══════════════════════════════════════
       TEAM STATUS & RECENT ACTIVITY WIDGETS
    ══════════════════════════════════════ */
    window.showTeamPanel = function(type) {
        const panel = document.getElementById('team-panel');
        const listContainer = document.getElementById('team-panel-list');
        const label = document.getElementById('team-panel-label');
        if (!panel || !listContainer) return;
        
        panel.style.display = 'block';
        listContainer.innerHTML = '';
        
        const sourceList = type === 'present' ? employeesPresentToday : employeesOnLeaveToday;
        label.textContent = type === 'present' ? `Present Team Members (${sourceList.length})` : `Employees On Leave (${sourceList.length})`;

        if (sourceList.length === 0) {
            listContainer.innerHTML = `<div style="padding:16px;text-align:center;color:var(--text-dim);font-size:.8rem;">Nobody found in this category today.</div>`;
            return;
        }

        sourceList.forEach(emp => {
            const initial = emp.name.charAt(0).toUpperCase();
            let subText = type === 'present' ? `<span style="color:var(--success)">Available for work</span>` : `<span style="color:var(--warn)">${emp.leaveType} Leave</span>`;
            listContainer.insertAdjacentHTML('beforeend', `
                <div class="tm-emp-item">
                    <div class="tm-emp-info">
                        <div class="tm-emp-avatar">${initial}</div>
                        <div>
                            <div class="tm-emp-name emp-name-link" onclick="window.openEmployeeHistory('${emp.name}', '${emp.id}')">${emp.name}</div>
                            <div class="tm-emp-role">${subText}</div>
                        </div>
                    </div>
                </div>
            `);
        });
    }

    function processTeamStatus(leaves) {
        employeesOnLeaveToday = []; employeesPresentToday = [];
        const uniqueEmpMap = new Map();
        const today = new Date(); today.setHours(0,0,0,0);

        leaves.forEach(leave => {
            const empName = leave.employee_name || (leave.employee ? leave.employee.name : 'Unknown');
            const empId = leave.employee_email || leave.employee_id || empName; 
            if(!uniqueEmpMap.has(empId)) uniqueEmpMap.set(empId, { id: empId, name: empName });
        });

        uniqueTeamMembers = Array.from(uniqueEmpMap.values());

        leaves.forEach(leave => {
            if (leave.status !== 'Approved') return;
            const start = new Date(leave.start_date); start.setHours(0,0,0,0);
            const end = new Date(leave.end_date); end.setHours(0,0,0,0);

            if (today >= start && today <= end) {
                const empName = leave.employee_name || (leave.employee ? leave.employee.name : 'Unknown');
                const empId = leave.employee_email || leave.employee_id || empName;
                if(!employeesOnLeaveToday.find(e => e.id === empId)) {
                    employeesOnLeaveToday.push({ id: empId, name: empName, leaveType: leave.leave_type });
                }
            }
        });

        uniqueTeamMembers.forEach(emp => {
            if(!employeesOnLeaveToday.find(e => e.id === emp.id)) employeesPresentToday.push(emp);
        });

        document.getElementById('team-present-count').textContent = employeesPresentToday.length;
        document.getElementById('team-onleave-count').textContent = employeesOnLeaveToday.length;
        const panel = document.getElementById('team-panel');
        if(panel) panel.style.display = 'none';
    }

    function renderManagerRecentActivity(leaves) {
        const container = document.getElementById('manager-activity-list');
        if (!container) return;

        const typeColors = { Pending: 'warn', Approved: 'ok', Rejected: 'red', Cancelled: 'dim' };
        const typeEmoji  = { Pending: '⏳', Approved: '✅', Rejected: '❌', Cancelled: '🚫' };
        const recent = [...leaves].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 5);

        if (!recent.length) {
            container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:.8rem;">No recent activities found.</div>';
            return;
        }

        const timeAgoStr = (dateStr) => {
            const diff = Date.now() - new Date(dateStr).getTime();
            const minutes = Math.floor(diff / 60000);
            if (minutes < 1) return 'Just now';
            if (minutes < 60) return minutes + 'm ago';
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return hours + 'h ago';
            return Math.floor(hours / 24) + 'd ago';
        };

        container.innerHTML = recent.map(l => {
            const cls = typeColors[l.status] || 'dim';
            const em  = typeEmoji[l.status] || '📝';
            const timeAgo = l.created_at ? timeAgoStr(l.created_at) : '';
            const empName = l.employee_name || (l.employee ? l.employee.name : 'Unknown');
            
            let actionText = l.status === 'Pending' ? `${empName} applied for` : 
                             l.status === 'Approved' ? `You approved ${empName}'s` : 
                             l.status === 'Rejected' ? `You rejected ${empName}'s` : `${empName} cancelled their`;

            return `
                <div class="activity-item" style="padding: 12px 20px; cursor:pointer;" onclick="window.openLeaveDetailsModalById(${l.id})">
                    <div class="activity-dot ${cls}">${em}</div>
                    <div class="activity-content">
                        <div class="activity-text" style="font-size:.78rem;">${actionText} ${l.leave_type} Leave</div>
                        <div class="activity-time">${timeAgo}</div>
                    </div>
                </div>`;
        }).join('');
    }

    /* ══════════════════════════════════════
       SECTION 2: PENDING REQUESTS (WITH BULK)
    ══════════════════════════════════════ */
    async function loadPendingRequests() {
        const tbody = document.getElementById('pending-tbody');
        tbody.innerHTML = '<tr><td colspan="9" class="text-center" style="padding:32px;">Loading pending requests...</td></tr>';
        
        try {
            const pendingLeaves = await api.request('/manager/pending-leaves', 'GET');
            tbody.innerHTML = '';
            document.getElementById('select-all-pending').checked = false;
            toggleBulkActions();

            if (pendingLeaves.length === 0) {
                tbody.innerHTML = `<tr><td colspan="9" class="text-center" style="padding:40px; color:var(--text-dim)">
                    <div style="font-size:2rem; margin-bottom:10px;">🎉</div><div style="font-weight:600">All caught up!</div>No pending leave requests at the moment.
                </td></tr>`;
                return;
            }

            const typeColors = { Casual:'#2563eb', Sick:'#be123c', WFH:'#ca8a04' };

            pendingLeaves.forEach(leave => {
                const durationStr = formatDuration(leave);
                const dateStr = formatDates(leave);
                const empName = leave.employee_name || (leave.employee ? leave.employee.name : 'Unknown');
                const empId = leave.employee_email || leave.employee_id || empName;
                const reason = leave.reason || 'No reason provided';
                const typeClr = typeColors[leave.leave_type] || '#7a92b8';

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td style="text-align:center" onclick="event.stopPropagation()"><input type="checkbox" class="pending-cb" value="${leave.id}" style="cursor:pointer"></td>
                    <td style="font-weight:700; font-size:.75rem; color:var(--text-dim)">#${leave.id}</td>
                    <td><span class="emp-name-link" onclick="event.stopPropagation(); window.openEmployeeHistory('${empName}', '${empId}')">${empName}</span></td>
                    <td><div style="display:flex; align-items:center; gap:6px;"><span style="width:8px; height:8px; border-radius:50%; background:${typeClr}"></span>${leave.leave_type}</div></td>
                    <td style="font-size:.8rem">${durationStr}</td>
                    <td style="font-size:.8rem">${dateStr}</td>
                    <td style="max-width: 150px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${reason}">${reason}</td>
                    <td><span class="chip chip-warn">Pending</span></td>
                    <td onclick="event.stopPropagation()">
                        <div style="display:flex; gap:6px;">
                            <button class="btn btn-sm btn-success-soft action-approve-btn" data-id="${leave.id}">Approve</button>
                            <button class="btn btn-sm btn-danger-soft action-reject-btn" data-id="${leave.id}">Reject</button>
                        </div>
                    </td>
                `;
                tr.style.cursor = 'pointer';
                tr.addEventListener('click', () => openLeaveDetailsModal(leave));
                tbody.appendChild(tr);
            });

            attachActionListeners();

            // Bulk Checkbox listeners
            const selectAllCb = document.getElementById('select-all-pending');
            const itemCbs = document.querySelectorAll('.pending-cb');
            
            selectAllCb.addEventListener('change', (e) => {
                itemCbs.forEach(cb => cb.checked = e.target.checked);
                toggleBulkActions();
            });

            itemCbs.forEach(cb => {
                cb.addEventListener('change', () => {
                    const allChecked = Array.from(itemCbs).every(c => c.checked);
                    selectAllCb.checked = allChecked;
                    toggleBulkActions();
                });
            });

        } catch (error) {
            console.error("Failed to load pending leaves:", error);
            tbody.innerHTML = `<tr><td colspan="9" class="text-center text-danger" style="padding:32px;">Error: ${error.message}</td></tr>`;
        }
    }

    function toggleBulkActions() {
        const checkedCount = document.querySelectorAll('.pending-cb:checked').length;
        const bulkWrap = document.getElementById('bulk-actions-wrapper');
        if(checkedCount > 0) {
            bulkWrap.classList.remove('hidden');
            document.getElementById('bulk-approve-btn').textContent = `Approve Selected (${checkedCount})`;
            document.getElementById('bulk-reject-btn').textContent = `Reject Selected (${checkedCount})`;
        } else {
            bulkWrap.classList.add('hidden');
        }
    }

    // Bulk Approve Submit
    document.getElementById('bulk-approve-btn').addEventListener('click', async () => {
        const checkedBoxes = document.querySelectorAll('.pending-cb:checked');
        if(checkedBoxes.length === 0) return;
        
        if(!confirm(`Are you sure you want to APPROVE ${checkedBoxes.length} leave requests?`)) return;

        const btn = document.getElementById('bulk-approve-btn');
        const origText = btn.textContent;
        btn.disabled = true; btn.textContent = 'Processing...';

        let successCount = 0;
        for (let cb of checkedBoxes) {
            try {
                await api.request(`/manager/approve/${cb.value}`, 'PUT', { manager_comment: "Bulk Approved" });
                successCount++;
            } catch(e) { console.error(`Failed to approve ${cb.value}`, e); }
        }

        showStatusMessage(`Bulk action complete: ${successCount} requests approved.`);
        await refreshAllData();
        btn.disabled = false; btn.textContent = origText;
    });

    // Bulk Reject Submit
    document.getElementById('bulk-reject-btn').addEventListener('click', async () => {
        const checkedBoxes = document.querySelectorAll('.pending-cb:checked');
        if(checkedBoxes.length === 0) return;
        
        const reason = prompt(`Enter rejection reason for these ${checkedBoxes.length} requests:\n(Required)`);
        if(reason === null || reason.trim() === "") {
            alert("A reason is required to bulk reject."); return;
        }

        const btn = document.getElementById('bulk-reject-btn');
        const origText = btn.textContent;
        btn.disabled = true; btn.textContent = 'Processing...';

        let successCount = 0;
        for (let cb of checkedBoxes) {
            try {
                await api.request(`/manager/reject/${cb.value}`, 'PUT', { manager_comment: reason.trim() });
                successCount++;
            } catch(e) { console.error(`Failed to reject ${cb.value}`, e); }
        }

        showStatusMessage(`Bulk action complete: ${successCount} requests rejected.`, true);
        await refreshAllData();
        btn.disabled = false; btn.textContent = origText;
    });

    /* ══════════════════════════════════════
       SECTION 3: ALL REQUESTS (HISTORY & EXPORT)
    ══════════════════════════════════════ */
    async function loadAllRequests() {
        const tbody = document.getElementById('all-requests-tbody');
        tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="padding:32px;">Loading all requests...</td></tr>';
        
        try {
            allLeaveRequestsData = await api.request('/manager/all-leaves', 'GET');
            applyFilters(); // Renders the table based on current search/filter state
            
            renderLeaveChart(); 
            processTeamStatus(allLeaveRequestsData);
            renderManagerRecentActivity(allLeaveRequestsData);

        } catch (error) {
            console.error("Failed to load all leaves:", error);
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger" style="padding:32px;">Error: ${error.message}</td></tr>`;
        }
    }

    function applyFilters() {
        const statusVal = filterSelect.value;
        const searchVal = searchInput.value.toLowerCase().trim();

        let filteredData = allLeaveRequestsData;

        if (statusVal !== 'All') {
            filteredData = filteredData.filter(l => l.status === statusVal);
        }

        if (searchVal) {
            filteredData = filteredData.filter(l => {
                const name = (l.employee_name || l.employee?.name || '').toLowerCase();
                const email = (l.employee_email || l.employee?.email || '').toLowerCase();
                return name.includes(searchVal) || email.includes(searchVal);
            });
        }

        renderAllRequestsTable(filteredData);
    }

    filterSelect.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);

    function renderAllRequestsTable(data) {
        const tbody = document.getElementById('all-requests-tbody');
        tbody.innerHTML = '';

        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding:40px; color:var(--text-dim)">
                <div style="font-size:2rem; margin-bottom:10px;">📋</div><div style="font-weight:600">No records found.</div>
            </td></tr>`;
            return;
        }

        const chipMap = { Pending: 'chip-warn', Approved: 'chip-ok', Rejected: 'chip-red', Cancelled: 'chip-dim' };
        const typeColors = { Casual:'#2563eb', Sick:'#be123c', WFH:'#ca8a04' };
        
        const today = new Date();
        today.setHours(0,0,0,0);

        data.forEach(leave => {
            const statusClass = chipMap[leave.status] || 'chip-dim';
            const durationStr = formatDuration(leave);
            const dateStr = formatDates(leave);
            const empName = leave.employee_name || (leave.employee ? leave.employee.name : 'Unknown');
            const empId = leave.employee_email || leave.employee_id || empName;
            const typeClr = typeColors[leave.leave_type] || '#7a92b8';

            // Check if future editable
            const startDate = new Date(leave.start_date);
            const isEditable = (startDate >= today) && (leave.status === 'Approved' || leave.status === 'Rejected');

            let actionHtml = `<span style="color:var(--text-dim);font-size:.75rem;">—</span>`;
            
            if (leave.status === 'Pending') {
                 actionHtml = `<button class="btn btn-sm btn-outline-dark" onclick="event.stopPropagation(); window.openLeaveDetailsModalById(${leave.id})">Review</button>`;
            } else if (isEditable) {
                const oppositeAction = leave.status === 'Approved' ? 'Reject' : 'Approve';
                const btnClass = leave.status === 'Approved' ? 'btn-danger-soft action-reject-btn' : 'btn-success-soft action-approve-btn';
                actionHtml = `<button class="btn btn-sm ${btnClass}" data-id="${leave.id}" onclick="event.stopPropagation()">Change to ${oppositeAction}</button>`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="font-weight:700; font-size:.75rem; color:var(--text-dim)">#${leave.id}</td>
                <td><span class="emp-name-link" onclick="event.stopPropagation(); window.openEmployeeHistory('${empName}', '${empId}')">${empName}</span></td>
                <td><div style="display:flex; align-items:center; gap:6px;"><span style="width:8px; height:8px; border-radius:50%; background:${typeClr}"></span>${leave.leave_type}</div></td>
                <td style="font-size:.8rem">${durationStr}</td>
                <td style="font-size:.8rem">${dateStr}</td>
                <td><span class="chip ${statusClass}">${leave.status}</span></td>
                <td>${actionHtml}</td>
            `;
            tr.style.cursor = 'pointer';
            tr.addEventListener('click', () => openLeaveDetailsModal(leave));
            tbody.appendChild(tr);
        });

        // Re-attach listeners for dynamically generated edit buttons in history
        attachActionListeners();
    }

    // CSV Export Logic
    document.getElementById('export-csv-btn').addEventListener('click', () => {
        // Use currently filtered data based on DOM rows (or re-filter)
        const statusVal = filterSelect.value;
        const searchVal = searchInput.value.toLowerCase().trim();
        let exportData = allLeaveRequestsData;

        if (statusVal !== 'All') exportData = exportData.filter(l => l.status === statusVal);
        if (searchVal) {
            exportData = exportData.filter(l => {
                const n = (l.employee_name || l.employee?.name || '').toLowerCase();
                return n.includes(searchVal);
            });
        }

        if(exportData.length === 0) { alert("No data to export."); return; }

        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Leave ID,Employee Name,Leave Type,Duration,Start Date,End Date,Days,Status,Applied On,Manager Comment\n";

        exportData.forEach(l => {
            const empName = (l.employee_name || l.employee?.name || 'Unknown').replace(/,/g, '');
            const comment = (l.manager_comment || '').replace(/,/g, ';').replace(/\n/g, ' '); // sanitize csv commas
            const applied = l.created_at ? new Date(l.created_at).toLocaleDateString('en-IN') : '';
            
            const row = `${l.id},${empName},${l.leave_type},${l.duration_type},${l.start_date},${l.end_date},${l.leave_count||1},${l.status},${applied},${comment}`;
            csvContent += row + "\n";
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Leave_History_Export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    /* ══════════════════════════════════════
       MODALS: APPROVE & REJECT
    ══════════════════════════════════════ */
    function closeModalStr(id) { document.getElementById(id)?.classList.remove('show'); }
    function openModalStr(id)  { document.getElementById(id)?.classList.add('show'); }

    document.querySelectorAll('.close-modal, .close-modal-btn, [data-modal]').forEach(el => {
        el.addEventListener('click', () => {
            closeModalStr('approve-modal');
            closeModalStr('reject-modal');
            closeModalStr('details-modal');
            closeModalStr('employee-history-modal');
            document.getElementById('approve-comment').value = '';
            document.getElementById('reject-comment').value = '';
            document.getElementById('reject-error').classList.add('hidden');
            selectedLeaveId = null;
        });
    });

    // Close on backdrop
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('show'); });
    });

    function attachActionListeners() {
        document.querySelectorAll('.action-approve-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                selectedLeaveId = e.target.getAttribute('data-id');
                document.getElementById('approve-modal-text').textContent = `Are you sure you want to approve request #${selectedLeaveId}?`;
                openModalStr('approve-modal');
            });
        });

        document.querySelectorAll('.action-reject-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                selectedLeaveId = e.target.getAttribute('data-id');
                document.getElementById('reject-modal-text').textContent = `Are you sure you want to reject request #${selectedLeaveId}?`;
                openModalStr('reject-modal');
            });
        });
    }

    function showStatusMessage(message, isError = false) {
        const alertBox = document.getElementById('pending-alert');
        alertBox.textContent = message;
        alertBox.className = `alert ${isError ? 'alert-danger' : 'alert-success'}`;
        alertBox.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => alertBox.classList.add('hidden'), 5000);
    }

    document.getElementById('confirm-approve-btn').addEventListener('click', async () => {
        if (!selectedLeaveId) return;
        const comment = document.getElementById('approve-comment').value;
        const btn = document.getElementById('confirm-approve-btn');
        btn.disabled = true; btn.textContent = 'Processing...';

        try {
            await api.request(`/manager/approve/${selectedLeaveId}`, 'PUT', { manager_comment: comment });
            closeModalStr('approve-modal');
            document.getElementById('approve-comment').value = '';
            showStatusMessage(`Leave Request #${selectedLeaveId} has been Approved.`);
            await refreshAllData();
            // If details modal is open behind it, close it too
            closeModalStr('details-modal');
        } catch (error) {
            alert(error.message || "Failed to approve leave.");
        } finally {
            btn.disabled = false; btn.textContent = 'Approve Leave';
            selectedLeaveId = null;
        }
    });

    document.getElementById('confirm-reject-btn').addEventListener('click', async () => {
        if (!selectedLeaveId) return;
        const commentInput = document.getElementById('reject-comment');
        const comment = commentInput.value.trim();
        const errorDiv = document.getElementById('reject-error');

        if (!comment) {
            errorDiv.textContent = 'Manager comment is required to reject a leave.';
            errorDiv.classList.remove('hidden');
            commentInput.focus();
            return;
        }

        errorDiv.classList.add('hidden');
        const btn = document.getElementById('confirm-reject-btn');
        btn.disabled = true; btn.textContent = 'Processing...';

        try {
            await api.request(`/manager/reject/${selectedLeaveId}`, 'PUT', { manager_comment: comment });
            closeModalStr('reject-modal');
            commentInput.value = '';
            showStatusMessage(`Leave Request #${selectedLeaveId} has been Rejected.`, true);
            await refreshAllData();
            closeModalStr('details-modal');
        } catch (error) {
            errorDiv.textContent = error.message || "Failed to reject leave.";
            errorDiv.classList.remove('hidden');
        } finally {
            btn.disabled = false; btn.textContent = 'Reject Leave';
            selectedLeaveId = null;
        }
    });

    /* ══════════════════════════════════════
       DETAILS MODAL & SMART DOC LINK
    ══════════════════════════════════════ */
    // Helper to open details via ID from onclick strings
    window.openLeaveDetailsModalById = function(id) {
        const leave = allLeaveRequestsData.find(l => String(l.id) === String(id));
        if(leave) openLeaveDetailsModal(leave);
    };

    function openLeaveDetailsModal(leave) {
        document.getElementById('details-modal-title').textContent = `Leave Request Details #${leave.id}`;
        
        const chipMap = { Pending: 'chip-warn', Approved: 'chip-ok', Rejected: 'chip-red', Cancelled: 'chip-dim' };
        const typeColors = { Casual: '#2563eb', Sick: '#be123c', WFH: '#ca8a04' };

        const dateStr = formatDates(leave);
        const durationStr = formatDuration(leave);
        const appliedDateFormatted = leave.created_at ? new Date(leave.created_at).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '—';
        const empName = leave.employee_name || (leave.employee ? leave.employee.name : 'Unknown');

        // Smart Document Linking (If it looks like a URL, make it clickable, else just text)
        let docHtml = '— No document attached';
        if (leave.document_title) {
            if (leave.document_title.startsWith('http')) {
                docHtml = `<a href="${leave.document_title}" target="_blank" style="color:var(--blue-mid); text-decoration:underline;">View Attached Document ↗</a>`;
            } else {
                docHtml = `<span style="font-style:italic">${leave.document_title}</span>`;
            }
        }

        const detailsData = [
            { icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>`, label: 'Employee', value: `<span style="font-weight:700">${empName}</span>` },
            { icon: `<circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>`, label: 'Leave Type', value: `<div style="display:flex; align-items:center; gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:${typeColors[leave.leave_type] || '#7a92b8'};"></span><span style="font-weight:600;">${leave.leave_type} Leave</span></div>` },
            { icon: `<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>`, label: 'Dates', value: dateStr },
            { icon: `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`, label: 'Duration', value: `${durationStr} · ${leave.leave_count || 1} day(s)` },
            { icon: `<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>`, label: 'Employee Reason', value: leave.reason || '— Not provided' },
            { icon: `<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>`, label: 'Supporting Document', value: docHtml },
            { icon: `<path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>`, label: 'Current Status', value: `<span class="chip ${chipMap[leave.status] || 'chip-dim'}">${leave.status}</span>` },
            { icon: `<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>`, label: 'Manager Comment', value: leave.manager_comment || (leave.status === 'Rejected' ? leave.rejection_reason || 'No comment provided.' : '—') },
            { icon: `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`, label: 'Applied On', value: appliedDateFormatted }
        ];

        let detailsHtml = '';
        detailsData.forEach(row => {
            detailsHtml += `
                <div class="detail-row">
                    <div class="detail-icon"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">${row.icon}</svg></div>
                    <div style="flex:1;min-width:0;">
                        <div class="detail-label">${row.label}</div>
                        <div class="detail-value">${row.value}</div>
                    </div>
                </div>
            `;
        });

        // If leave is pending, add Quick Action buttons directly inside the details modal
        if (leave.status === 'Pending') {
            detailsHtml += `
            <div style="margin-top:20px; padding-top:16px; border-top:1px solid var(--border); display:flex; justify-content:flex-end; gap:10px;">
                <button class="btn btn-md btn-success-soft action-approve-btn" data-id="${leave.id}">Approve This Request</button>
                <button class="btn btn-md btn-danger-soft action-reject-btn" data-id="${leave.id}">Reject</button>
            </div>
            `;
        }

        document.getElementById('details-modal-body').innerHTML = detailsHtml;
        
        // Re-attach listeners for dynamically injected modal buttons
        attachActionListeners();
        
        openModalStr('details-modal');
    }


    /* ══════════════════════════════════════
       NEW: EMPLOYEE HISTORY PROFILE MODAL
    ══════════════════════════════════════ */
    window.openEmployeeHistory = function(empName, empId) {
        // Filter history just for this employee
        const empHistory = allLeaveRequestsData.filter(l => {
            const lId = l.employee_email || l.employee_id || l.employee_name || (l.employee ? l.employee.name : '');
            return lId === empId || l.employee_name === empName;
        });

        document.getElementById('eh-name').textContent = empName;
        document.getElementById('eh-avatar').textContent = empName.charAt(0).toUpperCase();
        
        // Find email if it exists
        const emailRec = empHistory.find(l => l.employee_email || (l.employee && l.employee.email));
        document.getElementById('eh-email').textContent = emailRec ? (emailRec.employee_email || emailRec.employee.email) : 'Employee Record';

        // Calculate stats
        const appr = empHistory.filter(l => l.status === 'Approved').length;
        const rej = empHistory.filter(l => l.status === 'Rejected').length;
        const pend = empHistory.filter(l => l.status === 'Pending').length;

        document.getElementById('eh-approved-count').textContent = appr;
        document.getElementById('eh-rejected-count').textContent = rej;
        document.getElementById('eh-pending-count').textContent = pend;

        // Render mini table
        const tbody = document.getElementById('eh-tbody');
        tbody.innerHTML = '';
        if (empHistory.length === 0) {
             tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:20px;">No requests found.</td></tr>';
        } else {
            const chipMap = { Pending: 'chip-warn', Approved: 'chip-ok', Rejected: 'chip-red', Cancelled: 'chip-dim' };
            // Sort by most recent start date
            empHistory.sort((a,b) => new Date(b.start_date) - new Date(a.start_date)).forEach(l => {
                const dates = formatDates(l);
                const cls = chipMap[l.status] || 'chip-dim';
                tbody.insertAdjacentHTML('beforeend', `
                    <tr style="cursor:pointer;" onclick="window.openLeaveDetailsModalById(${l.id})">
                        <td style="font-weight:600; font-size:.8rem;">${l.leave_type}</td>
                        <td style="font-size:.8rem;">${dates}</td>
                        <td><span class="chip ${cls}" style="font-size:.6rem;">${l.status}</span></td>
                    </tr>
                `);
            });
        }

        openModalStr('employee-history-modal');
    };

    /* ══════════════════════════════════════
       PROFILE DRAWER (MANAGER)
    ══════════════════════════════════════ */
    const profileOverlay = document.getElementById('profile-overlay');
    const profileDrawer = document.getElementById('profile-drawer');

    document.getElementById('profile-trigger').addEventListener('click', openProfileDrawer);
    document.getElementById('sidebar-profile-trigger').addEventListener('click', openProfileDrawer);
    
    document.getElementById('pd-close').addEventListener('click', closeProfileDrawer);
    profileOverlay.addEventListener('click', closeProfileDrawer);

    function openProfileDrawer() {
        profileOverlay.classList.add('show');
        profileDrawer.classList.add('open');
        document.body.style.overflow = 'hidden';
        loadProfile();
    }
    
    function closeProfileDrawer() {
        profileOverlay.classList.remove('show');
        profileDrawer.classList.remove('open');
        document.body.style.overflow = '';
        document.getElementById('profile-error').classList.add('hidden');
        document.getElementById('profile-success').classList.add('hidden');
        document.getElementById('pw-error').classList.add('hidden');
        document.getElementById('pw-success').classList.add('hidden');
    }

    async function loadProfile() {
        try {
            const data = await api.request('/profile', 'GET');
            document.getElementById('pd-name').value = data.name || '';
            document.getElementById('pd-email').value = data.email || '';
            document.getElementById('pd-department').value = data.department || '';
            
            const initial = (data.name || data.email || '?').charAt(0).toUpperCase();
            document.getElementById('pd-avatar').textContent = initial;
            document.getElementById('pd-header-name').textContent = data.name || data.email;
        } catch (err) {
            console.error('Profile load failed:', err);
        }
    }

    document.getElementById('save-profile-btn').addEventListener('click', async () => {
        const name = document.getElementById('pd-name').value.trim();
        const department = document.getElementById('pd-department').value.trim();
        const errEl = document.getElementById('profile-error');
        const sucEl = document.getElementById('profile-success');
        
        errEl.classList.add('hidden'); sucEl.classList.add('hidden');

        if (!name) { 
            errEl.textContent = 'Name is required.'; errEl.classList.remove('hidden'); return; 
        }

        try {
            await api.request('/profile', 'PUT', { name, department });
            sucEl.classList.remove('hidden');
            currentUser.name = name;
            updateProfileUI(currentUser);
            setTimeout(() => sucEl.classList.add('hidden'), 3000);
        } catch (err) {
            errEl.textContent = err.message || 'Failed to save.'; errEl.classList.remove('hidden');
        }
    });

    document.getElementById('update-pw-btn').addEventListener('click', async () => {
        const current = document.getElementById('pd-current-pw').value;
        const newPw   = document.getElementById('pd-new-pw').value;
        const confirm = document.getElementById('pd-confirm-pw').value;
        
        const errEl = document.getElementById('pw-error');
        const sucEl = document.getElementById('pw-success');
        errEl.classList.add('hidden'); sucEl.classList.add('hidden');

        if (!current || !newPw) {
            errEl.textContent = "Please fill in all fields."; errEl.classList.remove('hidden'); return;
        }

        try {
            await api.request('/change-password', 'PUT', { 
                current_password: current, 
                new_password: newPw, 
                confirm_password: confirm 
            });
            sucEl.classList.remove('hidden');
            document.getElementById('pd-current-pw').value = '';
            document.getElementById('pd-new-pw').value = '';
            document.getElementById('pd-confirm-pw').value = '';
            setTimeout(() => sucEl.classList.add('hidden'), 3000);
        } catch (err) {
            errEl.textContent = err.message || "Failed to update password."; errEl.classList.remove('hidden');
        }
    });

    function handleAuthError() {
        localStorage.clear();
        window.location.href = 'login.html';
    }
});