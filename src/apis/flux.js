import { AceDataCloud } from '@acedatacloud/sdk';
import { getX402PaymentHandler } from '../x402.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
dotenv.config();

let _client = null;
async function getClient() {
  if (_client) return _client;

  if (process.env.SOLANA_PRIVATE_KEY && process.env.SOLANA_PRIVATE_KEY !== 'your_base58_encoded_private_key') {
    try {
      const paymentHandler = await getX402PaymentHandler();
      _client = new AceDataCloud({ paymentHandler });
      console.log('[flux] Using x402 Solana payment handler');
      return _client;
    } catch (e) {
      console.warn('[flux] x402 handler failed, falling back to API key:', e.message);
    }
  }

  _client = new AceDataCloud({ apiToken: process.env.ACEDATA_API_KEY });
  console.log('[flux] Using static API key');
  return _client;
}

export async function generateTradingCard(tokenData, riskReport) {
  console.log(`Generating trading card for ${tokenData.symbol}...`);
  const client = await getClient();

  const isSafe = riskReport.riskLevel === 'SAFE';

  const prompt = isSafe
    ? `Crypto trading card, green theme, bullish rocket, token name ${tokenData.symbol}, clean modern design, high quality digital art`
    : `Crypto warning card, red theme, danger skull, token name ${tokenData.symbol}, alert design, high quality digital art`;

  try {
    const response = await client.images.generate({
      model: 'nano-banana-pro',
      prompt: prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'url'
    });

    const url = response?.data?.[0]?.image_url || response?.image_url;

    if (!url) {
      console.log('Full Response Object:', JSON.stringify(response, null, 2));
    }

    return url;
  } catch (error) {
    console.error('Error generating image with Flux:', error.message);
    throw error;
  }
}

// For manual testing
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dummyData = { symbol: 'TMC' };
  const dummyReport = { riskLevel: 'HIGH RISK' };

  generateTradingCard(dummyData, dummyReport).then(url => {
    console.log('Generated Image URL:', url);
  });
}
