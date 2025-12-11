// Keep-alive utility to prevent Render starter tier from sleeping
// Optimized specifically for Render's starter tier limitations

const KEEP_ALIVE_INTERVAL = 14 * 60 * 1000; // 14 minutes (before 15-minute timeout)
const BACKEND_URL =
  process.env.BACKEND_URL || "https://os-atlas-backend-689708011722.us-central1.run.app";

export class KeepAliveService {
  private intervalId: NodeJS.Timeout | null = null;
  private isEnabled: boolean;
  private failureCount: number = 0;
  private maxFailures: number = 3;

  constructor() {
    // Enable keep-alive for starter tier deployments
    this.isEnabled = process.env.NODE_ENV === "production";
  }

  start(): void {
    if (!this.isEnabled) {
      console.log("Keep-alive service disabled (not in production)");
      return;
    }

    console.log("Starting keep-alive service for Render starter tier...");

    this.intervalId = setInterval(async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(`${BACKEND_URL}/health`, {
          method: "GET",
          signal: controller.signal,
          headers: {
            "User-Agent": "KeepAlive-Service/1.0",
          },
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          this.failureCount = 0; // Reset failure count on success
          console.log(`✓ Keep-alive ping successful at ${new Date().toISOString()}`);
        } else {
          this.handleFailure(`HTTP ${response.status}`);
        }
      } catch (error) {
        this.handleFailure(error instanceof Error ? error.message : "Unknown error");
      }
    }, KEEP_ALIVE_INTERVAL);

    console.log(
      `Keep-alive service started with ${KEEP_ALIVE_INTERVAL / 1000 / 60} minute intervals`
    );
  }

  private handleFailure(errorMessage: string): void {
    this.failureCount++;
    console.warn(
      `✗ Keep-alive ping failed (${this.failureCount}/${this.maxFailures}): ${errorMessage}`
    );

    if (this.failureCount >= this.maxFailures) {
      console.error("Keep-alive service: Too many failures, stopping service");
      this.stop();
    }
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("Keep-alive service stopped");
    }
  }
}

export const keepAliveService = new KeepAliveService();
