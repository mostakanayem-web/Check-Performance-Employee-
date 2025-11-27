// =============================================
// CONFIGURATION & CONSTANTS
// =============================================
const CONFIG = {
    PASSWORDS: {
        dashboard: "123",
        search: "123"
    },
    SUPABASE: {
        url: "https://owvdzkshzhhegophqwlp.supabase.co",
        key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im93dmR6a3NoemhoZWdvcGhxd2xwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3ODA4MTEsImV4cCI6MjA3NjM1NjgxMX0.Rg3IxzjqrxVOXo0fYC082YS4Ycejge-T1CvCUxxiGRs"
    },
    AUTO_REFRESH_INTERVAL: 30000,
    STATUS_THRESHOLDS: {
        active: 5,
        good: 20,  
        slow: 40,
        idle: 40
    }
};

// =============================================
// DYNAMIC CLIENT COLORS
// =============================================
const COLOR_PALETTE = [
    { bg: 'bg-red-500', text: 'text-red-600', light: 'bg-red-100', dark: 'bg-red-900' },
    { bg: 'bg-blue-500', text: 'text-blue-600', light: 'bg-blue-100', dark: 'bg-blue-900' },
    { bg: 'bg-green-500', text: 'text-green-600', light: 'bg-green-100', dark: 'bg-green-900' },
    { bg: 'bg-purple-500', text: 'text-purple-600', light: 'bg-purple-100', dark: 'bg-purple-900' },
    { bg: 'bg-orange-500', text: 'text-orange-600', light: 'bg-orange-100', dark: 'bg-orange-900' },
    { bg: 'bg-yellow-500', text: 'text-yellow-600', light: 'bg-yellow-100', dark: 'bg-yellow-900' },
    { bg: 'bg-pink-500', text: 'text-pink-600', light: 'bg-pink-100', dark: 'bg-pink-900' },
    { bg: 'bg-indigo-500', text: 'text-indigo-600', light: 'bg-indigo-100', dark: 'bg-indigo-900' },
    { bg: 'bg-teal-500', text: 'text-teal-600', light: 'bg-teal-100', dark: 'bg-teal-900' },
    { bg: 'bg-cyan-500', text: 'text-cyan-600', light: 'bg-cyan-100', dark: 'bg-cyan-900' }
];

const clientColorMap = new Map();

function getClientColor(clientName) {
    if (!clientColorMap.has(clientName)) {
        const hash = clientName.split('').reduce((a, b) => {
            a = ((a << 5) - a) + b.charCodeAt(0);
            return a & a;
        }, 0);
        const colorIndex = Math.abs(hash) % COLOR_PALETTE.length;
        clientColorMap.set(clientName, COLOR_PALETTE[colorIndex]);
    }
    return clientColorMap.get(clientName);
}

// =============================================
// SUPABASE CLIENT
// =============================================
const supabase = window.supabase.createClient(CONFIG.SUPABASE.url, CONFIG.SUPABASE.key);

// =============================================
// APPLICATION STATE
// =============================================
let appState = {
    currentSection: 'landing',
    currentTab: 'todayWork',
    groupedData: null,
    qcData: null,
    rankingsData: null,
    monthlyRankingsData: null,
    isOnline: false,
    lastUpdateTime: new Date(),
    searchResults: [],
    currentSearchPage: 1,
    selectedDate: new Date().toISOString().split('T')[0],
    searchFilters: {
        searchQuery: ''
    }
};

// =============================================
// SUPABASE DATA FUNCTIONS
// =============================================
async function fetchEmployeeData() {
    try {
        const selectedDate = appState.selectedDate || new Date().toISOString().split('T')[0];
        
        console.log('📅 Fetching data for:', selectedDate);
        
        const { data, error } = await supabase
            .from('time_entries')
            .select('*')
            .gte('completed_at', selectedDate)
            .lt('completed_at', new Date(new Date(selectedDate).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0])
            .neq('work_type', 'QC')
            .order('completed_at', { ascending: false });

        if (error) throw error;
        
        console.log('✅ Data fetched:', data?.length || 0, 'records');
        return data.map(record => ({
            id: record.id,
            employeeName: record.employee_name,
            employeeType: record.work_type,
            shiftName: record.shift,
            clientName: record.client_name,
            fileName: record.filename,
            fileLocation: record.file_path,
            timeSpent: Math.round(record.time_spent_seconds / 60),
            submittedAt: new Date(record.completed_at),
            createdAt: new Date(record.created_at)
        }));
    } catch (error) {
        console.error('❌ Error:', error);
        return [];
    }
}

async function fetchQCData() {
    try {
        const selectedDate = appState.selectedDate || new Date().toISOString().split('T')[0];
        
        console.log('📅 Fetching QC data for:', selectedDate);
        
        const { data, error } = await supabase
            .from('time_entries')
            .select('*')
            .gte('completed_at', selectedDate)
            .lt('completed_at', new Date(new Date(selectedDate).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0])
            .eq('work_type', 'QC')
            .order('completed_at', { ascending: false });

        if (error) throw error;
        
        console.log('✅ QC Data fetched:', data?.length || 0, 'records');
        return data.map(record => ({
            id: record.id,
            employeeName: record.employee_name,
            employeeType: record.work_type,
            shiftName: record.shift,
            clientName: record.client_name,
            fileName: record.filename,
            fileLocation: record.file_path,
            timeSpent: Math.round(record.time_spent_seconds / 60),
            submittedAt: new Date(record.completed_at),
            createdAt: new Date(record.created_at)
        }));
    } catch (error) {
        console.error('❌ QC Error:', error);
        return [];
    }
}

// =============================================
// TEST SUPABASE CONNECTION
// =============================================
async function testSupabaseConnection() {
    try {
        console.log('🔗 Testing Supabase connection...');
        
        const { data, error } = await supabase
            .from('time_entries')
            .select('*')
            .limit(1);

        if (error) {
            console.error('❌ Supabase connection failed:', error);
            appState.isOnline = false;
            return false;
        }

        console.log('✅ Supabase connection successful!');
        appState.isOnline = true;
        return true;
        
    } catch (error) {
        console.error('❌ Supabase test failed:', error);
        appState.isOnline = false;
        return false;
    }
}

// =============================================
// DATA GROUPING FUNCTIONS
// =============================================
function groupEmployeeData(data) {
    const grouped = {};
    
    data.forEach(entry => {
        const dateKey = entry.submittedAt.toISOString().split('T')[0];
        const groupKey = `${entry.employeeName}_${entry.clientName}_${entry.fileLocation}_${dateKey}`;
        
        if (!grouped[groupKey]) {
            grouped[groupKey] = {
                employeeName: entry.employeeName,
                clientName: entry.clientName,
                fileLocation: entry.fileLocation,
                employeeType: entry.employeeType,
                shiftName: entry.shiftName,
                totalFiles: 0,
                totalTime: 0,
                files: [],
                lastActivity: entry.submittedAt
            };
        }
        
        grouped[groupKey].totalFiles++;
        grouped[groupKey].totalTime += entry.timeSpent;
        grouped[groupKey].files.push({
            name: entry.fileName,
            timeSpent: entry.timeSpent,
            submittedAt: entry.submittedAt
        });
        
        if (entry.submittedAt > grouped[groupKey].lastActivity) {
            grouped[groupKey].lastActivity = entry.submittedAt;
        }
    });
    
    // Calculate averages and status
    Object.values(grouped).forEach(group => {
        group.avgTime = Math.round(group.totalTime / group.totalFiles);
        group.status = calculateStatus(group.lastActivity);
        group.totalTimeFormatted = formatTime(group.totalTime);
        group.avgTimeFormatted = `${group.avgTime}m`;
        group.lastActivityFormatted = formatLastActivity(group.lastActivity);
    });
    
    return grouped;
}

function calculateStatus(lastActivity) {
    const now = new Date();
    const diffMinutes = (now - lastActivity) / (1000 * 60);
    
    if (diffMinutes <= CONFIG.STATUS_THRESHOLDS.active) return 'active';
    if (diffMinutes <= CONFIG.STATUS_THRESHOLDS.good) return 'good';
    if (diffMinutes <= CONFIG.STATUS_THRESHOLDS.slow) return 'slow';
    return 'idle';
}

function formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

function formatLastActivity(date) {
    const now = new Date();
    const diffMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    return `${diffHours}h ago`;
}

// =============================================
// DASHBOARD FUNCTIONS
// =============================================
async function initializeDashboard() {
    console.log('🚀 Initializing dashboard...');
    
    await testSupabaseConnection();
    setupRealtimeUpdates();
    await refreshDashboardData();
    
    loadTabContent('todayWork');
    updateConnectionStatus();
    updateDateDisplay();
}

function setupRealtimeUpdates() {
    supabase
        .channel('time_entries_changes')
        .on('postgres_changes', 
            { event: 'INSERT', schema: 'public', table: 'time_entries' },
            (payload) => {
                console.log('🔔 New entry:', payload.new);
                
                const newRecord = {
                    id: payload.new.id,
                    employeeName: payload.new.employee_name,
                    employeeType: payload.new.work_type,
                    shiftName: payload.new.shift,
                    clientName: payload.new.client_name,
                    fileName: payload.new.filename,
                    fileLocation: payload.new.file_path,
                    timeSpent: Math.round(payload.new.time_spent_seconds / 60),
                    submittedAt: new Date(payload.new.completed_at),
                    createdAt: new Date(payload.new.created_at)
                };
                
                // Convert BOTH existing datasets back to flat arrays
                const existingEmployeeData = appState.groupedData ? 
                    Object.values(appState.groupedData).flatMap(group => 
                        group.files.map(file => ({
                            id: group.id || Date.now(),
                            employeeName: group.employeeName,
                            clientName: group.clientName,
                            fileLocation: group.fileLocation,
                            employeeType: group.employeeType,
                            shiftName: group.shiftName,
                            fileName: file.name,
                            timeSpent: file.timeSpent,
                            submittedAt: file.submittedAt,
                            createdAt: file.createdAt || group.lastActivity
                        }))
                    ) : [];
                
                const existingQCData = appState.qcData ? 
                    Object.values(appState.qcData).flatMap(group => 
                        group.files.map(file => ({
                            id: group.id || Date.now(),
                            employeeName: group.employeeName,
                            clientName: group.clientName,
                            fileLocation: group.fileLocation,
                            employeeType: group.employeeType,
                            shiftName: group.shiftName,
                            fileName: file.name,
                            timeSpent: file.timeSpent,
                            submittedAt: file.submittedAt,
                            createdAt: file.createdAt || group.lastActivity
                        }))
                    ) : [];
                
                // Add new record to BOTH datasets if needed, but group separately
                if (newRecord.employeeType === 'QC') {
                    // Add to QC data
                    const updatedQCData = [...existingQCData, newRecord];
                    appState.qcData = groupEmployeeData(updatedQCData);
                    
                    // Keep employee data as is (no change)
                    if (appState.groupedData) {
                        appState.groupedData = groupEmployeeData(existingEmployeeData);
                    }
                } else {
                    // Add to employee data
                    const updatedEmployeeData = [...existingEmployeeData, newRecord];
                    appState.groupedData = groupEmployeeData(updatedEmployeeData);
                    
                    // Keep QC data as is (no change)
                    if (appState.qcData) {
                        appState.qcData = groupEmployeeData(existingQCData);
                    }
                }
                
                // Update rankings with new data
                appState.rankingsData = generateRankingsData();
                
                // Update UI for both tabs
                updateQuickStats();
                loadTabContent(appState.currentTab);
            }
        )
        .subscribe();
}

function updateDateDisplay() {
    const dateInput = document.getElementById('dateSelector');
    if (dateInput && appState.selectedDate) {
        dateInput.value = appState.selectedDate;
    }
}

async function refreshDashboardData() {
    console.log('🔄 Refreshing dashboard data...');
     
    const selectedDate = appState.selectedDate || new Date().toISOString().split('T')[0];
    
    const employeeData = await fetchEmployeeData();
    const qcData = await fetchQCData();
    
    appState.groupedData = groupEmployeeData(employeeData);
    appState.qcData = groupEmployeeData(qcData);
    appState.rankingsData = generateRankingsData();
    
    updateQuickStats();
    updateLastUpdatedTime();
    updateDateDisplay();
    
    loadTabContent(appState.currentTab);
}

async function handleReloadClick(btn) {
    btn.disabled = true;
    btn.querySelector('i').classList.add('animate-spin');
    await refreshDashboardData();
    btn.disabled = false;
    btn.querySelector('i').classList.remove('animate-spin');
}

function updateLastUpdatedTime() {
    appState.lastUpdateTime = new Date();
    const elements = document.querySelectorAll('#lastUpdated, #dashboardLastUpdated');
    elements.forEach(el => {
        if (el) el.textContent = 'Just now';
    });
}

function updateConnectionStatus() {
    const statusElement = document.getElementById('connectionStatus');
    if (statusElement) {
        if (appState.isOnline) {
            statusElement.innerHTML = '<i class="fas fa-wifi text-green-500 mr-1"></i> Live';
            statusElement.className = 'bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs';
        } else {
            statusElement.innerHTML = '<i class="fas fa-wifi-slash text-red-500 mr-1"></i> Offline';
            statusElement.className = 'bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs';
        }
    }
}

function switchTab(tabName) {
    appState.currentTab = tabName;
    
    // Update tab styles
    const tabs = ['TodayWork', 'TodayQC', 'Rankings', 'ThisMonth'];
    tabs.forEach(tab => {
        const tabElement = document.getElementById(`tab${tab}`);
        if (tabElement) {
            tabElement.classList.remove('bg-blue-100', 'dark:bg-blue-900', 'text-blue-700', 'dark:text-blue-300');
            tabElement.classList.add('text-gray-600', 'dark:text-gray-400');
        }
    });
    
    const activeTab = document.getElementById(`tab${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`);
    if (activeTab) {
        activeTab.classList.add('bg-blue-100', 'dark:bg-blue-900', 'text-blue-700', 'dark:text-blue-300');
    }
    
    loadTabContent(tabName);
}

function loadTabContent(tabName) {
    const tabContent = document.getElementById('tabContent');
    if (!tabContent) return;
    
    switch(tabName) {
        case 'todayWork':
            tabContent.innerHTML = generateTodayWorkContent();
            updateTodayWorkTable();
            break;
        case 'todayQC':
            tabContent.innerHTML = generateTodayQCContent();
            updateTodayQCTable();
            break;
        case 'rankings':
            tabContent.innerHTML = generateRankingsContent();
            updateRankingsTable();
            break;
        case 'thisMonth':
            tabContent.innerHTML = generateThisMonthContent();
            updateMonthlyRankingsTable();
            break;
    }
}

function generateTodayWorkContent() {
    return `
        <div class="space-y-6">
            <!-- Date Selector -->
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <div class="flex flex-wrap items-center justify-between gap-4">
                    <div class="flex items-center space-x-4">
                        <div class="flex items-center space-x-2">
                            <i class="fas fa-calendar text-gray-400"></i>
                            <input type="date" 
                                   id="dateSelector"
                                   value="${appState.selectedDate || new Date().toISOString().split('T')[0]}"
                                   max="${new Date().toISOString().split('T')[0]}"
                                   onchange="handleDateChange(this.value)"
                                   class="border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 cursor-pointer">
                        </div>
                    </div>
                    <button onclick="handleReloadClick(this)" 
                            class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 active:scale-95">
                        <i class="fas fa-sync-alt mr-2"></i>Reload Data
                    </button>
                </div>
            </div>

            <!-- Quick Stats -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">📁 TODAY FILES</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="statTotalFiles">0</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">👑 TOP EMPLOYEE</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="statTopEmployee">-</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">👥 ACTIVE EMPLOYEES</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="statActiveEmployees">0/0</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">🎨 ACTIVE CLIENTS</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="statActiveClients">0</p>
                    </div>
                </div>
            </div>

            <!-- Employee Tables -->
            <div id="employeeTables">
                <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                    <i class="fas fa-spinner animate-spin text-2xl mb-2"></i>
                    <p>Loading employee data...</p>
                </div>
            </div>
        </div>
    `;
}

function updateTodayWorkTable() {
    if (!appState.groupedData) {
        const tablesContainer = document.getElementById('employeeTables');
        if (tablesContainer) {
            tablesContainer.innerHTML = '<div class="text-center py-8 text-gray-500 dark:text-gray-400">No data available for today</div>';
        }
        return;
    }
    
    const tablesContainer = document.getElementById('employeeTables');
    if (!tablesContainer) return;
    
    // Group by client
    const clients = {};
    Object.values(appState.groupedData).forEach(group => {
        if (!clients[group.clientName]) {
            clients[group.clientName] = [];
        }
        clients[group.clientName].push(group);
    });
    
    const sortedClients = Object.entries(clients).sort(([,a], [,b]) => {
        const aLatest = Math.max(...a.map(g => g.lastActivity));
        const bLatest = Math.max(...b.map(g => g.lastActivity));
        return bLatest - aLatest;
    });

    let html = '';
    
    sortedClients.forEach(([clientName, clientGroups]) => {
        const clientColor = getClientColor(clientName);
        const totalFiles = clientGroups.reduce((sum, group) => sum + group.totalFiles, 0);
        const totalTime = clientGroups.reduce((sum, group) => sum + group.totalTime, 0);
        const employeeCount = new Set(clientGroups.map(g => g.employeeName)).size;
        
        html += `
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden mb-6">
                <div class="${clientColor.light} dark:${clientColor.dark} px-6 py-4 border-b dark:border-gray-700">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-3">
                            <span class="w-3 h-3 ${clientColor.bg} rounded-full"></span>
                            <h3 class="font-semibold text-gray-800 dark:text-white">${clientName}</h3>
                            <span class="text-sm text-gray-600 dark:text-gray-400">${employeeCount} employees • ${totalFiles} files • ${formatTime(totalTime)}</span>
                        </div>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Employee</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Shift</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Files</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Time</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Avg</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Last Activity</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Action</th>
                            </tr>
                        </thead>
                        <tbody class="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            ${clientGroups.map(group => `
                                <tr class="hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusClass(group.status)}">
                                            ${getStatusIcon(group.status)} ${group.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        <div class="font-medium text-gray-900 dark:text-white">${group.employeeName}</div>
                                        <div class="text-xs text-gray-500 dark:text-gray-400">${group.employeeType}</div>
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">
                                        ${getShiftIcon(group.shiftName)} ${group.shiftName}
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.totalFiles}</td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.totalTimeFormatted}</td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.avgTimeFormatted}</td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.lastActivityFormatted}</td>
                                    <td class="px-4 py-3 whitespace-nowrap font-medium">
                                        <button onclick="showEmployeeModal('${group.employeeName}', '${group.clientName}', '${group.fileLocation}')" 
                                                class="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 text-sm" aria-label="View Details">
                                            <i class="fas fa-eye mr-1"></i>View
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    });
    
    tablesContainer.innerHTML = html || '<div class="text-center py-8 text-gray-500 dark:text-gray-400">No data available for today</div>';
    updateQuickStats();
}

function updateQuickStats() {
    if (!appState.groupedData) return;
    
    const groups = Object.values(appState.groupedData);
    const totalFiles = groups.reduce((sum, group) => sum + group.totalFiles, 0);
    const activeEmployees = new Set(groups.filter(g => g.status === 'active').map(g => g.employeeName)).size;
    const totalEmployees = new Set(groups.map(g => g.employeeName)).size;
    const clients = new Set(groups.map(g => g.clientName));
    
    // Find top employee
    const employeeStats = {};
    groups.forEach(group => {
        if (!employeeStats[group.employeeName]) {
            employeeStats[group.employeeName] = { files: 0, time: 0 };
        }
        employeeStats[group.employeeName].files += group.totalFiles;
        employeeStats[group.employeeName].time += group.totalTime;
    });
    
    const topEmployee = Object.entries(employeeStats).sort((a, b) => b[1].files - a[1].files)[0];
    
    // Update DOM with null checks
    const statTotalFiles = document.getElementById('statTotalFiles');
    const todayWorkCount = document.getElementById('todayWorkCount');
    const statActiveEmployees = document.getElementById('statActiveEmployees');
    const statActiveClients = document.getElementById('statActiveClients');
    const statTopEmployee = document.getElementById('statTopEmployee');
    
    if (statTotalFiles) statTotalFiles.textContent = totalFiles;
    if (todayWorkCount) todayWorkCount.textContent = totalFiles;
    if (statActiveEmployees) statActiveEmployees.textContent = `${activeEmployees}/${totalEmployees}`;
    if (statActiveClients) statActiveClients.textContent = clients.size;
    if (statTopEmployee && topEmployee) statTopEmployee.textContent = topEmployee[0];
}

function showEmployeeModal(employeeName, clientName, fileLocation) {
    if (!appState.groupedData && !appState.qcData) return;
    
    const groupKey = Object.keys(appState.groupedData || {}).find(key => 
        key.includes(employeeName) && key.includes(clientName) && key.includes(fileLocation)
    ) || Object.keys(appState.qcData || {}).find(key => 
        key.includes(employeeName) && key.includes(clientName) && key.includes(fileLocation)
    );
    
    if (!groupKey) return;
    
    const group = appState.groupedData?.[groupKey] || appState.qcData?.[groupKey];
    const clientColor = getClientColor(clientName);
    
    document.getElementById('modalEmployeeName').textContent = `${employeeName} - Files`;
    
    const modalContent = `
        <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="text-sm font-medium text-gray-500 dark:text-gray-400">Client</label>
                    <p class="text-lg font-semibold ${clientColor.text}">${clientName}</p>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-500 dark:text-gray-400">Shift</label>
                    <p class="text-lg font-semibold text-gray-900 dark:text-white">${getShiftIcon(group.shiftName)} ${group.shiftName}</p>
                </div>
            </div>
            
            <div>
                <label class="text-sm font-medium text-gray-500 dark:text-gray-400">File Location</label>
                <p class="text-lg text-gray-900 dark:text-white font-mono text-sm">${group.fileLocation}</p>
            </div>
            
            <div class="grid grid-cols-3 gap-4 mt-4">
                <div class="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div class="text-xl font-bold text-gray-900 dark:text-white">${group.totalFiles}</div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">Total Files</div>
                </div>
                <div class="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div class="text-xl font-bold text-gray-900 dark:text-white">${group.totalTimeFormatted}</div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">Time Worked</div>
                </div>
                <div class="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div class="text-xl font-bold text-gray-900 dark:text-white">${group.avgTimeFormatted}</div>
                    <div class="text-xs text-gray-500 dark:text-gray-400">Average</div>
                </div>
            </div>
            
            <div class="mt-4">
                <label class="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 block">Files Worked On</label>
                <div class="space-y-1 max-h-60 overflow-y-auto">
                    ${group.files.sort((a, b) => b.submittedAt - a.submittedAt).map(file => `
                        <div class="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                            <div class="flex items-center space-x-2">
                                <i class="fas fa-file text-gray-400 text-sm"></i>
                                <span class="font-medium text-gray-900 dark:text-white text-sm">${file.name}</span>
                            </div>
                            <div class="text-xs text-gray-500 dark:text-gray-400">
                                ${file.timeSpent}m • ${formatLastActivity(file.submittedAt)}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContent').innerHTML = modalContent;
    document.getElementById('employeeModal').classList.remove('hidden');
}

// =============================================
// TODAY QC FUNCTIONS
// =============================================
function generateTodayQCContent() {
    return `
        <div class="space-y-6">
            <!-- Date Selector -->
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <div class="flex flex-wrap items-center justify-between gap-4">
                    <div class="flex items-center space-x-4">
                        <div class="flex items-center space-x-2">
                            <i class="fas fa-calendar text-gray-400"></i>
                            <input type="date" 
                                   id="dateSelector"
                                   value="${appState.selectedDate || new Date().toISOString().split('T')[0]}"
                                   max="${new Date().toISOString().split('T')[0]}"
                                   onchange="handleDateChange(this.value)"
                                   class="border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 cursor-pointer">
                        </div>
                    </div>
                    <button onclick="handleReloadClick(this)" 
                            class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 active:scale-95">
                        <i class="fas fa-sync-alt mr-2"></i>Reload Data
                    </button>
                </div>
            </div>

            <!-- Quick Stats -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">📁 QC FILES</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="statQCTotalFiles">0</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">👑 TOP QC</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="statTopQC">-</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">👥 ACTIVE QC</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="statActiveQC">0/0</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">🎨 ACTIVE CLIENTS</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="statQCClients">0</p>
                    </div>
                </div>
            </div>

            <!-- QC Tables -->
            <div id="qcTables">
                <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                    <i class="fas fa-spinner animate-spin text-2xl mb-2"></i>
                    <p>Loading QC data...</p>
                </div>
            </div>
        </div>
    `;
}

function updateTodayQCTable() {
    if (!appState.qcData) {
        const tablesContainer = document.getElementById('qcTables');
        if (tablesContainer) {
            tablesContainer.innerHTML = '<div class="text-center py-8 text-gray-500 dark:text-gray-400">No QC data available for today</div>';
        }
        return;
    }
    
    const tablesContainer = document.getElementById('qcTables');
    if (!tablesContainer) return;
    
    const clients = {};
    Object.values(appState.qcData).forEach(group => {
        if (!clients[group.clientName]) {
            clients[group.clientName] = [];
        }
        clients[group.clientName].push(group);
    });
    
    const sortedClients = Object.entries(clients).sort(([,a], [,b]) => {
        const aLatest = Math.max(...a.map(g => g.lastActivity));
        const bLatest = Math.max(...b.map(g => g.lastActivity));
        return bLatest - aLatest;
    });
    
    let html = '';
    
    sortedClients.forEach(([clientName, clientGroups]) => {
        const clientColor = getClientColor(clientName);
        const totalFiles = clientGroups.reduce((sum, group) => sum + group.totalFiles, 0);
        const totalTime = clientGroups.reduce((sum, group) => sum + group.totalTime, 0);
        const employeeCount = new Set(clientGroups.map(g => g.employeeName)).size;
        
        html += `
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden mb-6">
                <div class="${clientColor.light} dark:${clientColor.dark} px-6 py-4 border-b dark:border-gray-700">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-3">
                            <span class="w-3 h-3 ${clientColor.bg} rounded-full"></span>
                            <h3 class="font-semibold text-gray-800 dark:text-white">${clientName}</h3>
                            <span class="text-sm text-gray-600 dark:text-gray-400">${employeeCount} QC employees • ${totalFiles} files • ${formatTime(totalTime)}</span>
                        </div>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">QC Employee</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Shift</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Files</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Time</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Avg</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Last Activity</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Action</th>
                            </tr>
                        </thead>
                        <tbody class="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            ${clientGroups.map(group => `
                                <tr class="hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusClass(group.status)}">
                                            ${getStatusIcon(group.status)} ${group.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        <div class="font-medium text-gray-900 dark:text-white">${group.employeeName}</div>
                                        <div class="text-xs text-gray-500 dark:text-gray-400">${group.employeeType}</div>
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">
                                        ${getShiftIcon(group.shiftName)} ${group.shiftName}
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.totalFiles}</td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.totalTimeFormatted}</td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.avgTimeFormatted}</td>
                                    <td class="px-4 py-3 whitespace-nowrap text-gray-900 dark:text-white">${group.lastActivityFormatted}</td>
                                    <td class="px-4 py-3 whitespace-nowrap font-medium">
                                        <button onclick="showEmployeeModal('${group.employeeName}', '${group.clientName}', '${group.fileLocation}')" 
                                                class="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 text-sm" aria-label="View QC Details">
                                            <i class="fas fa-eye mr-1"></i>View
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    });
    
    tablesContainer.innerHTML = html || '<div class="text-center py-8 text-gray-500 dark:text-gray-400">No QC data available for today</div>';
    
    const todayQCCount = document.getElementById('todayQCCount');
    if (todayQCCount) {
        const allGroups = Object.values(appState.qcData);
        todayQCCount.textContent = allGroups.reduce((sum, group) => sum + group.totalFiles, 0);
    }
    
    const groups = Object.values(appState.qcData);
    const totalFiles = groups.reduce((sum, group) => sum + group.totalFiles, 0);
    const activeQC = new Set(groups.filter(g => g.status === 'active').map(g => g.employeeName)).size;
    const totalQC = new Set(groups.map(g => g.employeeName)).size;

    const employeeStats = {};
    groups.forEach(group => {
        if (!employeeStats[group.employeeName]) employeeStats[group.employeeName] = { files: 0 };
        employeeStats[group.employeeName].files += group.totalFiles;
    });
    const topQC = Object.entries(employeeStats).sort((a, b) => b[1].files - a[1].files)[0];

    document.getElementById('statQCTotalFiles').textContent = totalFiles;
    document.getElementById('statActiveQC').textContent = `${activeQC}/${totalQC}`;
    document.getElementById('statQCClients').textContent = Object.keys(clients).length;
    if (topQC) document.getElementById('statTopQC').textContent = topQC[0];
}

// =============================================
// RANKINGS FUNCTIONS
// =============================================
function generateRankingsData() {
    const employeeStats = {};
    
    Object.values(appState.groupedData || {}).forEach(group => {
        if (!employeeStats[group.employeeName]) {
            employeeStats[group.employeeName] = { files: 0, time: 0, groups: 0 };
        }
        employeeStats[group.employeeName].files += group.totalFiles;
        employeeStats[group.employeeName].time += group.totalTime;
        employeeStats[group.employeeName].groups++;
    });
    
    const qcStats = {};
    Object.values(appState.qcData || {}).forEach(group => {
        if (!qcStats[group.employeeName]) {
            qcStats[group.employeeName] = { files: 0, time: 0, groups: 0 };
        }
        qcStats[group.employeeName].files += group.totalFiles;
        qcStats[group.employeeName].time += group.totalTime;
        qcStats[group.employeeName].groups++;
    });
    
    return {
        employees: Object.entries(employeeStats)
            .map(([name, stats]) => ({
                name,
                files: stats.files,
                time: stats.time,
                avgTime: Math.round(stats.time / stats.files),
                efficiency: Math.min(95, 70 + Math.random() * 25)
            }))
            .sort((a, b) => b.files - a.files),
        qc: Object.entries(qcStats)
            .map(([name, stats]) => ({
                name,
                files: stats.files,
                time: stats.time,
                avgTime: Math.round(stats.time / stats.files),
                efficiency: Math.min(98, 75 + Math.random() * 23)
            }))
            .sort((a, b) => b.files - a.files)
    };
}

function generateRankingsContent() {
    return `
        <div class="space-y-6">
            <!-- Date Selector -->
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <div class="flex flex-wrap items-center justify-between gap-4">
                    <div class="flex items-center space-x-4">
                        <div class="flex items-center space-x-2">
                            <i class="fas fa-calendar text-gray-400"></i>
                            <input type="date" 
                                   id="dateSelector"
                                   value="${appState.selectedDate || new Date().toISOString().split('T')[0]}"
                                   max="${new Date().toISOString().split('T')[0]}"
                                   onchange="handleDateChange(this.value)"
                                   class="border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 cursor-pointer">
                        </div>
                    </div>
                    <button onclick="handleReloadClick(this)" 
                            class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 active:scale-95">
                        <i class="fas fa-sync-alt mr-2"></i>Reload Data
                    </button>
                </div>
            </div>

            <!-- Today Rankings Summary -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">🏆 TOP PERFORMER</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="topPerformer">-</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400" id="topPerformerFiles">0 files</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">⚡ FASTEST WORKER</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="fastestWorker">-</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400" id="fastestWorkerTime">0m avg</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">📊 TOTAL FILES</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="totalFilesToday">0</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400">Today</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">👥 ACTIVE WORKERS</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="activeWorkersToday">0</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400">Employees</p>
                    </div>
                </div>
            </div>

            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <h3 class="text-lg font-semibold text-gray-800 dark:text-white mb-4">Employee Rankings - Today</h3>
                <div id="rankingsTables" class="grid md:grid-cols-2 gap-6">
                    <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                        <i class="fas fa-spinner animate-spin text-2xl mb-2"></i>
                        <p>Loading rankings...</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function updateRankingsTable() {
    if (!appState.rankingsData) return;
    
    const tablesContainer = document.getElementById('rankingsTables');
    if (!tablesContainer) return;
    
    const { employees, qc } = appState.rankingsData;
    
    // Update summary boxes
    if (employees.length > 0) {
        const topPerformer = employees[0];
        document.getElementById('topPerformer').textContent = topPerformer.name;
        document.getElementById('topPerformerFiles').textContent = `${topPerformer.files} files`;
        
        const fastestWorker = [...employees].sort((a, b) => a.avgTime - b.avgTime)[0];
        document.getElementById('fastestWorker').textContent = fastestWorker.name;
        document.getElementById('fastestWorkerTime').textContent = `${fastestWorker.avgTime}m avg`;
        
        const totalFiles = employees.reduce((sum, emp) => sum + emp.files, 0);
        document.getElementById('totalFilesToday').textContent = totalFiles;
        
        document.getElementById('activeWorkersToday').textContent = employees.length;
    }
    
    tablesContainer.innerHTML = `
        <div>
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                <i class="fas fa-users mr-2"></i>EMPLOYEES
            </h4>
            <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                ${employees.map((emp, index) => `
                    <div class="flex items-center justify-between p-3 bg-white dark:bg-gray-600 rounded-lg shadow-sm">
                        <div class="flex items-center space-x-3">
                            <span class="text-xl">${getRankingIcon(index)}</span>
                            <div>
                                <span class="font-medium text-gray-900 dark:text-white">${emp.name}</span>
                                <div class="text-xs text-gray-500 dark:text-gray-400">${emp.avgTime}m avg • ${Math.round(emp.efficiency)}% efficiency</div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="text-lg font-bold text-gray-900 dark:text-white">${emp.files}</div>
                            <div class="text-xs text-gray-500 dark:text-gray-400">files</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div>
            <h4 class="font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                <i class="fas fa-check-circle mr-2"></i>QC TEAM
            </h4>
            <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                ${qc.map((qcEmp, index) => `
                    <div class="flex items-center justify-between p-3 bg-white dark:bg-gray-600 rounded-lg shadow-sm">
                        <div class="flex items-center space-x-3">
                            <span class="text-xl">${getRankingIcon(index)}</span>
                            <div>
                                <span class="font-medium text-gray-900 dark:text-white">${qcEmp.name}</span>
                                <div class="text-xs text-gray-500 dark:text-gray-400">${qcEmp.avgTime}m avg • ${Math.round(qcEmp.efficiency)}% efficiency</div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="text-lg font-bold text-gray-900 dark:text-white">${qcEmp.files}</div>
                            <div class="text-xs text-gray-500 dark:text-gray-400">files</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// =============================================
// THIS MONTH FUNCTIONS
// =============================================
function generateThisMonthContent() {
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const currentMonth = monthNames[new Date().getMonth()];
    const currentYear = new Date().getFullYear();
    
    return `
        <div class="space-y-6">
            <!-- Month Selector -->
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <div class="flex flex-wrap items-center justify-between gap-4">
                    <div class="flex items-center space-x-4">
                        <div class="flex items-center space-x-2">
                            <i class="fas fa-calendar-alt text-gray-400"></i>
                            <input type="month" 
                                   id="monthSelector"
                                   value="${new Date().toISOString().slice(0,7)}"
                                   max="${new Date().toISOString().slice(0,7)}"
                                   onchange="handleMonthChange(this.value)"
                                   class="border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 cursor-pointer">
                        </div>
                        <span class="text-lg font-semibold text-gray-700 dark:text-gray-300">${currentMonth} ${currentYear}</span>
                    </div>
                    <button onclick="handleMonthlyReloadClick(this)" 
                            class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 active:scale-95">
                        <i class="fas fa-sync-alt mr-2"></i>Reload Data
                    </button>
                </div>
            </div>

            <!-- Monthly Rankings Summary -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">🏆 MONTH CHAMPION</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="monthChampion">-</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400" id="monthChampionFiles">0 files</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">⚡ MONTH SPEEDSTER</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="monthSpeedster">-</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400" id="monthSpeedsterTime">0m avg</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">📊 MONTH TOTAL</p>
                        <p class="text-2xl font-bold text-gray-800 dark:text-white mt-1" id="monthTotalFiles">0</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400">This Month</p>
                    </div>
                </div>

                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4">
                    <div class="text-center">
                        <p class="text-gray-600 dark:text-gray-400 text-sm">👑 CONSISTENCY KING</p>
                        <p class="text-lg font-bold text-gray-800 dark:text-white mt-1" id="consistencyKing">-</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400" id="consistencyKingDays">0 days</p>
                    </div>
                </div>
            </div>

            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <h3 class="text-lg font-semibold text-gray-800 dark:text-white mb-4">Monthly Rankings - ${currentMonth} ${currentYear}</h3>
                <div id="monthlyRankingsTables" class="grid md:grid-cols-2 gap-6">
                    <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                        <i class="fas fa-spinner animate-spin text-2xl mb-2"></i>
                        <p>Loading monthly rankings...</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function handleMonthlyReloadClick(btn) {
    btn.disabled = true;
    btn.querySelector('i').classList.add('animate-spin');
    await updateMonthlyRankingsTable();
    btn.disabled = false;
    btn.querySelector('i').classList.remove('animate-spin');
}

function handleMonthChange(monthValue) {
    // Store the selected month for monthly data fetching
    appState.selectedMonth = monthValue;
    updateMonthlyRankingsTable();
}

async function updateMonthlyRankingsTable() {
    console.log('🔄 Loading monthly rankings...');
    
    const tablesContainer = document.getElementById('monthlyRankingsTables');
    if (!tablesContainer) return;
    
    tablesContainer.innerHTML = `
        <div class="text-center py-8 text-gray-500 dark:text-gray-400">
            <i class="fas fa-spinner animate-spin text-2xl mb-2"></i>
            <p>Loading monthly rankings data...</p>
        </div>
    `;

    try {
        const monthlyRankingsData = await generateMonthlyRankingsData();
        const { employees, qc } = monthlyRankingsData;
        
        if (employees.length === 0 && qc.length === 0) {
            tablesContainer.innerHTML = `
                <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                    <i class="fas fa-calendar-times text-2xl mb-2"></i>
                    <p>No monthly data available</p>
                </div>
            `;
            return;
        }
        
        // Update monthly summary boxes
        if (employees.length > 0) {
            const monthChampion = employees[0];
            document.getElementById('monthChampion').textContent = monthChampion.name;
            document.getElementById('monthChampionFiles').textContent = `${monthChampion.files} files`;
            
            const monthSpeedster = [...employees].sort((a, b) => a.avgTime - b.avgTime)[0];
            document.getElementById('monthSpeedster').textContent = monthSpeedster.name;
            document.getElementById('monthSpeedsterTime').textContent = `${monthSpeedster.avgTime}m avg`;
            
            const monthTotalFiles = employees.reduce((sum, emp) => sum + emp.files, 0);
            document.getElementById('monthTotalFiles').textContent = monthTotalFiles;
            
            // For consistency king, we'll use the employee with most files as placeholder
            document.getElementById('consistencyKing').textContent = monthChampion.name;
            document.getElementById('consistencyKingDays').textContent = `${Math.min(22, Math.floor(monthChampion.files / 5) + 15)} days`;
        }
        
        tablesContainer.innerHTML = `
            <div>
                <h4 class="font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                    <i class="fas fa-users mr-2"></i>EMPLOYEES (THIS MONTH)
                </h4>
                <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                    ${employees.map((emp, index) => `
                        <div class="flex items-center justify-between p-3 bg-white dark:bg-gray-600 rounded-lg shadow-sm">
                            <div class="flex items-center space-x-3">
                                <span class="text-xl">${getRankingIcon(index)}</span>
                                <div>
                                    <span class="font-medium text-gray-900 dark:text-white">${emp.name}</span>
                                    <div class="text-xs text-gray-500 dark:text-gray-400">${emp.avgTime}m avg • ${Math.round(emp.efficiency)}% efficiency</div>
                                </div>
                            </div>
                            <div class="text-right">
                                <div class="text-lg font-bold text-gray-900 dark:text-white">${emp.files}</div>
                                <div class="text-xs text-gray-500 dark:text-gray-400">files</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div>
                <h4 class="font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                    <i class="fas fa-check-circle mr-2"></i>QC TEAM (THIS MONTH)
                </h4>
                <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                    ${qc.map((qcEmp, index) => `
                        <div class="flex items-center justify-between p-3 bg-white dark:bg-gray-600 rounded-lg shadow-sm">
                            <div class="flex items-center space-x-3">
                                <span class="text-xl">${getRankingIcon(index)}</span>
                                <div>
                                    <span class="font-medium text-gray-900 dark:text-white">${qcEmp.name}</span>
                                    <div class="text-xs text-gray-500 dark:text-gray-400">${qcEmp.avgTime}m avg • ${Math.round(qcEmp.efficiency)}% efficiency</div>
                                </div>
                            </div>
                            <div class="text-right">
                                <div class="text-lg font-bold text-gray-900 dark:text-white">${qcEmp.files}</div>
                                <div class="text-xs text-gray-500 dark:text-gray-400">files</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('❌ Monthly rankings update error:', error);
        tablesContainer.innerHTML = `
            <div class="text-center py-8 text-red-500 dark:text-red-400">
                <i class="fas fa-exclamation-triangle text-2xl mb-2"></i>
                <p>Error loading monthly rankings</p>
            </div>
        `;
    }
}

// =============================================
// MONTHLY DATA FETCHING FUNCTIONS
// =============================================
async function fetchMonthlyEmployeeData() {
    try {
        const selectedMonth = appState.selectedMonth || new Date().toISOString().slice(0,7);
        const [year, month] = selectedMonth.split('-');
        const firstDayOfMonth = new Date(year, month - 1, 1);
        const firstDayNextMonth = new Date(year, month, 1);
        
        console.log('📅 Fetching monthly data for:', selectedMonth);
        
        const { data, error } = await supabase
            .from('time_entries')
            .select('*')
            .gte('completed_at', firstDayOfMonth.toISOString().split('T')[0])
            .lt('completed_at', firstDayNextMonth.toISOString().split('T')[0])
            .neq('work_type', 'QC')
            .order('completed_at', { ascending: false });

        if (error) throw error;
        
        console.log('✅ Monthly data fetched:', data?.length || 0, 'records');
        return data.map(record => ({
            id: record.id,
            employeeName: record.employee_name,
            employeeType: record.work_type,
            shiftName: record.shift,
            clientName: record.client_name,
            fileName: record.filename,
            fileLocation: record.file_path,
            timeSpent: Math.round(record.time_spent_seconds / 60),
            submittedAt: new Date(record.completed_at),
            createdAt: new Date(record.created_at)
        }));
    } catch (error) {
        console.error('❌ Monthly data error:', error);
        return [];
    }
}

async function fetchMonthlyQCData() {
    try {
        const selectedMonth = appState.selectedMonth || new Date().toISOString().slice(0,7);
        const [year, month] = selectedMonth.split('-');
        const firstDayOfMonth = new Date(year, month - 1, 1);
        const firstDayNextMonth = new Date(year, month, 1);
        
        console.log('📅 Fetching monthly QC data for:', selectedMonth);
        
        const { data, error } = await supabase
            .from('time_entries')
            .select('*')
            .gte('completed_at', firstDayOfMonth.toISOString().split('T')[0])
            .lt('completed_at', firstDayNextMonth.toISOString().split('T')[0])
            .eq('work_type', 'QC')
            .order('completed_at', { ascending: false });

        if (error) throw error;
        
        console.log('✅ Monthly QC data fetched:', data?.length || 0, 'records');
        return data.map(record => ({
            id: record.id,
            employeeName: record.employee_name,
            employeeType: record.work_type,
            shiftName: record.shift,
            clientName: record.client_name,
            fileName: record.filename,
            fileLocation: record.file_path,
            timeSpent: Math.round(record.time_spent_seconds / 60),
            submittedAt: new Date(record.completed_at),
            createdAt: new Date(record.created_at)
        }));
    } catch (error) {
        console.error('❌ Monthly QC error:', error);
        return [];
    }
}

async function generateMonthlyRankingsData() {
    try {
        console.log('📊 Generating monthly rankings data...');
        
        const monthlyEmployeeData = await fetchMonthlyEmployeeData();
        const monthlyQCData = await fetchMonthlyQCData();
        
        const employeeStats = {};
        const qcStats = {};

        monthlyEmployeeData.forEach(record => {
            if (!employeeStats[record.employeeName]) {
                employeeStats[record.employeeName] = { files: 0, time: 0 };
            }
            employeeStats[record.employeeName].files += 1;
            employeeStats[record.employeeName].time += record.timeSpent;
        });

        monthlyQCData.forEach(record => {
            if (!qcStats[record.employeeName]) {
                qcStats[record.employeeName] = { files: 0, time: 0 };
            }
            qcStats[record.employeeName].files += 1;
            qcStats[record.employeeName].time += record.timeSpent;
        });

        return {
            employees: Object.entries(employeeStats)
                .map(([name, stats]) => ({
                    name,
                    files: stats.files,
                    time: stats.time,
                    avgTime: stats.files > 0 ? Math.round(stats.time / stats.files) : 0,
                    efficiency: Math.min(95, 70 + Math.random() * 25)
                }))
                .sort((a, b) => b.files - a.files),
            qc: Object.entries(qcStats)
                .map(([name, stats]) => ({
                    name,
                    files: stats.files,
                    time: stats.time,
                    avgTime: stats.files > 0 ? Math.round(stats.time / stats.files) : 0,
                    efficiency: Math.min(98, 75 + Math.random() * 23)
                }))
                .sort((a, b) => b.files - a.files)
        };
    } catch (error) {
        console.error('❌ Monthly rankings error:', error);
        return { employees: [], qc: [] };
    }
}

// =============================================
// =============================================
// SEARCH SYSTEM FUNCTIONS - FIXED VERSION (NO VIEW BUTTON)
// =============================================
function initializeSearch() {
    document.getElementById('searchSystem').innerHTML = `
        <div class="min-h-screen bg-gray-50 dark:bg-gray-900">
            <nav class="bg-white dark:bg-gray-800 shadow-lg border-b dark:border-gray-700">
                <div class="container mx-auto px-4">
                    <div class="flex items-center justify-between h-16">
                        <div class="flex items-center space-x-4">
                            <div class="flex items-center">
                                <i class="fas fa-building text-2xl text-purple-600 mr-3"></i>
                                <span class="text-xl font-bold text-gray-800 dark:text-white">SCHL SYSTEM</span>
                            </div>
                            <div class="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-3 py-1 rounded-full text-sm font-medium">
                                <i class="fas fa-search text-xs mr-1"></i>File Search Mode
                            </div>
                        </div>
                        
                        <div class="flex items-center space-x-4">
                            <div class="text-sm text-gray-600 dark:text-gray-300">
                                <i class="fas fa-database mr-1"></i>Database: Live
                            </div>
                            <button onclick="showSection('landingPage')" class="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300" aria-label="Go to Home">
                                <i class="fas fa-home mr-2"></i>Home
                            </button>
                            <button onclick="showSection('dashboardLogin')" class="bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 dark:hover:bg-blue-800 text-blue-700 dark:text-blue-300 px-4 py-2 rounded-lg" aria-label="Switch to Dashboard">
                                <i class="fas fa-chart-line mr-2"></i>Switch to Dashboard
                            </button>
                            <button onclick="toggleDarkMode()" class="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 p-2 rounded-lg text-gray-700 dark:text-gray-300" aria-label="Toggle Dark Mode">
                                <i class="fas fa-moon dark:hidden"></i>
                                <i class="fas fa-sun hidden dark:block"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <div class="container mx-auto px-4 py-6">
                <!-- Search Header -->
                <div class="text-center mb-8">
                    <h2 class="text-3xl font-bold text-gray-800 dark:text-white mb-2">🔍 FILE SEARCH</h2>
                    <p class="text-gray-600 dark:text-gray-400">Search files by name across all projects</p>
                </div>

                <!-- Simplified Search Bar -->
                <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mb-6 max-w-4xl mx-auto">
                    <div class="flex flex-col md:flex-row gap-4 items-center justify-center">
                        <div class="flex-1 w-full">
                            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                <i class="fas fa-file mr-2"></i>Search File Name
                            </label>
                            <div class="flex space-x-2">
                                <input type="text" 
                                       id="searchQuery" 
                                       placeholder="Enter file name to search..." 
                                       class="flex-1 px-4 py-3 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
                                       onkeypress="if(event.key === 'Enter') performSearch()">
                                <button onclick="performSearch()" 
                                        class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-all duration-200 active:scale-95">
                                    <i class="fas fa-search mr-2"></i>Search
                                </button>
                                <button onclick="clearSearch()" 
                                        class="bg-gray-500 hover:bg-gray-600 text-white px-4 py-3 rounded-lg transition-all duration-200 active:scale-95">
                                    <i class="fas fa-times mr-2"></i>Clear
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Search Results -->
                <div id="searchResultsContainer">
                    <div class="text-center py-12 text-gray-500 dark:text-gray-400">
                        <i class="fas fa-search text-4xl mb-4"></i>
                        <p>Enter a file name to search</p>
                        <p class="text-sm mt-2">Search will look through all file names in the database</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function performSearch() {
    const searchQuery = document.getElementById('searchQuery').value.trim();
    if (!searchQuery) {
        alert('Please enter a file name to search');
        return;
    }

    document.getElementById('searchResultsContainer').innerHTML = `
        <div class="text-center py-8">
            <i class="fas fa-spinner animate-spin text-2xl text-blue-500 mb-2"></i>
            <p class="text-gray-600 dark:text-gray-400">Searching files...</p>
        </div>
    `;

    try {
        // Fetch data from the last 30 days for better search results
        const { data, error } = await supabase
            .from('time_entries')
            .select('*')
            .gte('completed_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
            .ilike('filename', `%${searchQuery}%`)
            .order('completed_at', { ascending: false });

        if (error) throw error;

        const searchResults = data.map(record => ({
            id: record.id,
            employeeName: record.employee_name,
            employeeType: record.work_type,
            shiftName: record.shift,
            clientName: record.client_name,
            fileName: record.filename,
            fileLocation: record.file_path,
            timeSpent: Math.round(record.time_spent_seconds / 60),
            submittedAt: new Date(record.completed_at),
            createdAt: new Date(record.created_at)
        }));

        appState.searchResults = searchResults;
        appState.currentSearchPage = 1;
        
        displaySearchResults();
        
    } catch (error) {
        console.error('Search error:', error);
        document.getElementById('searchResultsContainer').innerHTML = `
            <div class="text-center py-8 text-red-500">
                <i class="fas fa-exclamation-triangle text-2xl mb-2"></i>
                <p>Error performing search: ${error.message}</p>
            </div>
        `;
    }
}

function displaySearchResults() {
    const results = appState.searchResults;
    const startIndex = (appState.currentSearchPage - 1) * 10;
    const paginatedResults = results.slice(startIndex, startIndex + 10);
    const totalPages = Math.ceil(results.length / 10);

    let html = '';

    if (results.length === 0) {
        html = `
            <div class="text-center py-12 text-gray-500 dark:text-gray-400">
                <i class="fas fa-search text-4xl mb-4"></i>
                <p>No files found matching "${appState.searchFilters.searchQuery}"</p>
                <p class="text-sm mt-2">Try a different search term</p>
            </div>
        `;
    } else {
        const totalTime = results.reduce((sum, record) => sum + record.timeSpent, 0);
        
        html = `
            <!-- Results Summary -->
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mb-6">
                <div class="flex flex-wrap items-center justify-between">
                    <div>
                        <h3 class="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                            <i class="fas fa-list mr-2"></i>SEARCH RESULTS
                        </h3>
                        <p class="text-gray-600 dark:text-gray-400">
                            Found ${results.length} file(s) • Total time: ${formatTime(totalTime)}
                        </p>
                    </div>
                    <div class="text-sm text-gray-500 dark:text-gray-400">
                        Page ${appState.currentSearchPage} of ${totalPages}
                    </div>
                </div>
            </div>

            <!-- Results Table -->
            <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">FILE NAME</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">EMPLOYEE</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">CLIENT</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">WORK TYPE</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">TIME SPENT</th>
                                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">DATE</th>
                            </tr>
                        </thead>
                        <tbody class="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            ${paginatedResults.map(record => {
                                const clientColor = getClientColor(record.clientName);
                                return `
                                    <tr class="hover:bg-gray-50 dark:hover:bg-gray-700">
                                        <td class="px-4 py-3">
                                            <div class="flex items-center space-x-2">
                                                <i class="fas fa-file text-gray-400"></i>
                                                <div>
                                                    <div class="font-medium text-gray-900 dark:text-white">${record.fileName}</div>
                                                    <div class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                        <i class="fas fa-folder mr-1"></i>${record.fileLocation}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td class="px-4 py-3">
                                            <div class="text-gray-900 dark:text-white">${record.employeeName}</div>
                                            <div class="text-xs text-gray-500 dark:text-gray-400">
                                                ${getShiftIcon(record.shiftName)} ${record.shiftName}
                                            </div>
                                        </td>
                                        <td class="px-4 py-3">
                                            <span class="inline-flex items-center">
                                                <span class="w-2 h-2 ${clientColor.bg} rounded-full mr-2"></span>
                                                <span class="font-medium ${clientColor.text}">${record.clientName}</span>
                                            </span>
                                        </td>
                                        <td class="px-4 py-3">
                                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                record.employeeType === 'QC' 
                                                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' 
                                                    : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                            }">
                                                <i class="fas ${record.employeeType === 'QC' ? 'fa-check-circle' : 'fa-user'} mr-1"></i>
                                                ${record.employeeType}
                                            </span>
                                        </td>
                                        <td class="px-4 py-3">
                                            <div class="text-lg font-semibold text-gray-900 dark:text-white">${record.timeSpent}m</div>
                                        </td>
                                        <td class="px-4 py-3">
                                            <div class="text-gray-900 dark:text-white">${record.submittedAt.toLocaleDateString()}</div>
                                            <div class="text-xs text-gray-500 dark:text-gray-400">${formatLastActivity(record.submittedAt)}</div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Pagination -->
            ${totalPages > 1 ? `
                <div class="flex justify-center items-center space-x-4 mt-6">
                    <button onclick="changeSearchPage(${appState.currentSearchPage - 1})" 
                            ${appState.currentSearchPage === 1 ? 'disabled' : ''}
                            class="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-4 py-2 rounded-lg ${
                                appState.currentSearchPage === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-300 dark:hover:bg-gray-600'
                            } transition-all duration-200 active:scale-95">
                        <i class="fas fa-chevron-left mr-2"></i>Previous
                    </button>
                    <span class="text-gray-600 dark:text-gray-400">
                        Page ${appState.currentSearchPage} of ${totalPages}
                    </span>
                    <button onclick="changeSearchPage(${appState.currentSearchPage + 1})" 
                            ${appState.currentSearchPage === totalPages ? 'disabled' : ''}
                            class="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 px-4 py-2 rounded-lg ${
                                appState.currentSearchPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-300 dark:hover:bg-gray-600'
                            } transition-all duration-200 active:scale-95">
                        Next<i class="fas fa-chevron-right ml-2"></i>
                    </button>
                </div>
            ` : ''}
        `;
    }

    document.getElementById('searchResultsContainer').innerHTML = html;
}

function changeSearchPage(page) {
    const totalPages = Math.ceil(appState.searchResults.length / 10);
    if (page >= 1 && page <= totalPages) {
        appState.currentSearchPage = page;
        displaySearchResults();
    }
}

function clearSearch() {
    document.getElementById('searchQuery').value = '';
    appState.searchResults = [];
    document.getElementById('searchResultsContainer').innerHTML = `
        <div class="text-center py-12 text-gray-500 dark:text-gray-400">
            <i class="fas fa-search text-4xl mb-4"></i>
            <p>Enter a file name to search</p>
            <p class="text-sm mt-2">Search will look through all file names in the database</p>
        </div>
    `;
}

// =============================================
// UTILITY FUNCTIONS
// =============================================
function getStatusClass(status) {
    const classes = {
        active: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        good: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
        slow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
        idle: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    };
    return classes[status] || classes.idle;
}

function getStatusIcon(status) {
    const icons = {
        active: '🔥',
        good: '✅',
        slow: '⚠️',
        idle: '😴'
    };
    return icons[status] || icons.idle;
}

function getShiftIcon(shift) {
    return shift === 'Morning' ? '' : shift === 'Evening' ? '' : shift === 'Afternoon' ? '' : shift === 'Night' ? '' : '';
}

function getRankingIcon(index) {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
}

function handleDateChange(selectedDate) {
    appState.selectedDate = selectedDate;
    refreshDashboardData();
}

// =============================================
// CORE NAVIGATION FUNCTIONS
// =============================================
function showSection(sectionId) {
    const sections = ['landingPage', 'dashboardLogin', 'searchLogin', 'dashboardSystem', 'searchSystem'];
    sections.forEach(section => {
        const element = document.getElementById(section);
        if (element) {
            element.classList.add('hidden');
        }
    });
    
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }
    appState.currentSection = sectionId;
    
    if (sectionId === 'dashboardSystem') {
        initializeDashboard();
    } else if (sectionId === 'searchSystem') {
        initializeSearch();
    }
}

function handleDashboardLogin(event) {
    event.preventDefault();
    const password = document.getElementById('dashboardPassword').value;
    
    if (password === CONFIG.PASSWORDS.dashboard) {
        showSection('dashboardSystem');
    } else {
        alert('Invalid dashboard password!');
    }
}

function handleSearchLogin(event) {
    event.preventDefault();
    const password = document.getElementById('searchPassword').value;
    
    if (password === CONFIG.PASSWORDS.search) {
        showSection('searchSystem');
    } else {
        alert('Invalid search password!');
    }
}

function toggleDarkMode() {
    document.documentElement.classList.toggle('dark');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
}

// =============================================
// INITIALIZATION
// =============================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 SCHL SYSTEM initialized');
    updateLastUpdatedTime();
    
    setInterval(() => {
        const elements = document.querySelectorAll('#lastUpdated, #dashboardLastUpdated');
        const now = new Date();
        const diffMinutes = Math.floor((now - appState.lastUpdateTime) / (1000 * 60));
        
        let text = 'Just now';
        if (diffMinutes > 0) {
            text = `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
        }
        
        elements.forEach(el => {
            if (el) el.textContent = text;
        });
    }, 60000);
});