const express = require('express')
const fs = require('fs');
const app = express()
const port = process.env.PORT || 5500
const cors = require('cors');
const path = require('path');

// Middleware
app.use(express.json());
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'User-Agent']
}));

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
}

// Helper function to log to file and console
function logToFile(type, data, req) {
    const timestamp = new Date().toISOString();
    const logEntry = {
        timestamp,
        type,
        data,
        userAgent: req.get('User-Agent'),
        ip: req.ip || req.connection.remoteAddress,
        referer: req.get('Referer'),
        headers: req.headers
    };
    
    // Log to console
    console.log(`[${timestamp}] ${type}: ${JSON.stringify(data)}`);
    
    // Log to file
    const logFileName = `ad-logs-${new Date().toISOString().split('T')[0]}.json`;
    const logPath = path.join(logsDir, logFileName);
    
    fs.appendFile(logPath, JSON.stringify(logEntry) + '\n', (err) => {
        if (err) console.error('Error writing to log file:', err);
    });
}

// Legacy endpoint for simple text logging
app.get('/', (req, res) => {
    if (req.query.foo) {
        logToFile('legacy-log', req.query.foo, req);
    }
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main logging endpoint for structured data
app.post('/log', (req, res) => {
    const { type, message, data, context } = req.body;
    
    const logData = {
        type: type || 'info',
        message,
        data,
        context,
        url: req.get('Referer')
    };
    
    logToFile('ad-event', logData, req);
    res.json({ status: 'logged', timestamp: new Date().toISOString() });
});

// Endpoint for environment information
app.post('/env', (req, res) => {
    logToFile('environment', req.body, req);
    res.json({ status: 'environment-logged', timestamp: new Date().toISOString() });
});

// Endpoint for user behavior tracking
app.post('/behavior', (req, res) => {
    logToFile('behavior', req.body, req);
    res.json({ status: 'behavior-logged', timestamp: new Date().toISOString() });
});

// Endpoint for error tracking
app.post('/error', (req, res) => {
    logToFile('error', req.body, req);
    res.json({ status: 'error-logged', timestamp: new Date().toISOString() });
});

// Serve the test HTML page with embedded ad
app.get('/tag', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve the logging script
app.get('/logging-script.js', (req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.sendFile(path.join(__dirname, 'logging-script.js'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Get logs endpoint (for debugging)
app.get('/logs/:date?', (req, res) => {
    const date = req.params.date || new Date().toISOString().split('T')[0];
    const logFileName = `ad-logs-${date}.json`;
    const logPath = path.join(logsDir, logFileName);
    
    if (fs.existsSync(logPath)) {
        const logs = fs.readFileSync(logPath, 'utf8')
            .split('\n')
            .filter(line => line.trim())
            .map(line => JSON.parse(line));
        res.json(logs);
    } else {
        res.status(404).json({ error: 'Log file not found' });
    }
});

// Log viewer HTML page
app.get('/viewer', (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ad Logging Service - Log Viewer</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            background-color: #1a1a1a;
            color: #e0e0e0;
            line-height: 1.4;
        }
        
        .header {
            background-color: #2d2d2d;
            padding: 20px;
            border-bottom: 2px solid #444;
            position: sticky;
            top: 0;
            z-index: 100;
        }
        
        .header h1 {
            color: #4CAF50;
            margin-bottom: 10px;
            font-size: 24px;
        }
        
        .controls {
            display: flex;
            gap: 15px;
            align-items: center;
            flex-wrap: wrap;
        }
        
        .control-group {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        label {
            color: #ccc;
            font-weight: bold;
        }
        
        input, select, button {
            padding: 8px 12px;
            border: 1px solid #555;
            background-color: #3d3d3d;
            color: #e0e0e0;
            border-radius: 4px;
            font-family: inherit;
        }
        
        button {
            background-color: #4CAF50;
            color: white;
            cursor: pointer;
            border: none;
        }
        
        button:hover {
            background-color: #45a049;
        }
        
        .auto-refresh {
            background-color: #2196F3;
        }
        
        .auto-refresh:hover {
            background-color: #1976D2;
        }
        
        .auto-refresh.active {
            background-color: #FF9800;
        }
        
        .stats {
            display: flex;
            gap: 20px;
            margin: 15px 0;
            font-size: 14px;
        }
        
        .stat {
            background-color: #333;
            padding: 8px 12px;
            border-radius: 4px;
            border-left: 4px solid #4CAF50;
        }
        
        .container {
            padding: 0;
            max-width: none;
        }
        
        .log-entry {
            padding: 12px 20px;
            border-bottom: 1px solid #333;
            font-size: 13px;
            position: relative;
        }
        
        .log-entry:hover {
            background-color: #252525;
        }
        
        .log-entry.error {
            background-color: #2d1b1b;
            border-left: 4px solid #f44336;
        }
        
        .log-entry.behavior {
            background-color: #1b2d1b;
            border-left: 4px solid #4CAF50;
        }
        
        .log-entry.environment {
            background-color: #1b1b2d;
            border-left: 4px solid #2196F3;
        }
        
        .log-entry.ad-event {
            background-color: #2d2d1b;
            border-left: 4px solid #FF9800;
        }
        
        .timestamp {
            color: #888;
            font-weight: bold;
            margin-right: 10px;
        }
        
        .log-type {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: bold;
            margin-right: 10px;
            text-transform: uppercase;
        }
        
        .log-type.error { background-color: #f44336; color: white; }
        .log-type.behavior { background-color: #4CAF50; color: white; }
        .log-type.environment { background-color: #2196F3; color: white; }
        .log-type.ad-event { background-color: #FF9800; color: white; }
        .log-type.legacy-log { background-color: #9C27B0; color: white; }
        
        .log-content {
            margin-top: 5px;
            padding-left: 10px;
        }
        
        .json-data {
            background-color: #2a2a2a;
            padding: 8px;
            border-radius: 4px;
            margin-top: 8px;
            overflow-x: auto;
            font-size: 12px;
            border-left: 3px solid #555;
        }
        
        .no-logs {
            text-align: center;
            padding: 40px;
            color: #888;
            font-size: 18px;
        }
        
        .loading {
            text-align: center;
            padding: 20px;
            color: #4CAF50;
        }
        
        .error-message {
            background-color: #2d1b1b;
            color: #f44336;
            padding: 15px;
            margin: 20px;
            border-radius: 4px;
            border-left: 4px solid #f44336;
        }
        
        .filter-controls {
            background-color: #2a2a2a;
            padding: 15px 20px;
            border-bottom: 1px solid #444;
        }
        
        .search-box {
            width: 300px;
        }
        
        .scroll-indicator {
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: #4CAF50;
            color: white;
            border: none;
            border-radius: 50%;
            width: 60px;
            height: 60px;
            font-size: 20px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1000;
            opacity: 0;
            transform: translateY(100px);
            transition: all 0.3s ease;
        }
        
        .scroll-indicator.visible {
            opacity: 1;
            transform: translateY(0);
        }
        
        .scroll-indicator:hover {
            background-color: #45a049;
            transform: scale(1.1);
        }
        
        @media (max-width: 768px) {
            .controls {
                flex-direction: column;
                align-items: stretch;
            }
            
            .search-box {
                width: 100%;
            }
            
            .stats {
                flex-direction: column;
                gap: 10px;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📊 Ad Logging Service - Log Viewer</h1>
        <div class="controls">
            <div class="control-group">
                <label for="dateInput">Date:</label>
                <input type="date" id="dateInput" value="${date}">
                <button onclick="loadLogs()">Load</button>
            </div>
            <div class="control-group">
                <button id="autoRefreshBtn" class="auto-refresh" onclick="toggleAutoRefresh()">Auto Refresh: OFF</button>
            </div>
            <div class="control-group">
                <button onclick="scrollToBottom()">⬇️ Scroll to Bottom</button>
                <button onclick="clearLogs()">Clear View</button>
                <button onclick="exportLogs()">Export JSON</button>
            </div>
        </div>
        <div class="stats">
            <div class="stat">Total Logs: <span id="totalCount">0</span></div>
            <div class="stat">Errors: <span id="errorCount">0</span></div>
            <div class="stat">Behaviors: <span id="behaviorCount">0</span></div>
            <div class="stat">Last Update: <span id="lastUpdate">Never</span></div>
        </div>
    </div>
    
    <div class="filter-controls">
        <div class="control-group">
            <label for="searchInput">Search:</label>
            <input type="text" id="searchInput" class="search-box" placeholder="Search in logs..." onkeyup="filterLogs()">
        </div>
        <div class="control-group">
            <label for="typeFilter">Filter by Type:</label>
            <select id="typeFilter" onchange="filterLogs()">
                <option value="">All Types</option>
                <option value="error">Errors</option>
                <option value="behavior">Behavior</option>
                <option value="environment">Environment</option>
                <option value="ad-event">Ad Events</option>
                <option value="legacy-log">Legacy Logs</option>
            </select>
        </div>
    </div>
    
    <div class="container">
        <div id="logContainer">
            <div class="loading">Loading logs...</div>
        </div>
    </div>
    
    <button id="scrollIndicator" class="scroll-indicator" onclick="scrollToBottom()" title="Scroll to latest logs">
        ⬇️
    </button>

    <script>
        let logs = [];
        let filteredLogs = [];
        let autoRefresh = false;
        let refreshInterval;
        let lastLogCount = 0;

        function loadLogs() {
            const date = document.getElementById('dateInput').value;
            const container = document.getElementById('logContainer');
            
            fetch('/logs/' + date)
                .then(response => {
                    if (!response.ok) {
                        throw new Error('No logs found for this date');
                    }
                    return response.json();
                })
                .then(data => {
                    const previousLogCount = logs.length;
                    logs = data;
                    filterLogs();
                    updateStats();
                    
                    // Always scroll to bottom after loading logs
                    // Use a longer delay for initial load to ensure rendering is complete
                    const delay = previousLogCount === 0 ? 200 : 100;
                    setTimeout(() => {
                        window.scrollTo({
                            top: document.body.scrollHeight,
                            behavior: previousLogCount === 0 ? 'auto' : 'smooth'
                        });
                    }, delay);
                    
                    lastLogCount = data.length;
                })
                .catch(error => {
                    container.innerHTML = '<div class="error-message">Error: ' + error.message + '</div>';
                });
        }

        function filterLogs() {
            const searchTerm = document.getElementById('searchInput').value.toLowerCase();
            const typeFilter = document.getElementById('typeFilter').value;
            
            filteredLogs = logs.filter(log => {
                const matchesSearch = searchTerm === '' || 
                    JSON.stringify(log).toLowerCase().includes(searchTerm);
                const matchesType = typeFilter === '' || log.type === typeFilter;
                
                return matchesSearch && matchesType;
            });
            
            renderLogs();
        }
        
        function scrollToBottom() {
            window.scrollTo({
                top: document.body.scrollHeight,
                behavior: 'smooth'
            });
        }

        function renderLogs() {
            const container = document.getElementById('logContainer');
            
            if (filteredLogs.length === 0) {
                container.innerHTML = '<div class="no-logs">No logs found</div>';
                return;
            }
            
            // Sort logs by timestamp to ensure latest are at the bottom
            const sortedLogs = [...filteredLogs].sort((a, b) => 
                new Date(a.timestamp) - new Date(b.timestamp)
            );
            
            const html = sortedLogs.map(log => {
                const timestamp = new Date(log.timestamp).toLocaleString();
                const logClass = log.type ? log.type.replace('-', '') : 'unknown';
                
                return \`
                    <div class="log-entry \${logClass}">
                        <div>
                            <span class="timestamp">\${timestamp}</span>
                            <span class="log-type \${log.type}">\${log.type || 'unknown'}</span>
                            <strong>IP:</strong> \${log.ip || 'unknown'}
                            <strong>UA:</strong> \${(log.userAgent || '').substring(0, 50)}...
                        </div>
                        <div class="log-content">
                            <div class="json-data">\${JSON.stringify(log.data, null, 2)}</div>
                        </div>
                    </div>
                \`;
            }).join('');
            
            container.innerHTML = html;
            
            // Scroll to bottom to show latest logs
            setTimeout(() => {
                window.scrollTo({
                    top: document.body.scrollHeight,
                    behavior: 'smooth'
                });
            }, 100);
        }

        function updateStats() {
            document.getElementById('totalCount').textContent = logs.length;
            document.getElementById('errorCount').textContent = 
                logs.filter(log => log.type === 'error').length;
            document.getElementById('behaviorCount').textContent = 
                logs.filter(log => log.type === 'behavior').length;
            document.getElementById('lastUpdate').textContent = 
                new Date().toLocaleTimeString();
        }

        function toggleAutoRefresh() {
            const btn = document.getElementById('autoRefreshBtn');
            
            if (autoRefresh) {
                autoRefresh = false;
                clearInterval(refreshInterval);
                btn.textContent = 'Auto Refresh: OFF';
                btn.classList.remove('active');
            } else {
                autoRefresh = true;
                refreshInterval = setInterval(loadLogs, 3000); // Refresh every 3 seconds
                btn.textContent = 'Auto Refresh: ON';
                btn.classList.add('active');
            }
        }

        function clearLogs() {
            logs = [];
            filteredLogs = [];
            renderLogs();
            updateStats();
        }

        function exportLogs() {
            const dataStr = JSON.stringify(logs, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'ad-logs-' + document.getElementById('dateInput').value + '.json';
            link.click();
        }

        // Handle scroll indicator visibility
        function handleScrollIndicator() {
            const scrollIndicator = document.getElementById('scrollIndicator');
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;
            
            // Show indicator if not near bottom (within 200px of bottom)
            const nearBottom = scrollTop + windowHeight >= documentHeight - 200;
            
            if (nearBottom) {
                scrollIndicator.classList.remove('visible');
            } else if (logs.length > 0) {
                scrollIndicator.classList.add('visible');
            }
        }
        
        // Add scroll listener
        window.addEventListener('scroll', handleScrollIndicator);
        
        // Initialize
        loadLogs();
        
        // Auto-refresh every 5 seconds when page is visible
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                if (autoRefresh) {
                    clearInterval(refreshInterval);
                }
            } else {
                if (autoRefresh) {
                    refreshInterval = setInterval(loadLogs, 3000);
                }
            }
        });
    </script>
</body>
</html>`;
    
    res.send(html);
});

app.listen(port, () => {
    console.log(`🚀 Ad Logging Service listening on port ${port}`);
    console.log(`📊 Logs will be saved to: ${logsDir}`);
    console.log(`🔗 Test page: http://localhost:${port}/tag`);
    console.log(`📜 Logging script: http://localhost:${port}/logging-script.js`);
    console.log(`👀 Log viewer: http://localhost:${port}/viewer`);
})

