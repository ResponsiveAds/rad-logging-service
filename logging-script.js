/**
 * Ad Creative Logging Script
 * This script should be embedded in HTML5 ad creatives to track behavior and environment
 */

(function() {
    'use strict';
    
    // Configuration - This URL will be automatically replaced by the server with TUNNEL_URL env var
    const LOGGING_SERVER = '__TUNNEL_URL_PLACEHOLDER__';
    
    // Logging utility
    const AdLogger = {
        
        // Send data to logging server
        send: function(endpoint, data) {
            try {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', LOGGING_SERVER + endpoint, true);
                xhr.setRequestHeader('Content-Type', 'application/json');
                xhr.send(JSON.stringify(data));
            } catch (error) {
                console.error('AdLogger: Failed to send data', error);
            }
        },
        
        // Log general events
        log: function(type, message, data = {}) {
            this.send('/log', {
                type: type,
                message: message,
                data: data,
                context: this.getContext()
            });
        },
        
        // Log environment information
        logEnvironment: function() {
            const envData = {
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                languages: navigator.languages,
                cookieEnabled: navigator.cookieEnabled,
                onLine: navigator.onLine,
                screen: {
                    width: screen.width,
                    height: screen.height,
                    availWidth: screen.availWidth,
                    availHeight: screen.availHeight,
                    colorDepth: screen.colorDepth,
                    pixelDepth: screen.pixelDepth
                },
                viewport: {
                    width: window.innerWidth,
                    height: window.innerHeight
                },
                url: window.location.href,
                referrer: document.referrer,
                timestamp: new Date().toISOString()
            };
            
            // Add device type detection
            envData.deviceType = this.getDeviceType();
            
            // Add connection info if available
            if (navigator.connection) {
                envData.connection = {
                    type: navigator.connection.type,
                    effectiveType: navigator.connection.effectiveType,
                    downlink: navigator.connection.downlink,
                    rtt: navigator.connection.rtt
                };
            }
            
            this.send('/env', envData);
        },
        
        // Log user behavior
        logBehavior: function(event, details = {}) {
            this.send('/behavior', {
                event: event,
                details: details,
                timestamp: new Date().toISOString(),
                context: this.getContext()
            });
        },
        
        // Log errors
        logError: function(error, context = {}) {
            this.send('/error', {
                message: error.message,
                stack: error.stack,
                filename: error.filename,
                lineno: error.lineno,
                colno: error.colno,
                context: context,
                timestamp: new Date().toISOString()
            });
        },
        
        // Get current context
        getContext: function() {
            return {
                url: window.location.href,
                timestamp: new Date().toISOString(),
                viewport: {
                    width: window.innerWidth,
                    height: window.innerHeight
                }
            };
        },
        
        // Detect device type
        getDeviceType: function() {
            const ua = navigator.userAgent;
            if (/tablet|ipad|playbook|silk/i.test(ua)) {
                return 'tablet';
            } else if (/mobile|iphone|ipod|android|blackberry|opera|mini|windows\sce|palm|smartphone|iemobile/i.test(ua)) {
                return 'mobile';
            }
            return 'desktop';
        },
        
        // Initialize tracking
        init: function() {
            // Log environment immediately
            this.logEnvironment();
            
            // Track page visibility changes
            document.addEventListener('visibilitychange', () => {
                this.logBehavior('visibility-change', { 
                    hidden: document.hidden 
                });
            });
            
            // Track page focus/blur
            window.addEventListener('focus', () => {
                this.logBehavior('page-focus');
            });
            
            window.addEventListener('blur', () => {
                this.logBehavior('page-blur');
            });
            
            // Track orientation changes
            window.addEventListener('orientationchange', () => {
                setTimeout(() => {
                    this.logBehavior('orientation-change', {
                        orientation: window.orientation,
                        viewport: {
                            width: window.innerWidth,
                            height: window.innerHeight
                        }
                    });
                }, 100);
            });
            
            // Track clicks on the ad
            document.addEventListener('click', (e) => {
                this.logBehavior('click', {
                    x: e.clientX,
                    y: e.clientY,
                    target: e.target.tagName,
                    targetId: e.target.id,
                    targetClass: e.target.className
                });
            });
            
            // Track touch events for mobile
            document.addEventListener('touchstart', (e) => {
                this.logBehavior('touch-start', {
                    touches: e.touches.length,
                    x: e.touches[0] ? e.touches[0].clientX : null,
                    y: e.touches[0] ? e.touches[0].clientY : null
                });
            });
            
            // Log when ad creative loads
            this.log('info', 'Ad creative loaded');
        }
    };
    
    // Override console methods to capture logs
    const originalConsole = window.console;
    window.console = {
        log: function() {
            originalConsole.log.apply(originalConsole, arguments);
            AdLogger.log('console-log', Array.from(arguments).join(' '));
        },
        error: function() {
            originalConsole.error.apply(originalConsole, arguments);
            AdLogger.log('console-error', Array.from(arguments).join(' '));
        },
        warn: function() {
            originalConsole.warn.apply(originalConsole, arguments);
            AdLogger.log('console-warn', Array.from(arguments).join(' '));
        },
        info: function() {
            originalConsole.info.apply(originalConsole, arguments);
            AdLogger.log('console-info', Array.from(arguments).join(' '));
        }
    };
    
    // Global error handler
    window.addEventListener('error', (e) => {
        AdLogger.logError({
            message: e.message,
            filename: e.filename,
            lineno: e.lineno,
            colno: e.colno,
            stack: e.error ? e.error.stack : null
        });
    });
    
    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (e) => {
        AdLogger.logError({
            message: 'Unhandled Promise Rejection: ' + e.reason,
            stack: e.reason.stack || null
        });
    });
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => AdLogger.init());
    } else {
        AdLogger.init();
    }
    
    // Expose AdLogger globally for manual logging
    window.AdLogger = AdLogger;
    
})();