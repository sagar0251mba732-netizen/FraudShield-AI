import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface AnalyzeTransactionRequest {
  transactionId: string;
  customerId: string;
  amount: number;
  transactionType: string;
  location: string;
  deviceInfo: string;
  ipAddress: string;
  transactionTime: string;
  previousHistory: string;
  merchantCategory: string;
  customerAverageAmount?: number;
  customerTypicalLocation?: string;
  customerKnownDevice?: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze-transaction', async (req, res) => {
    const body = req.body as Partial<AnalyzeTransactionRequest>;
    if (
      !body ||
      !body.transactionId ||
      !body.customerId ||
      typeof body.amount !== 'number' ||
      Number.isNaN(body.amount) ||
      !body.transactionType
    ) {
      res.status(400).json({
        error: 'Missing required transaction fields (transactionId, customerId, numeric amount, transactionType).',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets or switch to Rule-Based Heuristic mode.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const prompt = [
      'Analyze the following financial transaction for fraud indicators as a senior bank fraud operations analyst.',
      'Be objective, precise, and transparent. Do not claim to be a supervised ML model trained on proprietary card-network weights; provide structured contextual risk reasoning.',
      '',
      `Transaction ID: ${body.transactionId}`,
      `Customer ID: ${body.customerId}`,
      `Amount (USD): $${body.amount.toFixed(2)}`,
      `Payment Method: ${body.transactionType}`,
      `Transaction Location: ${body.location || 'Unknown'}`,
      `Device Information: ${body.deviceInfo || 'Unknown'}`,
      `IP Address: ${body.ipAddress || 'Unknown'}`,
      `Transaction Time: ${body.transactionTime || 'Unknown'}`,
      `Merchant Category: ${body.merchantCategory || 'General'}`,
      `Previous Transaction History: ${body.previousHistory || 'No prior notes provided'}`,
      body.customerAverageAmount
        ? `Customer Historical Avg Spend: $${body.customerAverageAmount.toFixed(2)}`
        : '',
      body.customerTypicalLocation
        ? `Customer Typical Location: ${body.customerTypicalLocation}`
        : '',
      body.customerKnownDevice
        ? `Customer Known Primary Device: ${body.customerKnownDevice}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a financial fraud risk analyst assistant inside FraudShield AI. Evaluate transaction anomalies across amount deviation, geo-location mismatch, device/IP change, transaction velocity/frequency, time-of-day risk, and merchant category risk. Return valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              riskScore: {
                type: Type.INTEGER,
                description: 'Integer risk score from 0 to 100.',
              },
              riskLevel: {
                type: Type.STRING,
                description: 'Must be one of LOW, MEDIUM, HIGH, CRITICAL.',
              },
              summary: {
                type: Type.STRING,
                description: 'Concise 1-2 sentence executive risk assessment.',
              },
              anomalyFlags: {
                type: Type.OBJECT,
                properties: {
                  unusualAmount: { type: Type.BOOLEAN },
                  locationOrDeviceChange: { type: Type.BOOLEAN },
                  suspiciousFrequency: { type: Type.BOOLEAN },
                  unusualPattern: { type: Type.BOOLEAN },
                },
                required: [
                  'unusualAmount',
                  'locationOrDeviceChange',
                  'suspiciousFrequency',
                  'unusualPattern',
                ],
              },
              reasons: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    factor: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['factor', 'severity', 'explanation'],
                },
              },
              recommendedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'riskScore',
              'riskLevel',
              'summary',
              'anomalyFlags',
              'reasons',
              'recommendedActions',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty analysis response.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      const clampedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.riskScore) || 0)));
      const normalizedLevel = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(
        String(parsed.riskLevel).toUpperCase()
      )
        ? String(parsed.riskLevel).toUpperCase()
        : clampedScore >= 85
          ? 'CRITICAL'
          : clampedScore >= 65
            ? 'HIGH'
            : clampedScore >= 35
              ? 'MEDIUM'
              : 'LOW';

      res.json({
        engineType: 'gemini-contextual-ai',
        modelLabel: 'Gemini Contextual Reasoning',
        riskScore: clampedScore,
        riskLevel: normalizedLevel,
        summary: parsed.summary || 'Contextual transaction analysis completed.',
        anomalyFlags: parsed.anomalyFlags,
        reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions
          : [],
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected error calling Gemini API.';
      console.error('Gemini analyze-transaction error:', message);
      res.status(502).json({
        error: `Gemini API analysis failed: ${message}`,
        code: 'GEMINI_API_ERROR',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FraudShield AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
