# Ad Logging Service 📊

A comprehensive logging service designed to track HTML5 ad creative behavior and environment data when trafficked to mobile apps. This service captures user interactions, device information, errors, and performance metrics from ad creatives.

## 📋 Prerequisites

- Node.js 14.0.0 or higher
- npm or yarn package manager
- A tunnel service (like ngrok, localtunnel, or loclx.io) for exposing localhost

## 🛠️ Installation

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the service**
   ```bash
   npm start
   ```

The service will start on port 5500 (or the port specified in the `PORT` environment variable).

## 🌐 Setting Up Tunnel Access

Since ad creatives run in external environments, you need to expose your localhost through a tunnel:

### Method 1: Environment Variable (Recommended)

Set the `TUNNEL_URL` environment variable before starting the service:

```bash
# Set tunnel URL and start service
export TUNNEL_URL=https://your-tunnel-domain.loclx.io
npm start
```

Or create a `.env` file:
```bash
# Copy the example file
cp .env.example .env

# Edit .env and set your tunnel URL
TUNNEL_URL=https://your-tunnel-domain.loclx.io
PORT=5500
```

### Method 2: Available Tunnel Services

#### Using loclx.io
```bash
# Install and create tunnel
npm install -g loclx
loclx tunnel http --to localhost:5500

# Then set the URL provided by loclx
export TUNNEL_URL=https://abc123.eu.loclx.io
npm start
```

#### Using ngrok
```bash
# Create tunnel
ngrok http 5500

# Then set the URL provided by ngrok
export TUNNEL_URL=https://abc123.ngrok.io
npm start
```

#### Using localtunnel
```bash
# Create tunnel
npx localtunnel --port 5500

# Then set the URL provided
export TUNNEL_URL=https://abc123.localtunnel.me
npm start
```

The logging script will automatically use the `TUNNEL_URL` environment variable. No manual editing required!

## 📚 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Legacy logging endpoint (query param `foo`) |
| `/log` | POST | General purpose logging |
| `/env` | POST | Environment information logging |
| `/behavior` | POST | User behavior tracking |
| `/error` | POST | Error logging |
| `/tag` | GET | Test page with sample ad |
| `/logging-script.js` | GET | Client-side logging script |
| `/health` | GET | Health check endpoint |
| `/logs/:date?` | GET | Retrieve logs for specific date |

## 🔧 Usage

### 1. Basic Setup

### Alternative: Inline Script Loading with Callback

```javascript
// Dynamically load the logging script
(function() {
    const script = document.createElement('script');
    script.src = 'https://your-tunnel-domain.loclx.io/logging-script.js';
    script.onload = function() {
        // Script loaded - AdLogger is now available
        console.log('Ad logging initialized');
        
        // Optional: Log custom events after script loads
        if (window.AdLogger) {
            AdLogger.log('info', 'Ad interaction started');
            
            // Log custom behavior
            AdLogger.logBehavior('video-play', { duration: 30 });
        }
    };
    script.onerror = function() {
        console.warn('Failed to load ad logging script');
    };
    document.head.appendChild(script);
})();

// Handle custom errors (available immediately)
function handleAdError(error, context) {
    try {
        if (window.AdLogger) {
            AdLogger.logError(error, context);
        } else {
            // Fallback if script hasn't loaded yet
            console.error('Ad Error:', error, context);
        }
    } catch (e) {
        console.error('Logging error:', e);
    }
}
```

### 3. Custom Logging

You can send custom data in multiple ways:

#### Option A: Using AdLogger (Recommended)
```javascript
// Wait for AdLogger to be available, then use it
function safeLog(callback) {
    if (window.AdLogger) {
        callback();
    } else {
        // Retry after a short delay
        setTimeout(() => safeLog(callback), 100);
    }
}

// Usage examples
safeLog(() => {
    // Custom environment data
    AdLogger.send('/env', {
        customField: 'customValue',
        adId: 'your-ad-id',
        campaignId: 'your-campaign-id'
    });
    
    // Custom behavior tracking
    AdLogger.logBehavior('custom-interaction', {
        buttonId: 'cta-button',
        timing: Date.now(),
        userAction: 'hover-then-click'
    });
    
    // Custom error logging
    AdLogger.logError(new Error('Custom error'), {
        context: 'video-playback',
        adId: 'your-ad-id'
    });
});
```

#### Option B: Direct API calls (Fallback)
```javascript
// Direct fetch calls if AdLogger is not available
function sendToLogger(endpoint, data) {
    fetch('https://your-tunnel-domain.loclx.io' + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    }).catch(error => {
        console.warn('Failed to send log data:', error);
    });
}

// Usage
sendToLogger('/env', {
    customField: 'customValue',
    adId: 'your-ad-id',
    campaignId: 'your-campaign-id'
});

sendToLogger('/behavior', {
    event: 'custom-interaction',
    details: { buttonId: 'cta-button', timing: Date.now() }
});
```


## 📊 Log Data Structure

### Environment Log Entry
```json
{
  "timestamp": "2023-10-28T10:30:00.000Z",
  "type": "environment",
  "data": {
    "userAgent": "Mozilla/5.0...",
    "platform": "MacIntel",
    "screen": { "width": 1920, "height": 1080 },
    "deviceType": "desktop",
    "connection": { "effectiveType": "4g" }
  },
  "userAgent": "Mozilla/5.0...",
  "ip": "192.168.1.100",
  "referer": "https://example.com"
}
```

### Behavior Log Entry
```json
{
  "timestamp": "2023-10-28T10:31:15.000Z",
  "type": "behavior",
  "data": {
    "event": "click",
    "details": { "x": 150, "y": 200, "target": "BUTTON" },
    "context": { "url": "https://example.com" }
  }
}
```

## 🔍 Monitoring and Analytics

### View Today's Logs
```bash
npm run logs:today
```

### Access Logs via API
```bash
# Get today's logs
curl https://your-tunnel-domain.loclx.io/logs

# Get specific date logs
curl https://your-tunnel-domain.loclx.io/logs/2023-10-28

# Health check
curl https://your-tunnel-domain.loclx.io/health
```