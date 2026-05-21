/**
 * SolanaGuard — Autonomous Solana Token Intelligence Agent
 * Entry point: registers on SAP mainnet, then runs the cron workflow.
 *
 * Bounty: OOBE Protocol × AceData Cloud Hackathon
 * Category: Ace Data Cloud Usage (x402 Facilitator)
 */

import cron from 'node-cron';
import dotenv from 'dotenv';
import { runWorkflow } from './workflow.js';
import { registerOnSAP, getAgentPublicKey } from './sap.js';
import { initTelegramBot } from './telegram.js';

dotenv.config();

const CRON_SCHEDULE = process.env.CRON_SCHEDULE || '*/15 * * * *';

async function main() {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║       SolanaGuard — Autonomous Agent       ║');
  console.log('║  OOBE Protocol × AceData Cloud Hackathon   ║');
  console.log('╚════════════════════════════════════════════╝');
  console.log(`\nStarting at: ${new Date().toISOString()}`);
  console.log(`Cron schedule: ${CRON_SCHEDULE} (every 15 min)`);

  // Initialize interactive Telegram listener
  initTelegramBot();

  // Show agent wallet
  try {
    const pk = getAgentPublicKey();
    console.log(`\nAgent wallet: ${pk}`);
    console.log(`SAP Explorer: https://explorer.oobeprotocol.ai/agents/${pk}`);
  } catch (e) {
    console.warn(`\nAgent wallet not configured: ${e.message}`);
    console.warn('Set SOLANA_PRIVATE_KEY in .env to enable x402 payments and SAP registration.');
  }

  // Register on SAP mainnet (one-time, idempotent)
  console.log('\n--- SAP Registration ---');
  const sapResult = await registerOnSAP();
  if (sapResult.registered) {
    console.log(`✓ Agent live on SAP mainnet`);
  } else {
    console.warn('⚠ SAP registration skipped:', sapResult.error);
  }

  // Run one cycle immediately on startup
  console.log('\n--- Running Initial Cycle ---');
  await runWorkflow();

  // Schedule recurring autonomous cycles
  console.log(`\n--- Scheduling Autonomous Cycles (${CRON_SCHEDULE}) ---`);
  cron.schedule(CRON_SCHEDULE, async () => {
    try {
      await runWorkflow();
    } catch (err) {
      console.error('[cron] Unhandled workflow error:', err.message);
    }
  });

  console.log('✓ SolanaGuard is running autonomously. Press Ctrl+C to stop.\n');
}

main().catch(err => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
