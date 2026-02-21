
import fs from 'fs';
import path from 'path';

const LOG_FILE = path.join(process.cwd(), 'prompt-feedback-log.json');

export interface FeedbackEntry {
  timestamp: string;
  content_hash: string; // hash of input content
  master_prompt: string;
  image_type: string;
  platform: string;
  rating: number; // 1-5
  notes?: string;
}

export async function logFeedback(entry: FeedbackEntry) {
  let logs: FeedbackEntry[] = [];
  if (fs.existsSync(LOG_FILE)) {
    try {
      logs = JSON.parse(fs.readFileSync(LOG_FILE, 'utf-8'));
    } catch (e) {
      // ignore corrupted file
    }
  }
  logs.push(entry);
  fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
}
