// 数据存储
class DataStore {
    constructor() {
        this.data = this.loadData();
    }

    loadData() {
        const saved = localStorage.getItem('studyTrackerData');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            journals: [],
            reflections: [],
            progress: {
                math: [],
                special: [],
                english: [],
                politics: []
            },
            goals: {
                goal1: false,
                goal2: false,
                goal3: false,
                goal4: false,
                goal5: false,
                goal6: false
            },
            todayPlans: []
        };
    }

    saveData() {
        localStorage.setItem('studyTrackerData', JSON.stringify(this.data));
    }

    addJournal(journal) {
        journal.id = Date.now();
        journal.timestamp = new Date().toISOString();
        this.data.journals.unshift(journal);
        this.saveData();
    }

    addReflection(reflection) {
        reflection.id = Date.now();
        reflection.timestamp = new Date().toISOString();
        this.data.reflections.unshift(reflection);
        this.saveData();
    }

    addProgress(subject, progressData) {
        progressData.id = Date.now();
        progressData.timestamp = new Date().toISOString();
        this.data.progress[subject].unshift(progressData);
        this.saveData();
    }

    toggleGoal(goalId) {
        this.data.goals[goalId] = !this.data.goals[goalId];
        this.saveData();
    }

    deleteJournal(id) {
        this.data.journals = this.data.journals.filter(j => j.id !== id);
        this.saveData();
    }

    deleteReflection(id) {
        this.data.reflections = this.data.reflections.filter(r => r.id !== id);
        this.saveData();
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
                    <button class="btn-delete" onclick="deleteJournal(${j.id})">删除</button>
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
                    <button class="btn-delete" onclick="deleteReflection(${r.id})">删除</button>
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
document.getElementById('saveJournalBtn').addEventListener('click', () => {
    const date = document.getElementById('journalDate').value;
    const hours = document.getElementById('journalHours').value;
    const content = document.getElementById('journalContent').value;
    const problems = document.getElementById('journalProblems').value;
    const mood = document.getElementById('journalMood').value;

    if (!date || !hours || !content) {
        alert('请填写必填项！');
        return;
    }

    store.addJournal({ date, hours, content, problems, mood });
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
});

// 保存感想
document.getElementById('saveReflectionBtn').addEventListener('click', () => {
    const title = document.getElementById('reflectionTitle').value;
    const content = document.getElementById('reflectionContent').value;

    if (!title || !content) {
        alert('请填写标题和内容！');
        return;
    }

    store.addReflection({ title, content });
    closeModal('reflectionModal');

    // 清空表单
    document.getElementById('reflectionTitle').value = '';
    document.getElementById('reflectionContent').value = '';

    updateReflectionList();
    updateDashboard();
    alert('感想已保存！');
});

// 保存进度
document.getElementById('saveProgressBtn').addEventListener('click', () => {
    const subject = document.getElementById('progressSubject').value;
    const content = document.getElementById('progressContent').value;
    const percent = document.getElementById('progressPercent').value;
    const note = document.getElementById('progressNote').value;

    if (!content || !percent) {
        alert('请填写学习内容和进度！');
        return;
    }

    store.addProgress(subject, { content, percent, note });
    closeModal('progressModal');

    // 清空表单
    document.getElementById('progressContent').value = '';
    document.getElementById('progressPercent').value = '';
    document.getElementById('progressNote').value = '';

    updateProgressPage();
    updateDashboard();
    alert('进度已更新！');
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
    btn.addEventListener('click', () => {
        const goalId = btn.dataset.goal;
        store.toggleGoal(goalId);
        updateGoalsPage();
        updateDashboard();
    });
});

// 删除函数
function deleteJournal(id) {
    if (confirm('确定要删除这条日志吗？')) {
        store.deleteJournal(id);
        updateJournalList();
        updateDashboard();
    }
}

function deleteReflection(id) {
    if (confirm('确定要删除这条感想吗？')) {
        store.deleteReflection(id);
        updateReflectionList();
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
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initModals();
    updateCurrentDate();
    updateCountdown();
    updateDashboard();

    // 每天更新倒计时
    setInterval(updateCountdown, 1000 * 60 * 60);
});
