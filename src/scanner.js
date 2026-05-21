import axios from 'axios';
import { fileURLToPath } from 'url';

const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
const MIN_LIQUIDITY = 1000;

export async function getNewRaydiumPairs() {
  console.log('Fetching latest token profiles from DexScreener...');
  try {
    // We use the token-profiles endpoint to get the absolutely newest tokens
    const response = await axios.get('https://api.dexscreener.com/token-profiles/latest/v1');
    const profiles = response.data || [];
    
    // Now we need to fetch pair data for these new tokens to check liquidity and Dex
    const tokenAddresses = profiles.map(p => p.tokenAddress).slice(0, 30).join(',');
    
    if (!tokenAddresses) return [];

    const pairsResponse = await axios.get(`https://api.dexscreener.com/latest/dex/tokens/${tokenAddresses}`);
    const pairs = pairsResponse.data.pairs || [];

    const now = Date.now();
    
    const validPairs = pairs.filter(pair => {
      return pair.dexId === 'raydium';
    });

    // Deduplicate by baseToken.address
    const uniquePairs = [];
    const seen = new Set();
    for (const pair of validPairs) {
      if (!seen.has(pair.baseToken.address)) {
        seen.add(pair.baseToken.address);
        uniquePairs.push(pair);
      }
    }

    // Limit to 3 to control API costs
    return uniquePairs.slice(0, 3);
  } catch (error) {
    console.error('Error fetching from DexScreener:', error.message);
    return [];
  }
}

export async function getTokenByAddress(address) {
  console.log(`Fetching specific token data for ${address} from DexScreener...`);
  try {
    const response = await axios.get(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
    const pairs = response.data.pairs || [];
    // Prefer Raydium, fall back to first pair
    const targetPair = pairs.find(p => p.dexId === 'raydium') || pairs[0];
    return targetPair || null;
  } catch (error) {
    console.error(`Error fetching token address ${address} from DexScreener:`, error.message);
    return null;
  }
}

// For manual testing
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  getNewRaydiumPairs().then(pairs => {
    console.log(`Found ${pairs.length} new Raydium pairs:`);
    pairs.forEach(p => console.log(`- ${p.baseToken.symbol}: ${p.baseToken.address} (Liq: $${p.liquidity.usd})`));
  });
}
