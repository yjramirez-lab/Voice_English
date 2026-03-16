# 🦀 Langfuse Configuration Guide - Fluidez Profesional

## What is Langfuse?

Langfuse is an open-source LLM observability platform that helps you:
- **Trace** AI conversations and API calls
- **Monitor** costs, latency, and errors
- **Analyze** user behavior and model performance
- **Debug** AI application issues

---

## 🚀 Quick Start

### Step 1: Create Langfuse Account

1. Go to [https://cloud.langfuse.com](https://cloud.langfuse.com)
2. Sign up with GitHub, Google, or email
3. Create a new project (e.g., "Fluidez Profesional")

### Step 2: Get API Keys

1. Navigate to **Project Settings** → **API Keys**
2. Copy your **Public Key** (starts with `pk-lf-...`)
3. Copy your **Secret Key** (starts with `sk-lf-...`)

### Step 3: Configure Environment

Create `.env.local` file in `fluidez-app/` directory:

```bash
# .env.local
NEXT_PUBLIC_LANGFUSE_PUBLIC_KEY=pk-lf-your-public-key-here
NEXT_PUBLIC_LANGFUSE_SECRET_KEY=sk-lf-your-secret-key-here
NEXT_PUBLIC_LANGFUSE_HOST=https://cloud.langfuse.com
```

### Step 4: Verify Installation

```bash
cd fluidez-app
npm run dev
```

Open your app and trigger any AI interaction (e.g., use the Coach or run a simulation).

### Step 5: View Traces

1. Go to your Langfuse dashboard at [https://cloud.langfuse.com](https://cloud.langfuse.com)
2. Navigate to **Traces** tab
3. You should see incoming traces from your application

---

## 📊 What Gets Traced

Fluidez Profesional automatically traces:

| Component | What's Traced |
|-----------|---------------|
| **Coach API** | Full conversation history, LLM responses, tokens used |
| **Grade API** | Evaluation prompts, scores, feedback generation |
| **HPAS API** | Adversarial dialogue, composure scoring |
| **Adaptive Content** | Content generation requests, KB caching |
| **Knowledge Service** | Context queries, grounding retrieval |

---

## 🔍 Langfuse Dashboard Features

### 1. Traces View
See complete execution flows for each AI interaction:
- Request/response payloads
- Token consumption
- Latency breakdown
- Error messages

### 2. Analytics
Track key metrics:
- **Total Traces**: Number of AI interactions
- **Avg Latency**: Response time trends
- **Token Usage**: Cost tracking per model
- **Error Rate**: Failed requests percentage

### 3. Sessions
Group related interactions by user session:
- User journey through the app
- Multi-turn conversations
- Progress tracking

### 4. Prompts
Manage and version your LLM prompts:
- View all prompts used in production
- Compare prompt versions
- A/B test different prompts

---

## 💰 Cost Tracking

Langfuse automatically calculates costs based on:

| Model | Input Cost | Output Cost |
|-------|------------|-------------|
| gpt-4o-mini | $0.15 / 1M tokens | $0.60 / 1M tokens |
| gemini-2.0-flash | $0.075 / 1M tokens | $0.30 / 1M tokens |

**Example Daily Budget:**
- 100 Coach interactions × 500 tokens = 50k tokens/day
- Cost: ~$0.03/day with gpt-4o-mini

---

## 🛠️ Advanced Configuration

### Disable Langfuse in Development

```bash
# .env.local
LANGFUSE_ENABLED=false
```

### Custom Host (Self-Hosted Langfuse)

```bash
# .env.local
NEXT_PUBLIC_LANGFUSE_HOST=http://localhost:3001
```

### Session Tracking

```typescript
// In your code
const trace = langfuse.trace({
  id: `session-${userId}-${Date.now()}`,
  userId: userId,
  sessionId: sessionId,
  metadata: { role: profile.role, industry: profile.industry }
});
```

---

## 📈 Key Metrics to Monitor

### 1. Cognitive Latency
Target: <180ms average response time

### 2. Token Efficiency
Target: <500 tokens per interaction

### 3. Error Rate
Target: <1% failed requests

### 4. Daily Cost
Target: <$0.05/day with gpt-4o-mini

---

## 🔒 Security Best Practices

1. **Never commit `.env.local`** to git
2. **Use environment variables** for all secrets
3. **Rotate keys regularly** (every 90 days recommended)
4. **Monitor unusual activity** in Langfuse dashboard
5. **Set up alerts** for high error rates or cost spikes

---

## 🆘 Troubleshooting

### No Traces Appearing

1. Check browser console for errors
2. Verify API keys are correct
3. Ensure `NEXT_PUBLIC_` prefix is used
4. Check network tab for failed Langfuse requests

### High Latency

1. Check Langfuse **Analytics → Latency**
2. Identify slow endpoints
3. Optimize prompts or reduce token count
4. Consider caching strategies

### Cost Spikes

1. Review **Traces** for unusual patterns
2. Check for infinite loops or retry storms
3. Verify rate limiting is working
4. Set up cost alerts in Langfuse

---

## 📚 Resources

- [Langfuse Documentation](https://langfuse.com/docs)
- [Langfuse SDK Reference](https://langfuse.com/docs/sdk)
- [Pricing Calculator](https://langfuse.com/pricing)
- [Self-Hosting Guide](https://langfuse.com/docs/deployment/self-hosting)

---

## 🎯 Next Steps

1. ✅ Create Langfuse account
2. ✅ Copy API keys to `.env.local`
3. ✅ Run app and trigger AI interaction
4. ✅ Verify traces in dashboard
5. ✅ Set up cost alerts
6. ✅ Configure team access (optional)

---

**Questions?** Check the [Langfuse Discord](https://discord.gg/langfuse) or contact support.
