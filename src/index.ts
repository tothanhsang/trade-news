#!/usr/bin/env node

import { loadConfig } from './config';
import { MonitorService } from './services/monitor.service';

/**
 * Main entry point for Bitcoin Price Monitor
 */
async function main() {
  console.log(`
╔══════════════════════════════════════════════╗
║   Bitcoin H1 Price Monitor with Telegram    ║
║          1% Change Alert System              ║
╚══════════════════════════════════════════════╝
  `);

  try {
    // Load configuration
    console.log(`[Main] Loading configuration...`);
    const config = loadConfig();

    // Create monitor service
    const monitor = new MonitorService(config);

    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log(`\n\n[Main] Received SIGINT, shutting down gracefully...`);
      monitor.stop();
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      console.log(`\n\n[Main] Received SIGTERM, shutting down gracefully...`);
      monitor.stop();
      process.exit(0);
    });

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      console.error(`[Main] Uncaught exception:`, error);
      monitor.stop();
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error(`[Main] Unhandled rejection at:`, promise, 'reason:', reason);
      monitor.stop();
      process.exit(1);
    });

    // Start monitoring
    await monitor.start();

  } catch (error) {
    console.error(`\n❌ Failed to start monitor:`, error instanceof Error ? error.message : error);

    if (error instanceof Error && error.message.includes('Configuration errors')) {
      console.log(`\n💡 Please check your .env file. See .env.example for reference.`);
    }

    process.exit(1);
  }
}

// Run main function
main().catch((error) => {
  console.error(`[Main] Fatal error:`, error);
  process.exit(1);
});
