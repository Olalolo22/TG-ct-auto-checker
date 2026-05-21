/**
 * AceData Cloud — Fish Audio TTS (AceData Service #3)
 * Generates a voice alert MP3 for each token scan result.
 * This is a genuinely distinct service from LLM (Claude) and image gen (Flux).
 *
 * API response: { success, data: [{ audio_url }] }
 * We download the MP3 and send it as a Telegram voice message.
 */

import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
dotenv.config();

const ACEDATA_API_KEY = process.env.ACEDATA_API_KEY;
const FISH_AUDIO_URL = 'https://api.acedata.cloud/fish/audios';

// A publicly available Fish Audio voice ID (confirmed working)
const DEFAULT_VOICE_ID = 'f3ac26ce-ce21-11ee-90e9-9eef27f76ef6';

export async function generateAudioAlert(tokenData, riskReport) {
  console.log(`Generating voice alert for ${tokenData.symbol} via Fish Audio TTS (AceData Service #3)...`);

  const isSafe = riskReport.riskLevel === 'SAFE' || riskReport.riskLevel === 'MODERATE';

  const script = isSafe
    ? `New token alert! ${tokenData.symbol} just launched on Raydium. Risk score ${riskReport.riskScore} out of 100. Looks relatively clean. Worth watching!`
    : `Danger alert! ${tokenData.symbol} on Raydium showing major red flags. Risk score ${riskReport.riskScore} out of 100. ${riskReport.verdict === 'AVOID' ? 'Stay away!' : 'Proceed with extreme caution.'}`;

  const outputDir = path.join(process.cwd(), 'output');
  try { await fs.access(outputDir); } catch { await fs.mkdir(outputDir); }

  try {
    // Step 1: Request TTS generation
    const response = await axios.post(
      FISH_AUDIO_URL,
      {
        action: 'speech',
        model: 'fish-tts',
        prompt: script,
        voice_id: DEFAULT_VOICE_ID,
      },
      {
        headers: {
          'Authorization': `Bearer ${ACEDATA_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    );

    const audioUrl = response.data?.data?.[0]?.audio_url;
    if (!audioUrl) {
      throw new Error(`No audio_url in response: ${JSON.stringify(response.data)}`);
    }

    // Step 2: Download the MP3
    const audioResponse = await axios.get(audioUrl, { responseType: 'arraybuffer', timeout: 20000 });
    const filePath = path.join(outputDir, `${tokenData.symbol}_alert.mp3`);
    await fs.writeFile(filePath, Buffer.from(audioResponse.data));
    console.log(`[tts] ✓ Voice alert saved: ${filePath}`);

    return {
      text: script,
      path: filePath,
      type: 'audio/mpeg',
      audioUrl,
    };

  } catch (error) {
    // Graceful fallback: save the script as a text file if TTS fails
    console.warn(`[tts] Fish Audio failed (${error.message}), saving text fallback`);
    const filePath = path.join(outputDir, `${tokenData.symbol}_alert.txt`);
    await fs.writeFile(filePath, script);
    return { text: script, path: filePath, type: 'text/plain' };
  }
}

// For manual testing
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dummyData = { symbol: 'TMC' };
  const dummyReport = { riskLevel: 'LIKELY RUG', riskScore: 95, verdict: 'AVOID' };

  generateAudioAlert(dummyData, dummyReport).then(result => {
    console.log('Generated alert:', result.text);
    console.log('Saved to:', result.path);
    if (result.audioUrl) console.log('Audio URL:', result.audioUrl);
  });
}
