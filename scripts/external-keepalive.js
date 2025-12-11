#!/usr/bin/env node

/**
 * External Keep-Alive Service for Render Starter Tier
 * 
 * This script can be run on any external service (like GitHub Actions, 
 * your local machine, or another free service) to keep your Render 
 * starter tier deployment awake.
 * 
 * Usage:
 * node external-keepalive.js
 * 
 * Or set up as a cron job:
 * 0,14,28,42,56 * * * * /usr/bin/node /path/to/external-keepalive.js
 */

const BACKEND_URL = 'https://os-atlas-backend-689708011722.us-central1.run.app';
const PING_INTERVAL = 14 * 60 * 1000; // 14 minutes
const MAX_RETRIES = 3;

class ExternalKeepAlive {
  constructor() {
    this.retryCount = 0;
  }

  async ping() {
    try {
      console.log(`[${new Date().toISOString()}] Pinging ${BACKEND_URL}/health...`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(`${BACKEND_URL}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'External-KeepAlive/1.0',
          'Accept': 'application/json'
        }
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.text();
        console.log(`✓ Success: ${response.status} - ${data}`);
        this.retryCount = 0;
        return true;
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      this.retryCount++;
      console.error(`✗ Failed (attempt ${this.retryCount}/${MAX_RETRIES}): ${error.message}`);
      
      if (this.retryCount < MAX_RETRIES) {
        console.log(`Retrying in 30 seconds...`);
        await this.sleep(30000);
        return this.ping();
      } else {
        console.error(`Max retries reached. Will try again in next cycle.`);
        this.retryCount = 0;
        return false;
      }
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  start() {
    console.log(`Starting external keep-alive service for ${BACKEND_URL}`);
    console.log(`Ping interval: ${PING_INTERVAL / 1000 / 60} minutes`);
    
    // Initial ping
    this.ping();
    
    // Set up interval
    setInterval(() => {
      this.ping();
    }, PING_INTERVAL);
  }

  // Single ping mode (for cron jobs)
  async singlePing() {
    console.log(`Single ping mode for ${BACKEND_URL}`);
    const success = await this.ping();
    process.exit(success ? 0 : 1);
  }
}

// Check if running as single ping (for cron) or continuous mode
const keepAlive = new ExternalKeepAlive();

if (process.argv.includes('--single')) {
  keepAlive.singlePing();
} else {
  keepAlive.start();
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down external keep-alive service...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down external keep-alive service...');
  process.exit(0);
});
