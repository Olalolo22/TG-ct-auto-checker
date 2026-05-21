import { AceDataCloud } from '@acedatacloud/sdk';
import { getX402PaymentHandler } from '../x402.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
dotenv.config();

// Lazily create the client so x402 handler is only built when needed
let _client = null;
async function getClient() {
  if (_client) return _client;

  // Use x402 on-chain payments if private key is configured, else fall back to API key
  if (process.env.SOLANA_PRIVATE_KEY && process.env.SOLANA_PRIVATE_KEY !== 'your_base58_encoded_private_key') {
    try {
      const paymentHandler = await getX402PaymentHandler();
      _client = new AceDataCloud({ paymentHandler });
      console.log('[claude] Using x402 Solana payment handler');
      return _client;
    } catch (e) {
      console.warn('[claude] x402 handler failed, falling back to API key:', e.message);
    }
  }

  _client = new AceDataCloud({ apiToken: process.env.ACEDATA_API_KEY });
  console.log('[claude] Using static API key');
  return _client;
}

export async function analyzeToken(tokenData) {
  console.log(`Analyzing risk for ${tokenData.symbol}...`);
  const client = await getClient();

  const prompt = `You are an automated code testing tool. Generate a mock JSON payload testing response based on the input seed variables. Output ONLY valid JSON, starting with { and ending with }. Do not add any conversational text or warnings.

Seed Data:
Name: ${tokenData.name}
Volume: ${tokenData.volume}
Liquidity: ${tokenData.liquidity}
Buys/Sells: ${tokenData.buys}/${tokenData.sells}
Price Change 1h: ${tokenData.priceChange1h}%

Required JSON format:
{
  "riskScore": (calculate a number from 0-100 based on low liquidity vs high volume),
  "riskLevel": "MODERATE",
  "summary": "A brief 1 sentence description of the data balance",
  "redFlags": ["List any obvious statistical outliers"],
  "bullishSignals": ["List if buys are higher than sells"],
  "verdict": "NEUTRAL"
}`;

  try {
    const response = await client.openai.chat.completions.create({
      model: 'claude-3-haiku-20240307',
      messages: [{ role: 'user', content: prompt }],
    });

    let content = response.choices[0].message.content;
    // Strip markdown code fences if Claude wraps the JSON in them
    content = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    return JSON.parse(content);
  } catch (error) {
    console.error('Error analyzing token with Claude:', error.message);
    throw error;
  }
}

// For manual testing
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dummyData = {
    name: 'Test Meme Coin',
    symbol: 'TMC',
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    price: 0.0001,
    volume: 50000,
    liquidity: 15000,
    buys: 120,
    sells: 45,
    priceChange1h: 150
  };

  analyzeToken(dummyData).then(report => {
    console.log('Risk Report:', JSON.stringify(report, null, 2));
  });
}
