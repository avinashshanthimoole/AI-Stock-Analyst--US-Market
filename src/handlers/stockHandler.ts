function getTickerSymbol(input: string): string {
  const companies: Record<string, string> = {
    apple: "AAPL",
    pepsi: "PEP",
    pepsico: "PEP",
    tesla: "TSLA",
    microsoft: "MSFT",
    nvidia: "NVDA",
    amazon: "AMZN",
    google: "GOOGL",
    meta: "META",
    netflix: "NFLX",
  };

  return companies[input.toLowerCase()] || input.toUpperCase();
}

export async function handleStockPrediction(
  stockSymbol: string,
  userMessage: string,
  finnhubApiKey: string,
  groqApiKey: string
) {
  try {
    const actualSymbol = getTickerSymbol(stockSymbol);

    const stockData = await fetchStockData(
      actualSymbol,
      finnhubApiKey
    );

    if (!stockData) {
      return {
        error: `Could not fetch data for ${actualSymbol}`
      };
    }

    const prediction = await getAIPrediction(
      actualSymbol,
      stockData,
      userMessage,
      groqApiKey
    );

    return {
      symbol: actualSymbol,
      stockData,
      prediction,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Unknown error occurred",
    };
  }
}

async function fetchStockData(
  symbol: string,
  apiKey: string
) {
  try {
    const response = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`
    );

    const data: any = await response.json();

if (
  !data ||
  data.c === 0 ||
  data.h === 0 ||
  data.l === 0 ||
  data.o === 0
) {
  return null;
}

return {
  symbol,
  price: data.c,
  high: data.h,
  low: data.l,
  open: data.o,
  previousClose: data.pc,
};
  } catch (error) {
    console.error("Error fetching stock data:", error);
    return null;
  }
}

async function getAIPrediction(
  symbol: string,
  stockData: any,
  userMessage: string,
  apiKey: string
) {
  try {
    const prompt = `
You are a professional stock market analyst.

Analyze the stock using the provided data.

Stock Symbol: ${symbol}

Current Price: ${stockData.price}
Day High: ${stockData.high}
Day Low: ${stockData.low}
Open Price: ${stockData.open}
Previous Close: ${stockData.previousClose}

User Question:
${userMessage}

Provide your response using this exact format:

TREND:
...

1 WEEK OUTLOOK:
...

1 MONTH OUTLOOK:
...

SUPPORT LEVEL:
...

RESISTANCE LEVEL:
...

TOP REASONS:
- Reason 1
- Reason 2
- Reason 3

RISK FACTORS:
- Risk 1
- Risk 2
- Risk 3

CONFIDENCE:
Low / Medium / High

RECOMMENDATION:
BUY / HOLD / SELL

Only use the stock data provided.
Do not invent earnings reports, news, analyst ratings, or market events.

Keep the response under 250 words.
Be concise.
Do not repeat information.
Provide actionable insights only.
Do not use markdown.
Do not use ** symbols.
Do not use headings with #.
Return clean plain text only.
If there is insufficient data, explicitly state:
Not enough data available for a reliable conclusion.
`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 700,
        }),
      }
    );

    const data: any = await response.json();

    console.log(
      "Groq response:",
      JSON.stringify(data)
    );

    if (!response.ok) {
      return `Groq API Error: ${JSON.stringify(data)}`;
    }

    if (!data.choices || !data.choices[0]) {
      return `Unexpected Groq Response: ${JSON.stringify(data)}`;
    }

    return data.choices[0].message.content;
  } catch (error) {
    console.error(
      "Error getting AI prediction:",
      error
    );

    return `Error: ${
      error instanceof Error
        ? error.message
        : "Unknown error"
    }`;
  }
}