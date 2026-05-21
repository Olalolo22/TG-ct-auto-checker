import { fileURLToPath } from 'url';
import { getNewRaydiumPairs } from './scanner.js';
import { analyzeToken } from './apis/claude.js';
import { generateTradingCard } from './apis/flux.js';
import { generateAudioAlert } from './apis/tts.js';
import { broadcast } from './telegram.js';
import { log } from './logger.js';
import { querySentinel } from './sap.js';

export async function runWorkflow() {
  console.log(`\n[${new Date().toISOString()}] ========== Starting Workflow Cycle ==========`);

  // Step 0: Query Synapse Sentinel for tool discovery (bounty requirement)
  const sentinelResult = await querySentinel();
  console.log(`[Step 0] Sentinel tool selected: ${sentinelResult.selectedTool}`);

  // Step 1: Scan for new Raydium pairs
  const newPairs = await getNewRaydiumPairs();

  if (newPairs.length === 0) {
    console.log('No new pairs found this cycle.');
    return;
  }

  console.log(`Found ${newPairs.length} new pair(s). Processing...`);

  for (const pair of newPairs) {
    try {
      const tokenData = {
        name: pair.baseToken.name,
        symbol: pair.baseToken.symbol,
        address: pair.baseToken.address,
        price: pair.priceUsd,
        volume: pair.volume?.h24 || 0,
        liquidity: pair.liquidity?.usd || 0,
        buys: pair.txns?.h1?.buys || 0,
        sells: pair.txns?.h1?.sells || 0,
        priceChange1h: pair.priceChange?.h1 || 0,
      };

      console.log(`\n--- Processing ${tokenData.symbol} ---`);

      // Step 2: AI Risk Analysis (AceData Service #1 — Claude via x402)
      const riskReport = await analyzeToken(tokenData);
      console.log(`[API 1] Claude Analysis Complete. Risk: ${riskReport.riskLevel}`);

      // Step 3: Generate Trading Card (AceData Service #2 — Flux via x402)
      const imageUrl = await generateTradingCard(tokenData, riskReport);
      console.log(`[API 2] Flux Image Complete.`);

      // Step 4: Spanish Translation (AceData Service #3 — GPT-4o-mini via x402)
      const translationData = await generateAudioAlert(tokenData, riskReport);
      console.log(`[API 3] Translation Complete.`);

      // Step 5: Broadcast to Telegram
      await broadcast({ tokenData, riskReport, imageUrl, audioPath: translationData.path });

      // Step 6: Log everything (including Sentinel discovery)
      await log({
        tokenData,
        riskReport,
        imageUrl,
        translationData,
        sentinelDiscovery: sentinelResult,
        timestamp: new Date().toISOString()
      });

      console.log(`✓ Cycle Finished for ${tokenData.symbol}`);

    } catch (err) {
      console.error(`✗ Failed for ${pair.baseToken?.symbol}:`, err.message);
      // Continue to next pair — never crash the loop
    }
  }

  console.log(`[${new Date().toISOString()}] ========== Workflow Cycle Complete ==========`);
}

// For manual testing of the full workflow
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runWorkflow().then(() => console.log('\n--- Workflow execution complete. ---'));
}
