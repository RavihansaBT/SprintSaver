document.addEventListener('DOMContentLoaded', () => {
    // --- STATE ---
    let state = {
        masterTickets: [],
        dailyLogs: [],
        jiraUrl: '',
        editingLogId: null,
        theme: 'dark' // Default to dark
    };

    // --- DOM ELEMENTS ---
    const themeToggleBtn = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');

    const tabs = {
        timeline: document.getElementById('tab-timeline'),
        settings: document.getElementById('tab-settings')
    };
    const views = {
        timeline: document.getElementById('view-timeline'),
        settings: document.getElementById('view-settings')
    };

    // Settings Elements
    const jiraUrlInput = document.getElementById('setting-jira-url');
    const openJiraBtn = document.getElementById('btn-open-jira');
    const issueKeyInput = document.getElementById('setting-issue-key');
    const addTicketBtn = document.getElementById('btn-add-ticket');
    const ticketList = document.getElementById('ticket-list');
    const settingsError = document.getElementById('settings-error');

    // Timeline Elements
    const logIssueKeySelect = document.getElementById('log-issue-key');
    const logDescriptionInput = document.getElementById('log-description');
    const logDateInput = document.getElementById('log-date');
    const logStartTimeInput = document.getElementById('log-start-time');
    const logDurationInput = document.getElementById('log-duration');
    const addLogBtn = document.getElementById('btn-add-log');
    const saveEditBtn = document.getElementById('btn-save-edit');
    const cancelEditBtn = document.getElementById('btn-cancel-edit');
    const timelineContainer = document.getElementById('timeline-container');
    const submitJiraBtn = document.getElementById('btn-submit-jira');

    // Accordion Elements
    const accLogWork = document.getElementById('acc-log-work');
    const accTimelineList = document.getElementById('acc-timeline-list');
    const headerLogWork = document.getElementById('header-log-work');
    const headerTimelineList = document.getElementById('header-timeline-list');
    const miniTimelineContainer = document.getElementById('mini-timeline');

    // Set default date to today
    logDateInput.valueAsDate = new Date();

    // --- INITIALIZATION ---
    loadState();

    // --- EVENT LISTENERS ---
    
    // Accordion
    headerLogWork.addEventListener('click', () => toggleAccordion('log-work'));
    headerTimelineList.addEventListener('click', () => toggleAccordion('timeline-list'));

    // Tabs
    tabs.timeline.addEventListener('click', () => switchTab('timeline'));
    tabs.settings.addEventListener('click', () => switchTab('settings'));

    // Theme
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Settings
    addTicketBtn.addEventListener('click', handleAddTicket);
    
    jiraUrlInput.addEventListener('input', (e) => {
        validateJiraUrlBtn(e.target.value);
    });

    jiraUrlInput.addEventListener('change', (e) => {
        state.jiraUrl = e.target.value.replace(/\/$/, ''); // Remove trailing slash
        saveState();
        validateJiraUrlBtn(state.jiraUrl);
    });

    openJiraBtn.addEventListener('click', () => {
        let url = jiraUrlInput.value;
        if (url && !url.startsWith('http')) {
            url = 'https://' + url;
        }
        if (url) {
            chrome.windows.create({ url: url });
        }
    });

    // Date change listener to update mini timeline
    logDateInput.addEventListener('change', renderMiniTimeline);

    // Timeline
    addLogBtn.addEventListener('click', handleAddLog);
    saveEditBtn.addEventListener('click', handleSaveEdit);
    cancelEditBtn.addEventListener('click', resetForm);
    submitJiraBtn.addEventListener('click', handleSubmitToJira);

    // --- FUNCTIONS ---

    function switchTab(tabName) {
        // Update Tab Buttons
        Object.values(tabs).forEach(tab => tab.classList.remove('active'));
        tabs[tabName].classList.add('active');

        // Update Views
        Object.values(views).forEach(view => view.classList.remove('active'));
        views[tabName].classList.add('active');

        // Reset Accordion to default state when switching to Timeline tab
        if (tabName === 'timeline') {
            toggleAccordion('log-work');
        }
    }

    function toggleAccordion(section) {
        if (section === 'log-work') {
            accLogWork.classList.remove('collapsed');
            accLogWork.classList.add('expanded');
            accLogWork.querySelector('.chevron').textContent = '▼';

            accTimelineList.classList.remove('expanded');
            accTimelineList.classList.add('collapsed');
            accTimelineList.querySelector('.chevron').textContent = '▶';
            
            renderMiniTimeline(); // Refresh mini timeline when opening log work
        } else {
            accLogWork.classList.remove('expanded');
            accLogWork.classList.add('collapsed');
            accLogWork.querySelector('.chevron').textContent = '▶';

            accTimelineList.classList.remove('collapsed');
            accTimelineList.classList.add('expanded');
            accTimelineList.querySelector('.chevron').textContent = '▼';
        }
    }

    function loadState() {
        chrome.storage.local.get(['masterTickets', 'dailyLogs', 'jiraUrl', 'theme'], (result) => {
            // Migration: Convert strings to objects if necessary
            const rawTickets = result.masterTickets || [];
            state.masterTickets = rawTickets.map(t => {
                return (typeof t === 'string') ? { key: t, summary: '' } : t;
            });

            state.dailyLogs = result.dailyLogs || [];
            state.jiraUrl = result.jiraUrl || '';
            
            // Theme logic
            if (result.theme) {
                state.theme = result.theme;
            } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
                state.theme = 'light';
            } else {
                state.theme = 'dark';
            }
            applyTheme();

            // Update UI
            jiraUrlInput.value = state.jiraUrl;
            validateJiraUrlBtn(state.jiraUrl);
            renderTicketList();
            updateIssueDropdown();
            renderTimeline();
            renderMiniTimeline();
        });
    }

    function saveState() {
        chrome.storage.local.set({
            masterTickets: state.masterTickets,
            dailyLogs: state.dailyLogs,
            jiraUrl: state.jiraUrl,
            theme: state.theme
        });
    }

    function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.theme);
        themeIcon.textContent = state.theme === 'dark' ? '🌙' : '☀️';
    }

    function toggleTheme() {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme();
        saveState();
    }

    function validateJiraUrlBtn(url) {
        if (url && url.length > 5) { // Basic length check
            openJiraBtn.disabled = false;
            openJiraBtn.title = `Open ${url} in new window`;
        } else {
            openJiraBtn.disabled = true;
            openJiraBtn.title = 'Enter a valid Jira URL';
        }
    }

    // --- SETTINGS LOGIC ---

    async function handleAddTicket() {
        const key = issueKeyInput.value.trim().toUpperCase();
        if (!key) return;
        if (!state.jiraUrl) {
            showError('Please enter a Jira URL first.');
            return;
        }

        settingsError.textContent = 'Validating...';
        
        try {
            const response = await fetch(`${state.jiraUrl}/rest/api/3/issue/${key}`, {
                method: 'GET',
                credentials: 'include'
            });

            if (response.status === 200) {
                if (!state.masterTickets.some(t => t.key === key)) {
                    const data = await response.json();
                    const summary = data.fields.summary || '';
                    state.masterTickets.push({ key, summary });
                    saveState();
                    renderTicketList();
                    updateIssueDropdown();
                    issueKeyInput.value = '';
                    settingsError.textContent = '';
                } else {
                    showError('Ticket already exists.');
                }
            } else {
                showError(`Invalid Issue Key or Auth Error (${response.status})`);
            }
        } catch (error) {
            showError('Network Error. Check URL and Permissions.');
            console.error(error);
        }
    }

    function showError(msg) {
        settingsError.textContent = msg;
        setTimeout(() => settingsError.textContent = '', 3000);
    }

    function renderTicketList() {
        ticketList.innerHTML = '';
        state.masterTickets.forEach(ticket => {
            const key = ticket.key;
            const summary = ticket.summary;
            const displayText = summary ? `${key} - ${summary}` : key;

            const li = document.createElement('li');
            li.className = 'ticket-item';
            li.innerHTML = `
                <span title="${displayText}" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 280px;">${displayText}</span>
                <button class="delete-btn" data-key="${key}">&times;</button>
            `;
            ticketList.appendChild(li);
        });

        // Add delete listeners
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const keyToDelete = e.target.dataset.key;
                state.masterTickets = state.masterTickets.filter(t => t.key !== keyToDelete);
                saveState();
                renderTicketList();
                updateIssueDropdown();
            });
        });
    }

    function updateIssueDropdown() {
        logIssueKeySelect.innerHTML = '<option value="" disabled selected>Select Issue</option>';
        state.masterTickets.forEach(ticket => {
            const option = document.createElement('option');
            option.value = ticket.key;
            option.textContent = ticket.summary ? `${ticket.key} - ${ticket.summary}` : ticket.key;
            logIssueKeySelect.appendChild(option);
        });
    }

    // --- TIMELINE LOGIC ---

    function handleAddLog() {
        const issueKey = logIssueKeySelect.value;
        const description = logDescriptionInput.value;
        const dateVal = logDateInput.value;
        const startTime = logStartTimeInput.value;
        const duration = parseInt(logDurationInput.value);

        if (!issueKey || !dateVal || !startTime || !duration) {
            alert('Please fill in all fields');
            return;
        }

        const start = new Date(dateVal);
        const [hours, minutes] = startTime.split(':');
        start.setHours(hours, minutes, 0, 0);

        const end = new Date(start.getTime() + duration * 60000);

        const newLog = {
            id: Date.now().toString(),
            issueKey,
            description,
            startTime: start.toISOString(),
            durationMinutes: duration,
            endTime: end.toISOString()
        };

        state.dailyLogs.push(newLog);
        saveState();
        renderTimeline();
        renderMiniTimeline();
        resetForm();
    }

    function renderTimeline() {
        timelineContainer.innerHTML = '';
        
        // Sort logs by start time
        const sortedLogs = [...state.dailyLogs].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

        if (sortedLogs.length === 0) {
            timelineContainer.innerHTML = '<p style="text-align:center; color:#6b778c;">No logs yet.</p>';
            return;
        }

        for (let i = 0; i < sortedLogs.length; i++) {
            const currentLog = sortedLogs[i];
            const nextLog = sortedLogs[i + 1];

            // Check for conflicts (overlap with ANY other log)
            let isConflict = false;
            for (let j = 0; j < sortedLogs.length; j++) {
                if (i === j) continue;
                if (checkOverlap(currentLog, sortedLogs[j])) {
                    isConflict = true;
                    break;
                }
            }

            // Render Log Block
            const block = createTimelineBlock(currentLog, isConflict);
            timelineContainer.appendChild(block);

            // Check for Gaps
            if (nextLog) {
                const currentEnd = new Date(currentLog.endTime);
                const nextStart = new Date(nextLog.startTime);
                
                // If there is a gap > 1 minute
                if (nextStart > currentEnd && (nextStart - currentEnd) > 60000) {
                    const gapMinutes = Math.round((nextStart - currentEnd) / 60000);
                    const gapBlock = createGapBlock(gapMinutes);
                    timelineContainer.appendChild(gapBlock);
                }
            }
        }
    }

    function checkOverlap(logA, logB) {
        const startA = new Date(logA.startTime).getTime();
        const endA = new Date(logA.endTime).getTime();
        const startB = new Date(logB.startTime).getTime();
        const endB = new Date(logB.endTime).getTime();

        return (startA < endB && endA > startB);
    }

    function createTimelineBlock(log, isConflict) {
        const div = document.createElement('div');
        div.className = `timeline-block ${isConflict ? 'conflict' : ''}`;
        
        const start = new Date(log.startTime);
        const end = new Date(log.endTime);
        const timeString = `${formatTime(start)} - ${formatTime(end)}`;

        const ticket = state.masterTickets.find(t => t.key === log.issueKey);
        const summary = ticket ? ticket.summary : '';

        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items: flex-start;">
                <div>
                    <span class="block-time">${timeString}</span>
                    <span class="block-key">${log.issueKey}</span>
                    ${summary ? `<div style="font-size:12px; color:var(--text-color); margin-top:2px;">${summary}</div>` : ''}
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    <span>${log.durationMinutes}m</span>
                    <button class="delete-log-btn" title="Delete Log">&times;</button>
                </div>
            </div>
            <div style="margin-top:4px; color:var(--text-subtle); font-size:12px;">${log.description || 'No description'}</div>
        `;

        div.addEventListener('click', () => loadLogForEdit(log));

        // Delete listener
        const deleteBtn = div.querySelector('.delete-log-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('Delete this log?')) {
                state.dailyLogs = state.dailyLogs.filter(l => l.id !== log.id);
                saveState();
                renderTimeline();
                renderMiniTimeline();
                if (state.editingLogId === log.id) {
                    resetForm();
                }
            }
        });

        return div;
    }

    function createGapBlock(minutes) {
        const div = document.createElement('div');
        div.className = 'timeline-block gap';
        div.innerHTML = `<div style="text-align:center; font-style:italic; color:#6b778c;">Gap: ${minutes} minutes</div>`;
        return div;
    }

    function renderMiniTimeline() {
        miniTimelineContainer.innerHTML = '';

        const selectedDateStr = logDateInput.value;
        
        // Filter and Sort
        const logs = state.dailyLogs
            .filter(log => {
                const logDate = new Date(log.startTime).toISOString().split('T')[0];
                return logDate === selectedDateStr;
            })
            .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

        if (logs.length === 0) {
            return;
        }

        let lastEndTime = null;

        logs.forEach(log => {
            const start = new Date(log.startTime);
            const end = new Date(log.endTime);
            const duration = log.durationMinutes;

            // Calculate gap from previous log
            if (lastEndTime) {
                const gapMinutes = (start - lastEndTime) / 60000;
                if (gapMinutes > 0) {
                    const gapBlock = document.createElement('div');
                    gapBlock.className = 'mini-block gap';
                    gapBlock.style.flex = gapMinutes;
                    gapBlock.title = `Gap: ${Math.round(gapMinutes)}m`;
                    miniTimelineContainer.appendChild(gapBlock);
                }
            }

            const ticket = state.masterTickets.find(t => t.key === log.issueKey);
            const summary = ticket ? ticket.summary : '';
            const summaryText = summary ? ` - ${summary}` : '';

            const block = document.createElement('div');
            block.className = 'mini-block';
            block.style.flex = duration;
            block.title = `${log.issueKey}${summaryText}: ${formatTime(start)} - ${formatTime(end)} (${log.durationMinutes}m)`;
            
            // Check conflict
            let isConflict = false;
            for (const other of logs) {
                if (other === log) continue;
                if (checkOverlap(log, other)) isConflict = true;
            }
            if (isConflict) block.classList.add('conflict');

            block.addEventListener('click', () => {
                loadLogForEdit(log);
            });

            miniTimelineContainer.appendChild(block);
            
            // Update lastEndTime
            if (!lastEndTime || end > lastEndTime) {
                lastEndTime = end;
            }
        });
    }

    function formatTime(date) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    // --- EDIT LOGIC ---

    function loadLogForEdit(log) {
        // Ensure Log Work section is open
        if (accLogWork.classList.contains('collapsed')) {
            toggleAccordion('log-work');
        }

        state.editingLogId = log.id;
        
        logIssueKeySelect.value = log.issueKey;
        logDescriptionInput.value = log.description;
        logDurationInput.value = log.durationMinutes;
        
        const date = new Date(log.startTime);
        // Format for input type="date" (YYYY-MM-DD)
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        logDateInput.value = `${yyyy}-${mm}-${dd}`;

        // Format for input type="time" (HH:MM)
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        logStartTimeInput.value = `${hours}:${minutes}`;

        addLogBtn.classList.add('hidden');
        saveEditBtn.classList.remove('hidden');
        cancelEditBtn.classList.remove('hidden');
    }

    function handleSaveEdit() {
        if (!state.editingLogId) return;

        const issueKey = logIssueKeySelect.value;
        const description = logDescriptionInput.value;
        const dateVal = logDateInput.value;
        const startTime = logStartTimeInput.value;
        const duration = parseInt(logDurationInput.value);

        const start = new Date(dateVal);
        const [hours, minutes] = startTime.split(':');
        start.setHours(hours, minutes, 0, 0);
        const end = new Date(start.getTime() + duration * 60000);

        // Update log
        const logIndex = state.dailyLogs.findIndex(l => l.id === state.editingLogId);
        if (logIndex !== -1) {
            state.dailyLogs[logIndex] = {
                ...state.dailyLogs[logIndex],
                issueKey,
                description,
                startTime: start.toISOString(),
                durationMinutes: duration,
                endTime: end.toISOString()
            };
            saveState();
            renderTimeline();
            renderMiniTimeline();
            resetForm();
        }
    }

    function resetForm() {
        state.editingLogId = null;
        logIssueKeySelect.value = '';
        logDescriptionInput.value = '';
        logDateInput.valueAsDate = new Date();
        logStartTimeInput.value = '';
        logDurationInput.value = '';

        addLogBtn.classList.remove('hidden');
        saveEditBtn.classList.add('hidden');
        cancelEditBtn.classList.add('hidden');
    }

    // --- SUBMISSION LOGIC ---

    function formatJiraDate(dateString) {
        const date = new Date(dateString);
        const pad = (n, z = 2) => ('00' + n).slice(-z);
        const yyyy = date.getFullYear();
        const MM = pad(date.getMonth() + 1);
        const dd = pad(date.getDate());
        const HH = pad(date.getHours());
        const mm = pad(date.getMinutes());
        const ss = pad(date.getSeconds());
        const SSS = pad(date.getMilliseconds(), 3);

        // Get timezone offset in "+HHmm" or "-HHmm"
        const tz = -date.getTimezoneOffset();
        const sign = tz >= 0 ? '+' : '-';
        const absTz = Math.abs(tz);
        const tzHH = pad(Math.floor(absTz / 60));
        const tzmm = pad(absTz % 60);
        const timezone = `${sign}${tzHH}${tzmm}`;

        return `${yyyy}-${MM}-${dd}T${HH}:${mm}:${ss}.${SSS}${timezone}`;
    }

    async function handleSubmitToJira() {
        if (state.dailyLogs.length === 0) return;

        // Check for conflicts/gaps
        const sortedLogs = [...state.dailyLogs].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
        let hasIssues = false;

        for (let i = 0; i < sortedLogs.length; i++) {
            // Check conflict
            for (let j = 0; j < sortedLogs.length; j++) {
                if (i !== j && checkOverlap(sortedLogs[i], sortedLogs[j])) {
                    hasIssues = true;
                }
            }
            // Check gap
            if (sortedLogs[i+1]) {
                const currentEnd = new Date(sortedLogs[i].endTime);
                const nextStart = new Date(sortedLogs[i+1].startTime);
                if (nextStart > currentEnd && (nextStart - currentEnd) > 60000) {
                    hasIssues = true;
                }
            }
        }

        if (hasIssues) {
            if (!confirm('You have conflicts or gaps in your timeline. Submit anyway?')) {
                return;
            }
        }

        submitJiraBtn.textContent = 'Submitting...';
        submitJiraBtn.disabled = true;

        let successCount = 0;
        let failCount = 0;
        const failedLogs = [];

        for (const log of state.dailyLogs) {
            try {
                const body = {
                    comment: {
                        content: [
                            {
                                content: [
                                    {
                                        text: log.description || '',
                                        type: 'text'
                                    }
                                ],
                                type: 'paragraph'
                            }
                        ],
                        type: 'doc',
                        version: 1
                    },
                    started: formatJiraDate(log.startTime),
                    timeSpentSeconds: log.durationMinutes * 60,
                };
                // Note: Jira API format for 'started' is usually: "2021-01-01T12:00:00.000+0000"
                // ISOString is "2021-01-01T12:00:00.000Z". 
                // Let's try standard ISO first, if it fails we might need to adjust.
                // Actually, Jira REST API v3 usually accepts ISO 8601.

                const response = await fetch(`${state.jiraUrl}/rest/api/3/issue/${log.issueKey}/worklog`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify(body)
                });

                if (response.status === 201) {
                    successCount++;
                } else {
                    failCount++;
                    failedLogs.push(log);
                    console.error(`Failed to submit log for ${log.issueKey}: ${response.status}`);
                }
            } catch (error) {
                failCount++;
                failedLogs.push(log);
                console.error(error);
            }
        }

        if (failCount === 0) {
            alert('All logs submitted successfully!');
            state.dailyLogs = [];
        } else {
            alert(`${successCount} logs submitted. ${failCount} failed. Failed logs are kept in timeline.`);
            state.dailyLogs = failedLogs;
        }

        saveState();
        renderTimeline();
        renderMiniTimeline();
        submitJiraBtn.textContent = 'Sync to Jira';
        submitJiraBtn.disabled = false;
    }
});
