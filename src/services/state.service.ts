import fs from 'fs';
import path from 'path';
import { MonitorState } from '../types';

export class StateService {
  private stateFile: string;
  private state: MonitorState;

  constructor(stateFile: string) {
    this.stateFile = stateFile;
    this.state = this.loadState();
  }

  /**
   * Load state from JSON file or create default state
   */
  private loadState(): MonitorState {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.stateFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Load existing state
      if (fs.existsSync(this.stateFile)) {
        const data = fs.readFileSync(this.stateFile, 'utf-8');
        const state = JSON.parse(data) as MonitorState;
        console.log(`[State] Loaded existing state from ${this.stateFile}`);
        return state;
      }
    } catch (error) {
      console.error(`[State] Failed to load state:`, error instanceof Error ? error.message : error);
    }

    // Return default state
    console.log(`[State] Creating new state`);
    return this.getDefaultState();
  }

  /**
   * Get default state
   */
  private getDefaultState(): MonitorState {
    return {
      lastCandleOpenTime: 0,
      alertedThisCandle: false,
      lastAlertTime: 0,
      lastPrice: 0
    };
  }

  /**
   * Save state to JSON file (atomic write)
   */
  private saveState(): void {
    try {
      const dir = path.dirname(this.stateFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Atomic write: write to temp file, then rename
      const tempFile = `${this.stateFile}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(this.state, null, 2), 'utf-8');
      fs.renameSync(tempFile, this.stateFile);

      console.log(`[State] State saved successfully`);
    } catch (error) {
      console.error(`[State] Failed to save state:`, error instanceof Error ? error.message : error);
      throw error;
    }
  }

  /**
   * Get current state
   */
  getState(): MonitorState {
    return { ...this.state };
  }

  /**
   * Update candle tracking
   */
  updateCandle(candleOpenTime: number): void {
    if (this.state.lastCandleOpenTime !== candleOpenTime) {
      try {
        const candleDate = new Date(candleOpenTime).toISOString();
        console.log(`[State] New H1 candle detected: ${candleDate}`);
      } catch (e) {
        console.log(`[State] New H1 candle detected at timestamp: ${candleOpenTime}`);
      }
      this.state.lastCandleOpenTime = candleOpenTime;
      this.state.alertedThisCandle = false;
      this.saveState();
    }
  }

  /**
   * Mark alert sent for current candle
   */
  markAlertSent(price: number): void {
    this.state.alertedThisCandle = true;
    this.state.lastAlertTime = Date.now();
    this.state.lastPrice = price;
    this.saveState();
  }

  /**
   * Update last price
   */
  updateLastPrice(price: number): void {
    this.state.lastPrice = price;
    this.saveState();
  }

  /**
   * Check if alert was already sent for current candle
   */
  hasAlertedThisCandle(): boolean {
    return this.state.alertedThisCandle;
  }

  /**
   * Check if enough time passed since last alert (rate limiting)
   */
  canSendAlert(cooldownMs: number = 60000): boolean {
    if (this.state.lastAlertTime === 0) return true;
    const timeSinceLastAlert = Date.now() - this.state.lastAlertTime;
    return timeSinceLastAlert >= cooldownMs;
  }

  /**
   * Reset state (for testing/debugging)
   */
  reset(): void {
    this.state = this.getDefaultState();
    this.saveState();
    console.log(`[State] State reset to default`);
  }
}
