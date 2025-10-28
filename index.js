const express = require('express')
const fs = require('fs');
const app = express()
const cors = require('cors');
const path = require('path');

// Load environment variables from .env file if it exists
try {
    require('dotenv').config();
} catch (e) {
    // dotenv not installed, use system env vars only
}

const port = process.env.PORT || 5500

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

// Serve the logging script with dynamic tunnel URL
app.get('/logging-script.js', (req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    
    // Read the original script file
    fs.readFile(path.join(__dirname, 'logging-script.js'), 'utf8', (err, data) => {
        if (err) {
            res.status(500).send('Error loading logging script');
            return;
        }
        
        // Get tunnel URL from environment variable or use default
        const tunnelURL = process.env.TUNNEL_URL || 'http://localhost:' + port;
        
        // Replace the placeholder with the actual tunnel URL
        const modifiedScript = data.replace(
            '__TUNNEL_URL_PLACEHOLDER__',
            tunnelURL
        );
        
        res.send(modifiedScript);
    });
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
    res.sendFile(path.join(__dirname, 'viewer.html'));
});

app.listen(port, () => {
    const tunnelURL = process.env.TUNNEL_URL;
    
    console.log(`🚀 Ad Logging Service listening on port ${port}`);
    console.log(`📊 Logs will be saved to: ${logsDir}`);
    console.log('');
    
    if (tunnelURL) {
        console.log(`✅ TUNNEL_URL is configured:`);
        console.log(`🌐 External URL: ${tunnelURL}`);
        console.log(`📜 Logging script URL: ${tunnelURL}/logging-script.js`);
        console.log(`� Log viewer URL: ${tunnelURL}/viewer`);
    } else {
        console.log(`⚠️  TUNNEL_URL not set - using localhost only:`);
        console.log(`🌐 Local URL: http://localhost:${port}`);
        console.log(`📜 Logging script: http://localhost:${port}/logging-script.js`);
        console.log(`👀 Log viewer: http://localhost:${port}/viewer`);
    }
    
    console.log('');
    console.log(`🔗 Test page (local): http://localhost:${port}/tag`);
    console.log('');
    
    if (!tunnelURL) {
        console.log('💡 To enable external access, set TUNNEL_URL environment variable:');
        console.log('   export TUNNEL_URL=https://your-domain.loclx.io');
        console.log('   npm start');
        console.log('');
        console.log('🚀 Quick setup with tunnel services:');
        console.log('   loclx: loclx tunnel http --to localhost:' + port);
        console.log('   ngrok: ngrok http ' + port);
        console.log('   localtunnel: npx localtunnel --port ' + port);
    }
})

