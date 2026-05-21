import fs from 'fs/promises';
import path from 'path';

export async function log(data) {
  const outputDir = path.join(process.cwd(), 'output');
  try {
    await fs.access(outputDir);
  } catch {
    await fs.mkdir(outputDir);
  }
  
  const logFile = path.join(outputDir, 'runs.jsonl');
  const logLine = JSON.stringify(data) + '\n';
  
  await fs.appendFile(logFile, logLine);
}
