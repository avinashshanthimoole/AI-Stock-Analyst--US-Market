import { Hono } from 'hono';
import { handleStockPrediction } from './handlers/stockHandler';

type Bindings = {
  FINNHUB_API_KEY: string;
  GROQ_API_KEY: string;
};

const app = new Hono<{ Bindings: Bindings }>();

// Main endpoint for stock prediction chatbot
app.post('/predict', async (c) => {
  try {
    const { stock_symbol, user_message } = await c.req.json();
    
    if (!stock_symbol || !user_message) {
      return c.json({ error: 'Missing stock_symbol or user_message' }, 400);
    }

    const result = await handleStockPrediction(
      stock_symbol,
      user_message,
      c.env.FINNHUB_API_KEY,
      c.env.GROQ_API_KEY
    );

    return c.json(result);
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : 'Unknown error' }, 500);
  }
});

// Health check endpoint
app.get('/health', (c) => c.json({ status: 'ok' }));

export default app;