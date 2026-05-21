# SolanaGuard 🛡️
### Autonomous Solana Token Intelligence & Risk Assessment Agent
Built for the **OOBE Protocol × AceData Cloud Hackathon** (Target Category: *Ace Data Cloud Usage (x402 Facilitator)*).

SolanaGuard is an autonomous on-chain agent that monitors new Solana Raydium launches, uses multiple AI models to analyze potential rug risks, creates a visual rating card, generates a vocal threat warning, and broadcasts everything to Telegram—completely powered by on-chain x402 payments.

---

## ⚡ How It Works (The Core Loop)

The agent runs completely autonomously on a cron schedule without any human intervention:

```mermaid
graph TD
    Trigger[Raydium Pool Launch] --> Discovery[Query Synapse Sentinel Agent]
    Discovery --> LLM[Claude 3 Haiku: Risk Scan]
    LLM --> Image[Flux: Visual Trading Card]
    Image --> Audio[Fish Audio: Vocal Alert MP3]
    Audio --> Telegram[Telegram Broadcast & Channel Alert]
    
    style Trigger fill:#4a154b,stroke:#fff,stroke-width:2px,color:#fff
    style Telegram fill:#0088cc,stroke:#fff,stroke-width:2px,color:#fff
```

1. **Trigger & Scan**: Looks up the newest Raydium pool additions via DexScreener.
2. **Sentinel Tool Discovery**: Queries the Synapse Sentinel agent (`Ccr2yK3hLALU4p8oNRqrh4dGuvPJTth5KCLMio8cE1ph`) to discover registered service providers on-chain.
3. **Claude 3 Haiku (AceData Service #1)**: Evaluates the token metrics (buys/sells, liquidity, pricing structure, age) and rates the rug-pull probability on a scale of `0 - 100`.
4. **Flux (AceData Service #2)**: Uses the risk profile to design a custom, gamified "Trading Card" representation of the token (styled differently for "Safe" vs. "Danger" ratings).
5. **Fish Audio TTS (AceData Service #3)**: Synthesizes a vocal alert warnings (e.g. *"Danger alert! Wojak token on Raydium has a risk score of 95 out of 100. Stay away!"*).
6. **Delivery**: Broadcasts the report, visual trading card, and native playable audio voice note directly to your Telegram alerts channel.

### 💰 x402 Protocol Payments
Every AI service used (Claude, Flux, Fish Audio) is paid for **on-chain in real-time** via the AceData Cloud x402 payment facilitator using Solana USDC, completely removing the dependency on static centralized API keys.

---

## 📋 Current Implementation Progress

| Feature / Requirement | Category | Status |
| :--- | :--- | :---: |
| **DexScreener Live Pool Scanner** | Trigger | ✅ Active |
| **Claude AI Risk Analysis** | AceData Service #1 | ✅ Active |
| **Flux Image Card Generator** | AceData Service #2 | ✅ Active |
| **Fish Audio Alert Synthesis** | AceData Service #3 | ✅ Active |
| **Telegram Channel Broadcaster** | Outputs | ✅ Active |
| **Sentinel Discovery Query** | SAP Integration | ✅ Active |
| **x402 Node.js Wallet Bridge** | Payments | ✅ Active |
| **Autonomous Cron Orchestration** | Lifecycle | ✅ Active |

---

## 🚀 Setup & Installation

### 1. Clone & Install Dependencies
```bash
git clone <your-repo-link>
cd autonomous-agent-bounty
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
# Solana Configuration
SOLANA_PRIVATE_KEY=your_base58_encoded_private_key
SYNAPSE_RPC_URL=https://api.mainnet-beta.solana.com

# Telegram Configurations
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHANNEL_ID=your_telegram_channel_or_group_id

# AceData Cloud Fallbacks
ACEDATA_API_KEY=your_fallback_api_token
```

### 3. Run the Agent
```bash
# Start the autonomous cron and interactive listeners
npm start
```

---

## 🔮 Coming Soon (Roadmap & Community Ideas)

Here are the features we are currently preparing to deploy:

### 🎵 1. Suno AI Custom Meme Anthems
Instead of just static reports, the agent will dynamically write and compose a **30-second custom hype song/anthem** using the Suno API for any token rated as `SAFE`. The song will be included as part of the Telegram broadcast.

### 💬 2. Two-Way Interactive Telegram Scanning
Users will be able to message the bot directly in Telegram and query custom contract addresses:
- Commands like `/scan <mint_address>` will instantly trigger the full workflow (Claude + Flux + Fish Audio) and deliver the custom assets directly to the user's DM.

### 🐦 3. Twitter / X Auto-Poster
Automatically post alerts on Twitter for highly dangerous (`LIKELY RUG`) or highly secure (`SAFE`) coins, tagging the creators and calling them out in real-time to generate public awareness.
