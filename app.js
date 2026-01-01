// 数据存储
class DataStore {
    constructor() {
        this.data = {
            journals: [],
            reflections: [],
            progress: { math: [], special: [], english: [], politics: [] },
            goals: { goal1: false, goal2: false, goal3: false, goal4: false, goal5: false, goal6: false },
            todayPlans: [],
            schedules: []
        };
    }

    // 本地缓存
    saveData() {
        try {
            localStorage.setItem('studyTrackerData', JSON.stringify(this.data));
        } catch (e) {
            console.warn('本地缓存失败', e);
        }
    }

    // 从云端同步数据到本地（优先使用云端数据）
    async init() {
        try {
            // Journals
            const qJ = new AV.Query('Journal');
            qJ.descending('createdAt');
            const jResults = await qJ.find();
            this.data.journals = jResults.map(it => ({
                id: it.id,
                date: it.get('date'),
                hours: it.get('hours'),
                content: it.get('content'),
                problems: it.get('problems'),
                mood: it.get('mood'),
                timestamp: it.createdAt ? it.createdAt.toISOString() : new Date().toISOString()
            }));

            // Reflections
            const qR = new AV.Query('Reflection');
            qR.descending('createdAt');
            const rResults = await qR.find();
            this.data.reflections = rResults.map(it => ({
                id: it.id,
                title: it.get('title'),
                content: it.get('content'),
                timestamp: it.createdAt ? it.createdAt.toISOString() : new Date().toISOString()
            }));

            // Progress
            const qP = new AV.Query('Progress');
            qP.descending('createdAt');
            const pResults = await qP.find();
            // reset
            this.data.progress = { math: [], special: [], english: [], politics: [] };
            pResults.forEach(it => {
                const subj = it.get('subject') || 'math';
                const rec = {
                    id: it.id,
                    content: it.get('content'),
                    percent: it.get('percent'),
                    note: it.get('note'),
                    timestamp: it.createdAt ? it.createdAt.toISOString() : new Date().toISOString()
                };
                if (!this.data.progress[subj]) this.data.progress[subj] = [];
                this.data.progress[subj].push(rec);
            });

            // TodayPlan
            const qT = new AV.Query('TodayPlan');
            qT.descending('createdAt');
            const tResults = await qT.find();
            this.data.todayPlans = tResults.map(it => ({
                id: it.id,
                text: it.get('text'),
                done: !!it.get('done'),
                timestamp: it.createdAt ? it.createdAt.toISOString() : new Date().toISOString()
            }));

            // Schedules
            const qS = new AV.Query('Schedule');
            qS.descending('createdAt');
            const sResults = await qS.find();
            this.data.schedules = sResults.map(it => ({
                id: it.id,
                date: it.get('date'),
                time: it.get('time'),
                title: it.get('title'),
                description: it.get('description'),
                timestamp: it.createdAt ? it.createdAt.toISOString() : new Date().toISOString()
            }));

            // Goals (store as multiple Goal objects with goalId)
            const qG = new AV.Query('Goal');
            const gResults = await qG.find();
            // reset
            this.data.goals = { goal1: false, goal2: false, goal3: false, goal4: false, goal5: false, goal6: false };
            gResults.forEach(it => {
                const gid = it.get('goalId');
                const done = !!it.get('done');
                if (gid) this.data.goals[gid] = done;
            });

            // cache locally
            this.saveData();
        } catch (e) {
            console.warn('云端初始化失败，使用本地缓存：', e);
            // 退回到本地缓存
            try {
                const saved = localStorage.getItem('studyTrackerData');
                if (saved) this.data = JSON.parse(saved);
            } catch (er) {
                console.error('读取本地缓存失败', er);
            }
        }
    }

    // 添加日志（云端 + 本地）
    async addJournal(journal) {
        try {
            const Journal = AV.Object.extend('Journal');
            const jObj = new Journal();
            jObj.set('date', journal.date);
            jObj.set('hours', journal.hours);
            jObj.set('content', journal.content);
            jObj.set('problems', journal.problems || '');
            jObj.set('mood', journal.mood || 'normal');
            const saved = await jObj.save();
            const rec = {
                id: saved.id,
                date: saved.get('date'),
                hours: saved.get('hours'),
                content: saved.get('content'),
                problems: saved.get('problems'),
                mood: saved.get('mood'),
                timestamp: saved.createdAt ? saved.createdAt.toISOString() : new Date().toISOString()
            };
            this.data.journals.unshift(rec);
            this.saveData();
            return rec;
        } catch (e) {
            alert('保存日志到云端失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async deleteJournal(id) {
        try {
            const obj = AV.Object.createWithoutData('Journal', id);
            await obj.destroy();
            this.data.journals = this.data.journals.filter(j => j.id !== id);
            this.saveData();
        } catch (e) {
            alert('删除日志失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async addReflection(reflection) {
        try {
            const Ref = AV.Object.extend('Reflection');
            const rObj = new Ref();
            rObj.set('title', reflection.title);
            rObj.set('content', reflection.content);
            const saved = await rObj.save();
            const rec = { id: saved.id, title: saved.get('title'), content: saved.get('content'), timestamp: saved.createdAt ? saved.createdAt.toISOString() : new Date().toISOString() };
            this.data.reflections.unshift(rec);
            this.saveData();
            return rec;
        } catch (e) {
            alert('保存感想到云端失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async deleteReflection(id) {
        try {
            const obj = AV.Object.createWithoutData('Reflection', id);
            await obj.destroy();
            this.data.reflections = this.data.reflections.filter(r => r.id !== id);
            this.saveData();
        } catch (e) {
            alert('删除感想失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async addProgress(subject, progressData) {
        try {
            const P = AV.Object.extend('Progress');
            const pObj = new P();
            pObj.set('subject', subject);
            pObj.set('content', progressData.content);
            pObj.set('percent', progressData.percent);
            pObj.set('note', progressData.note || '');
            const saved = await pObj.save();
            const rec = { id: saved.id, content: saved.get('content'), percent: saved.get('percent'), note: saved.get('note'), timestamp: saved.createdAt ? saved.createdAt.toISOString() : new Date().toISOString() };
            if (!this.data.progress[subject]) this.data.progress[subject] = [];
            this.data.progress[subject].unshift(rec);
            this.saveData();
            return rec;
        } catch (e) {
            alert('保存进度到云端失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    // 今日计划
    async addTodayPlan(text) {
        try {
            const T = AV.Object.extend('TodayPlan');
            const tObj = new T();
            tObj.set('text', text);
            tObj.set('done', false);
            const saved = await tObj.save();
            const rec = { id: saved.id, text: saved.get('text'), done: !!saved.get('done'), timestamp: saved.createdAt ? saved.createdAt.toISOString() : new Date().toISOString() };
            this.data.todayPlans.unshift(rec);
            this.saveData();
            return rec;
        } catch (e) {
            alert('保存今日计划失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async toggleTodayPlan(id) {
        try {
            const plan = this.data.todayPlans.find(p => p.id === id);
            if (!plan) return;
            const obj = AV.Object.createWithoutData('TodayPlan', id);
            obj.set('done', !plan.done);
            await obj.save();
            plan.done = !plan.done;
            this.saveData();
        } catch (e) {
            alert('更新今日计划失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async deleteTodayPlan(id) {
        try {
            const obj = AV.Object.createWithoutData('TodayPlan', id);
            await obj.destroy();
            this.data.todayPlans = this.data.todayPlans.filter(p => p.id !== id);
            this.saveData();
        } catch (e) {
            alert('删除今日计划失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    // 日程表
    async addSchedule(schedule) {
        try {
            const S = AV.Object.extend('Schedule');
            const sObj = new S();
            sObj.set('date', schedule.date);
            sObj.set('time', schedule.time);
            sObj.set('title', schedule.title);
            sObj.set('description', schedule.description || '');
            const saved = await sObj.save();
            const rec = { id: saved.id, date: saved.get('date'), time: saved.get('time'), title: saved.get('title'), description: saved.get('description'), timestamp: saved.createdAt ? saved.createdAt.toISOString() : new Date().toISOString() };
            if (!this.data.schedules) this.data.schedules = [];
            this.data.schedules.unshift(rec);
            this.saveData();
            return rec;
        } catch (e) {
            alert('保存日程失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async updateSchedule(id, updates) {
        try {
            const obj = AV.Object.createWithoutData('Schedule', id);
            if (updates.date) obj.set('date', updates.date);
            if (updates.time) obj.set('time', updates.time);
            if (updates.title) obj.set('title', updates.title);
            if (updates.description !== undefined) obj.set('description', updates.description);
            await obj.save();
            this.data.schedules = this.data.schedules.map(s => s.id === id ? { ...s, ...updates } : s);
            this.saveData();
        } catch (e) {
            alert('更新日程失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    async deleteSchedule(id) {
        try {
            const obj = AV.Object.createWithoutData('Schedule', id);
            await obj.destroy();
            this.data.schedules = this.data.schedules.filter(s => s.id !== id);
            this.saveData();
        } catch (e) {
            alert('删除日程失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    // Goals
    async toggleGoal(goalId) {
        try {
            // try to find existing Goal object with goalId
            const q = new AV.Query('Goal');
            q.equalTo('goalId', goalId);
            const res = await q.first();
            if (res) {
                const newVal = !res.get('done');
                res.set('done', newVal);
                await res.save();
                this.data.goals[goalId] = newVal;
            } else {
                const G = AV.Object.extend('Goal');
                const gObj = new G();
                gObj.set('goalId', goalId);
                gObj.set('done', true);
                await gObj.save();
                this.data.goals[goalId] = true;
            }
            this.saveData();
        } catch (e) {
            alert('更新目标状态失败：' + (e && e.message ? e.message : e));
            throw e;
        }
    }

    exportData() {
        return JSON.stringify(this.data, null, 2);
    }

    importData(jsonData) {
        try {
            this.data = JSON.parse(jsonData);
            this.saveData();
            return true;
        } catch (e) {
            return false;
        }
    }
}

// 初始化
const store = new DataStore();
let currentSubject = 'math';

// 页面导航
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const pageName = item.dataset.page;

            // 更新导航激活状态
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // 切换页面
            pages.forEach(page => page.classList.remove('active'));
            document.getElementById(`page-${pageName}`).classList.add('active');

            // 更新标题
            const pageTitle = item.querySelector('span:last-child').textContent;
            document.getElementById('pageTitle').textContent = pageTitle;

            // 刷新页面内容
            refreshPage(pageName);
        });
    });
}

// 刷新页面内容
function refreshPage(pageName) {
    switch(pageName) {
        case 'dashboard':
            updateDashboard();
            break;
        case 'progress':
            updateProgressPage();
            break;
        case 'journal':
            updateJournalList();
            break;
        case 'reflection':
            updateReflectionList();
            break;
        case 'goals':
            updateGoalsPage();
            break;
        case 'stats':
            updateStatsPage();
            break;
    }
}

// 更新仪表盘
function updateDashboard() {
    // 统计数据
    const totalDays = new Set(store.data.journals.map(j => j.date)).size;
    const totalHours = store.data.journals.reduce((sum, j) => sum + parseFloat(j.hours || 0), 0);
    const completedGoals = Object.values(store.data.goals).filter(g => g).length;
    const totalJournals = store.data.journals.length;

    document.getElementById('totalStudyDays').textContent = totalDays;
    document.getElementById('totalStudyHours').textContent = totalHours.toFixed(1) + 'h';
    document.getElementById('completedTasks').textContent = completedGoals;
    document.getElementById('totalJournals').textContent = totalJournals;

    // 近期日志
    const recentJournals = document.getElementById('recentJournals');
    if (store.data.journals.length === 0) {
        recentJournals.innerHTML = '<p class="empty-state">还没有学习日志</p>';
    } else {
        const recent = store.data.journals.slice(0, 3);
        recentJournals.innerHTML = recent.map(j => `
            <div class="journal-item" style="margin-bottom: 0.75rem;">
                <div class="journal-header">
                    <span class="journal-date">${j.date}</span>
                    <span class="mood-badge mood-${j.mood}">${getMoodText(j.mood)}</span>
                </div>
                <div class="journal-content" style="font-size: 0.875rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${j.content}
                </div>
            </div>
        `).join('');
    }

    // 今日计划渲染
    const todayPlanEl = document.getElementById('todayPlan');
    if (!todayPlanEl) return;

    if (store.data.todayPlans.length === 0) {
        todayPlanEl.innerHTML = '<p class="empty-state">还没有添加今日计划</p>';
    } else {
        todayPlanEl.innerHTML = store.data.todayPlans.map(p => `
            <div class="today-plan-item" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
                <label style="display:flex; align-items:center; gap:0.5rem;">
                    <input type="checkbox" ${p.done ? 'checked' : ''} onchange="toggleTodayPlan('${p.id}')">
                    <span style="${p.done ? 'text-decoration:line-through; opacity:0.6;' : ''}">${p.text}</span>
                </label>
                <button class="btn-small" onclick="deleteTodayPlan('${p.id}')">删除</button>
            </div>
        `).join('');
    }

    // 日程表渲染
    const scheduleEl = document.getElementById('schedule');
    if (scheduleEl) {
        if (!store.data.schedules || store.data.schedules.length === 0) {
            scheduleEl.innerHTML = '<p class="empty-state">还没有添加日程</p>';
        } else {
            const today = new Date().toISOString().split('T')[0];
            const todaySchedules = store.data.schedules
                .filter(s => s.date === today)
                .sort((a, b) => a.time.localeCompare(b.time));
            
            if (todaySchedules.length === 0) {
                scheduleEl.innerHTML = '<p class="empty-state">今天暂无日程</p>';
            } else {
                scheduleEl.innerHTML = todaySchedules.map(s => `
                    <div class="schedule-item">
                        <div class="schedule-time">${s.time}</div>
                        <div class="schedule-content">
                            <div class="schedule-title">${s.title}</div>
                            ${s.description ? `<div class="schedule-desc">${s.description}</div>` : ''}
                        </div>
                                <div class="schedule-actions">
                                    <button class="btn-small" onclick="editSchedule('${s.id}')">编辑</button>
                                    <button class="btn-small" onclick="deleteSchedule('${s.id}')" style="margin-left:0.25rem;">删除</button>
                                </div>
                    </div>
                `).join('');
            }
        }
    }

    // 计算进度
    updateProgressBars();
}

// 更新进度条
function updateProgressBars() {
    const subjects = ['math', 'special', 'english', 'politics'];
    const subjectNames = {
        math: '数学',
        special: '专业课',
        english: '英语',
        politics: '政治'
    };

    subjects.forEach(subject => {
        const progressData = store.data.progress[subject];
        let avgProgress = 0;
        if (progressData.length > 0) {
            avgProgress = progressData.reduce((sum, p) => sum + parseFloat(p.percent || 0), 0) / progressData.length;
        }

        const progressBar = document.getElementById(`${subject}ProgressBar`);
        const progressText = document.getElementById(`${subject}Progress`);

        if (progressBar && progressText) {
            progressBar.style.width = avgProgress + '%';
            progressText.textContent = avgProgress.toFixed(0) + '%';
        }
    });
}

// 更新进度页面
function updateProgressPage() {
    const progressContent = document.getElementById('progressContent');
    const progressList = store.data.progress[currentSubject];

    if (progressList.length === 0) {
        progressContent.innerHTML = '<p class="empty-state">还没有进度记录</p>';
    } else {
        progressContent.innerHTML = `
            <div class="progress-list">
                ${progressList.map(p => `
                    <div class="progress-record">
                        <div class="progress-record-header">
                            <span class="progress-record-content">${p.content}</span>
                            <span class="progress-record-percent">${p.percent}%</span>
                        </div>
                        ${p.note ? `<div class="progress-record-note">${p.note}</div>` : ''}
                        <div class="progress-record-date">${formatDate(p.timestamp)}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }
}

// 更新日志列表
function updateJournalList() {
    const journalList = document.getElementById('journalList');

    if (store.data.journals.length === 0) {
        journalList.innerHTML = '<p class="empty-state">还没有学习日志，点击上方按钮开始记录吧！</p>';
    } else {
        journalList.innerHTML = store.data.journals.map(j => `
            <div class="journal-item">
                <div class="journal-header">
                    <div>
                        <span class="journal-date">${j.date}</span>
                        <div class="journal-meta">
                            <span>⏱️ ${j.hours}小时</span>
                            <span class="mood-badge mood-${j.mood}">${getMoodText(j.mood)}</span>
                        </div>
                    </div>
                    <button class="btn-delete" onclick="deleteJournal('${j.id}')">删除</button>
                </div>
                <div class="journal-content">${j.content}</div>
                ${j.problems ? `<div class="journal-problems"><strong>遇到的问题：</strong><br>${j.problems}</div>` : ''}
            </div>
        `).join('');
    }
}

// 更新感想列表
function updateReflectionList() {
    const reflectionList = document.getElementById('reflectionList');

    if (store.data.reflections.length === 0) {
        reflectionList.innerHTML = '<p class="empty-state">还没有感想记录，点击上方按钮开始记录吧！</p>';
    } else {
        reflectionList.innerHTML = store.data.reflections.map(r => `
            <div class="reflection-item">
                <div class="reflection-header">
                    <h4 style="margin: 0;">${r.title}</h4>
                    <button class="btn-delete" onclick="deleteReflection('${r.id}')">删除</button>
                </div>
                <div class="reflection-content">${r.content}</div>
                <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.75rem;">
                    ${formatDate(r.timestamp)}
                </div>
            </div>
        `).join('');
    }
}

// 更新目标页面
function updateGoalsPage() {
    const goalCards = document.querySelectorAll('.goal-card');
    goalCards.forEach((card, index) => {
        const goalId = `goal${index + 1}`;
        const isCompleted = store.data.goals[goalId];
        const button = card.querySelector('.goal-toggle');

        if (isCompleted) {
            card.classList.add('completed');
            button.textContent = '已完成 ✓';
        } else {
            card.classList.remove('completed');
            button.textContent = '标记完成';
        }
    });
}

// 更新统计页面
function updateStatsPage() {
    // 按科目统计
    const subjectStats = document.getElementById('subjectStats');
    const subjects = {
        math: '数学',
        special: '专业课',
        english: '英语',
        politics: '政治'
    };

    let subjectHtml = '<div style="display: flex; flex-direction: column; gap: 1rem;">';
    Object.keys(subjects).forEach(key => {
        const count = store.data.progress[key].length;
        const avgProgress = count > 0
            ? (store.data.progress[key].reduce((sum, p) => sum + parseFloat(p.percent || 0), 0) / count).toFixed(1)
            : 0;

        subjectHtml += `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; background: var(--bg-color); border-radius: 0.5rem;">
                <span>${subjects[key]}</span>
                <div style="text-align: right;">
                    <div style="font-weight: bold; color: var(--primary-color);">${avgProgress}%</div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary);">${count}条记录</div>
                </div>
            </div>
        `;
    });
    subjectHtml += '</div>';
    subjectStats.innerHTML = subjectHtml;

    // 按月份统计
    const monthlyStats = document.getElementById('monthlyStats');
    const monthlyData = {};

    store.data.journals.forEach(j => {
        const month = j.date.substring(0, 7); // YYYY-MM
        if (!monthlyData[month]) {
            monthlyData[month] = { days: new Set(), hours: 0 };
        }
        monthlyData[month].days.add(j.date);
        monthlyData[month].hours += parseFloat(j.hours || 0);
    });

    let monthlyHtml = '<div style="display: flex; flex-direction: column; gap: 1rem;">';
    Object.keys(monthlyData).sort().reverse().forEach(month => {
        const data = monthlyData[month];
        monthlyHtml += `
            <div style="padding: 0.75rem; background: var(--bg-color); border-radius: 0.5rem;">
                <div style="font-weight: bold; margin-bottom: 0.5rem;">${month}</div>
                <div style="display: flex; gap: 1.5rem; font-size: 0.875rem; color: var(--text-secondary);">
                    <span>📅 学习${data.days.size}天</span>
                    <span>⏱️ 共${data.hours.toFixed(1)}小时</span>
                </div>
            </div>
        `;
    });
    monthlyHtml += '</div>';

    if (Object.keys(monthlyData).length === 0) {
        monthlyStats.innerHTML = '<p class="empty-state">暂无数据</p>';
    } else {
        monthlyStats.innerHTML = monthlyHtml;
    }
}

// 模态框管理
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// 初始化模态框关闭按钮
function initModals() {
    const closeButtons = document.querySelectorAll('.modal-close, .btn-secondary');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.dataset.modal || btn.closest('.modal').id;
            closeModal(modalId);
        });
    });

    // 点击模态框背景关闭
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
}

// 保存日志
document.getElementById('saveJournalBtn').addEventListener('click', async () => {
    const date = document.getElementById('journalDate').value;
    const hours = document.getElementById('journalHours').value;
    const content = document.getElementById('journalContent').value;
    const problems = document.getElementById('journalProblems').value;
    const mood = document.getElementById('journalMood').value;

    if (!date || !hours || !content) {
        alert('请填写必填项！');
        return;
    }

    try {
        await store.addJournal({ date, hours, content, problems, mood });
        closeModal('journalModal');

        // 清空表单
        document.getElementById('journalDate').value = '';
        document.getElementById('journalHours').value = '';
        document.getElementById('journalContent').value = '';
        document.getElementById('journalProblems').value = '';
        document.getElementById('journalMood').value = 'normal';

        updateJournalList();
        updateDashboard();
        alert('日志已保存！');
    } catch (e) {
        console.error(e);
    }
});

// 保存感想
document.getElementById('saveReflectionBtn').addEventListener('click', async () => {
    const title = document.getElementById('reflectionTitle').value;
    const content = document.getElementById('reflectionContent').value;

    if (!title || !content) {
        alert('请填写标题和内容！');
        return;
    }

    try {
        await store.addReflection({ title, content });
        closeModal('reflectionModal');

        // 清空表单
        document.getElementById('reflectionTitle').value = '';
        document.getElementById('reflectionContent').value = '';

        updateReflectionList();
        updateDashboard();
        alert('感想已保存！');
    } catch (e) {
        console.error(e);
    }
});

// 保存进度
document.getElementById('saveProgressBtn').addEventListener('click', async () => {
    const subject = document.getElementById('progressSubject').value;
    const contentEl = document.getElementById('progressContentInput');
    const percentEl = document.getElementById('progressPercent');
    const noteEl = document.getElementById('progressNote');

    const content = contentEl.value.trim();
    const percentRaw = percentEl.value;
    const note = noteEl.value;

    // 验证：内容不能为空，进度必须填写（允许 0）且为数字且在0-100范围内
    if (!content || percentRaw === '') {
        alert('请填写学习内容和进度！');
        return;
    }

    const percent = Number(percentRaw);
    if (isNaN(percent) || percent < 0 || percent > 100) {
        alert('进度请填写 0-100 的数字！');
        return;
    }

    try {
        await store.addProgress(subject, { content, percent, note });
        closeModal('progressModal');

        // 清空表单
        contentEl.value = '';
        percentEl.value = '';
        noteEl.value = '';

        updateProgressPage();
        updateDashboard();
        alert('进度已更新！');
    } catch (e) {
        console.error(e);
    }
});

// 按钮事件
document.getElementById('addJournalBtn').addEventListener('click', () => {
    // 设置默认日期为今天
    document.getElementById('journalDate').value = new Date().toISOString().split('T')[0];
    openModal('journalModal');
});

document.getElementById('addReflectionBtn').addEventListener('click', () => {
    openModal('reflectionModal');
});

document.getElementById('addProgressBtn').addEventListener('click', () => {
    openModal('progressModal');
});

// 今日计划添加
const addTodayBtn = document.getElementById('addTodayPlanBtn');
if (addTodayBtn) {
    addTodayBtn.addEventListener('click', async () => {
        const text = prompt('请输入今日计划：');
        if (text && text.trim()) {
            try {
                await store.addTodayPlan(text.trim());
                updateDashboard();
                alert('已添加今日计划');
            } catch (e) {
                console.error(e);
            }
        }
    });
}

// 日程表添加按钮
const addScheduleBtn = document.getElementById('addScheduleBtn');
if (addScheduleBtn) {
    addScheduleBtn.addEventListener('click', addSchedule);
}

// 科目标签切换
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentSubject = btn.dataset.subject;
        updateProgressPage();
    });
});

// 目标切换
document.querySelectorAll('.goal-toggle').forEach(btn => {
    btn.addEventListener('click', async () => {
        const goalId = btn.dataset.goal;
        try {
            await store.toggleGoal(goalId);
            updateGoalsPage();
            updateDashboard();
        } catch (e) {
            console.error(e);
        }
    });
});

// 删除函数
async function deleteJournal(id) {
    if (confirm('确定要删除这条日志吗？')) {
        try {
            await store.deleteJournal(id);
            updateJournalList();
            updateDashboard();
        } catch (e) {
            console.error(e);
        }
    }
}

async function deleteReflection(id) {
    if (confirm('确定要删除这条感想吗？')) {
        try {
            await store.deleteReflection(id);
            updateReflectionList();
        } catch (e) {
            console.error(e);
        }
    }
}

// 今日计划操作（全局函数，供模板调用）
async function toggleTodayPlan(id) {
    try {
        await store.toggleTodayPlan(id);
        updateDashboard();
    } catch (e) {
        console.error(e);
    }
}

async function deleteTodayPlan(id) {
    if (confirm('确定要删除这个今日计划吗？')) {
        try {
            await store.deleteTodayPlan(id);
            updateDashboard();
        } catch (e) {
            console.error(e);
        }
    }
}

// 日程表操作（全局函数）
function addSchedule() {
    const date = new Date().toISOString().split('T')[0];
    const time = prompt('请输入时间 (HH:mm)：', '09:00');
    if (!time) return;
    
    const title = prompt('请输入日程标题：');
    if (!title || !title.trim()) return;
    
    const description = prompt('请输入日程描述（可选）：', '');
    
    (async () => {
        try {
            await store.addSchedule({ date, time, title: title.trim(), description: description || '' });
            updateDashboard();
            alert('日程已添加！');
        } catch (e) {
            console.error(e);
        }
    })();
}
async function editSchedule(id) {
    const sched = store.data.schedules.find(s => s.id === id);
    if (!sched) return alert('找不到该日程');
    const newTime = prompt('编辑时间 (HH:mm)：', sched.time);
    if (!newTime) return;
    const newTitle = prompt('编辑日程标题：', sched.title);
    if (!newTitle || !newTitle.trim()) return;
    const newDesc = prompt('编辑日程描述（可选）：', sched.description || '');
    try {
        await store.updateSchedule(id, { date: sched.date, time: newTime, title: newTitle.trim(), description: newDesc || '' });
        updateDashboard();
        alert('日程已更新！');
    } catch (e) {
        console.error(e);
    }
}

async function deleteSchedule(id) {
    if (confirm('确定要删除这个日程吗？')) {
        try {
            await store.deleteSchedule(id);
            updateDashboard();
        } catch (e) {
            console.error(e);
        }
    }
}

// 导出数据
document.getElementById('exportBtn').addEventListener('click', () => {
    const data = store.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `学习数据_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    alert('数据已导出！');
});

// 导入数据
document.getElementById('importBtn').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
            if (store.importData(event.target.result)) {
                alert('数据导入成功！');
                refreshPage('dashboard');
            } else {
                alert('数据格式错误，导入失败！');
            }
        };
        reader.readAsText(file);
    };
    input.click();
});

// 辅助函数
function getMoodText(mood) {
    const moodMap = {
        excellent: '非常好😄',
        good: '良好😊',
        normal: '一般😐',
        tired: '疲惫😫',
        bad: '糟糕😞'
    };
    return moodMap[mood] || mood;
}

function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 更新当前日期
function updateCurrentDate() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
    });
    document.getElementById('currentDate').textContent = dateStr;
}

// 计算距离考研天数
function updateCountdown() {
    const examDate = new Date('2026-12-21');
    const today = new Date();
    const diff = examDate - today;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    document.getElementById('daysLeft').textContent = days;
}

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    initNavigation();
    initModals();
    updateCurrentDate();
    updateCountdown();

    // 初始化并同步云端数据，再更新界面
    await store.init();
    updateDashboard();
    updateJournalList();
    updateReflectionList();
    updateProgressPage();
    updateGoalsPage();

    // 每天更新倒计时
    setInterval(updateCountdown, 1000 * 60 * 60);
});
