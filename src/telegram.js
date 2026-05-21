import TelegramBot from 'node-telegram-bot-api';
import dotenv from 'dotenv';
dotenv.config();

const token = process.env.TELEGRAM_BOT_TOKEN || 'dummy_token';
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID;

// Single bot instance
export const bot = new TelegramBot(token, { polling: false });

export async function broadcast({ tokenData, riskReport, imageUrl, audioPath }) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.log('[DRY RUN] Would broadcast to Telegram, but no token provided.');
    return;
  }

  const emoji = {
    'SAFE': '✅',
    'MODERATE': '⚠️',
    'HIGH RISK': '🔴',
    'LIKELY RUG': '☠️',
  }[riskReport.riskLevel] || '❓';

  const message = `
${emoji} *${tokenData.name} (${tokenData.symbol})*

🎯 *Risk Level:* ${riskReport.riskLevel}
📊 *Risk Score:* ${riskReport.riskScore}/100
💧 *Liquidity:* $${Number(tokenData.liquidity).toLocaleString()}
📈 *1h Change:* ${tokenData.priceChange1h}%
🔁 *Buys/Sells:* ${tokenData.buys}/${tokenData.sells}

📋 *Analysis:* ${riskReport.summary}

${riskReport.redFlags?.length ? '🚩 *Red Flags:*\n' + riskReport.redFlags.map(f => `• ${f}`).join('\n') : ''}

🏷️ Contract: \`${tokenData.address}\`
🔗 [View on DexScreener](https://dexscreener.com/solana/${tokenData.address})

⚡ Powered by SolanaGuard × AceData Cloud × SAP
`.trim();

  try {
    console.log(`Broadcasting ${tokenData.symbol} to Telegram channel ${CHANNEL_ID}...`);
    
    // Send image (trading card) with caption
    if (imageUrl) {
      await bot.sendPhoto(CHANNEL_ID, imageUrl, { caption: message, parse_mode: 'Markdown' });
    } else {
      await bot.sendMessage(CHANNEL_ID, message, { parse_mode: 'Markdown' });
    }

    // Send audio alert — voice message if MP3, text doc if fallback
    if (audioPath) {
      const isAudio = audioPath.endsWith('.mp3');
      if (isAudio) {
        await bot.sendVoice(CHANNEL_ID, audioPath, {
          caption: `🔊 SolanaGuard Voice Alert — ${tokenData.symbol}`,
        });
      } else {
        await bot.sendDocument(CHANNEL_ID, audioPath, {
          caption: `📄 ${tokenData.symbol} Alert Script`,
        });
      }
    }
  } catch (err) {
    console.error('Error broadcasting to Telegram:', err.response?.body?.description || err.message);
  }
}

/**
 * Initialize interactive Telegram command listeners.
 * Users can interactively trigger scans by sending /scan <address> to the bot.
 */
export function initTelegramBot() {
  if (!process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN === 'dummy_token') {
    console.log('[Telegram] Skipping command listener: no bot token set.');
    return;
  }

  console.log('[Telegram] Starting command listener...');
  
  // Start polling for incoming messages
  bot.startPolling();

  // Listen for "/scan <mint_address>"
  bot.onText(/\/scan\s+(.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const tokenAddress = match[1].trim();

    console.log(`[Telegram] Interactive scan requested by chat ${chatId} for token: ${tokenAddress}`);
    await bot.sendMessage(chatId, `🔍 Fetching DexScreener info for \`${tokenAddress}\`...`, { parse_mode: 'Markdown' });

    try {
      const { getTokenByAddress } = await import('./scanner.js');
      const pair = await getTokenByAddress(tokenAddress);

      if (!pair) {
        await bot.sendMessage(chatId, `❌ Could not find pair data for token address \`${tokenAddress}\` on DexScreener. Make sure it is a valid Solana token address.`, { parse_mode: 'Markdown' });
        return;
      }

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

      await bot.sendMessage(chatId, `🔄 Running on-chain AI analysis & generating voice alert for ${tokenData.symbol} (paying via x402)...`);

      // Dynamic imports to keep dependencies lazy
      const { analyzeToken } = await import('./apis/claude.js');
      const { generateTradingCard } = await import('./apis/flux.js');
      const { generateAudioAlert } = await import('./apis/tts.js');
      const { querySentinel } = await import('./sap.js');
      const { log } = await import('./logger.js');

      // 1. Tool discovery (Synapse Sentinel)
      const sentinelResult = await querySentinel();

      // 2. Claude analysis (AceData #1)
      const riskReport = await analyzeToken(tokenData);

      // 3. Flux card generation (AceData #2)
      const imageUrl = await generateTradingCard(tokenData, riskReport);

      // 4. Fish Audio TTS alert (AceData #3)
      const voiceResult = await generateAudioAlert(tokenData, riskReport);

      // Format report message
      const emoji = {
        'SAFE': '✅',
        'MODERATE': '⚠️',
        'HIGH RISK': '🔴',
        'LIKELY RUG': '☠️',
      }[riskReport.riskLevel] || '❓';

      const reportMessage = `
${emoji} *${tokenData.name} (${tokenData.symbol})*

🎯 *Risk Level:* ${riskReport.riskLevel}
📊 *Risk Score:* ${riskReport.riskScore}/100
💧 *Liquidity:* $${Number(tokenData.liquidity).toLocaleString()}
📈 *1h Change:* ${tokenData.priceChange1h}%
🔁 *Buys/Sells:* ${tokenData.buys}/${tokenData.sells}

📋 *Analysis:* ${riskReport.summary}

${riskReport.redFlags?.length ? '🚩 *Red Flags:*\n' + riskReport.redFlags.map(f => `• ${f}`).join('\n') : ''}

🏷️ Contract: \`${tokenData.address}\`
🔗 [View on DexScreener](https://dexscreener.com/solana/${tokenData.address})

⚡ Discovered tool via Sentinel: \`${sentinelResult.selectedTool}\`
⚡ Powered by SolanaGuard × AceData Cloud × SAP
`.trim();

      // Send photo response with caption
      if (imageUrl) {
        await bot.sendPhoto(chatId, imageUrl, { caption: reportMessage, parse_mode: 'Markdown' });
      } else {
        await bot.sendMessage(chatId, reportMessage, { parse_mode: 'Markdown' });
      }

      // Send the voice file
      if (voiceResult.path) {
        const isAudio = voiceResult.path.endsWith('.mp3');
        if (isAudio) {
          await bot.sendVoice(chatId, voiceResult.path, {
            caption: `🔊 SolanaGuard Voice Alert — ${tokenData.symbol}`,
          });
        } else {
          await bot.sendDocument(chatId, voiceResult.path, {
            caption: `📄 ${tokenData.symbol} Alert Script`,
          });
        }
      }

      // Log the interactive execution
      await log({
        tokenData,
        riskReport,
        imageUrl,
        translationData: voiceResult,
        sentinelDiscovery: sentinelResult,
        timestamp: new Date().toISOString(),
        triggeredBy: `User command in chat ${chatId}`
      });

    } catch (error) {
      console.error(`[Telegram] Interactive scan error:`, error.message);
      await bot.sendMessage(chatId, `❌ Analysis failed: ${error.message}`);
    }
  });

  // Listen for "/start"
  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, `👋 *Welcome to SolanaGuard!*

I am an autonomous token intelligence agent.
Send me a Solana token contract address using the command:
\`/scan <token_address>\`

I will query DexScreener, perform AI risk analysis, generate a visual trading card, and synthesize a voice alert for you in real-time.`, { parse_mode: 'Markdown' });
  });
}
