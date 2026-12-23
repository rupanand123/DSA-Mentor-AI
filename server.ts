import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { detectRunners, executeInSandbox } from './server/executor.ts';
import {
  analyzeDsaProblem,
  generateProgressiveHint,
  getModelNames,
  mapGeminiError,
  reviewUserCode,
  runCodingChat,
  searchPublicProblem,
} from './server/gemini.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMin: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= maxPerMin) {
      return res.status(429).json({
        error: 'Too many requests. Wait a minute before retrying.',
      });
    }
    bucket.count += 1;
    return next();
  };
}

const AnalyzeSchema = z.object({
  problem: z.string().trim().min(10, 'Problem statement must be at least 10 characters.').max(20000),
  platform: z.enum(['LeetCode', 'GeeksforGeeks', 'Custom']).default('Custom'),
  language: z.enum(['python', 'java', 'cpp', 'javascript']).default('python'),
  codeStyle: z.enum(['platform', 'stdin']).optional(),
  signature: z.string().max(8000).optional(),
  constraints: z.string().max(4000).optional(),
  examples: z.string().max(4000).optional(),
  problemUrl: z.string().max(500).optional(),
  deepThinking: z.boolean().optional().default(false),
});

const HintSchema = z.object({
  problem: z.string().trim().min(10).max(20000),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  platform: z.enum(['LeetCode', 'GeeksforGeeks', 'Custom']).default('Custom'),
  previousHints: z.array(z.string().max(3000)).max(2).optional(),
});

const ReviewSchema = z.object({
  problem: z.string().max(20000).default(''),
  code: z.string().trim().min(1, 'Paste code to review.').max(25000),
  language: z.enum(['python', 'java', 'cpp', 'javascript']).default('python'),
  platform: z.enum(['LeetCode', 'GeeksforGeeks', 'Custom']).default('Custom'),
});

const ChatSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().trim().min(1, 'Message cannot be empty.').max(8000),
        })
      )
      .min(1, 'Send at least one message.')
      .max(20, 'Conversation history is limited to 20 messages.'),
    context: z
      .object({
        problem: z.string().max(12000).optional(),
        code: z.string().max(15000).optional(),
        language: z.enum(['python', 'java', 'cpp', 'javascript']).optional(),
        platform: z.enum(['LeetCode', 'GeeksforGeeks', 'Custom']).optional(),
      })
      .optional(),
  })
  .refine((data) => data.messages[data.messages.length - 1]?.role === 'user', {
    message: 'The last message in the conversation must be from the user.',
  });

const SearchSchema = z.object({
  query: z.string().trim().min(3, 'Enter a problem name or topic to look up.').max(300),
});

const ExecuteSchema = z.object({
  language: z.enum(['python', 'javascript', 'cpp', 'java']),
  code: z.string().min(1).max(25000),
  stdin: z.string().max(16000).optional().default(''),
  testCases: z
    .array(
      z.object({
        id: z.string().max(64),
        name: z.string().max(120),
        input: z.string().max(16000),
        expectedOutput: z.string().max(16000),
      })
    )
    .max(20)
    .optional(),
  timeoutMs: z.number().int().min(500).max(10000).optional(),
  memoryMb: z.number().int().min(64).max(512).optional(),
});

app.get('/api/health', (_req, res) => {
  const models = getModelNames();
  res.json({
    status: 'online',
    model: models.primary,
    fastModel: models.fast,
    runners: detectRunners(),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', rateLimit(15), async (req, res) => {
  const parsed = AnalyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request payload.' });
  }
  try {
    const result = await analyzeDsaProblem(parsed.data);
    return res.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/hint', rateLimit(25), async (req, res) => {
  const parsed = HintSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid hint request.' });
  }
  try {
    const result = await generateProgressiveHint(parsed.data);
    return res.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/review', rateLimit(15), async (req, res) => {
  const parsed = ReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review request.' });
  }
  try {
    const result = await reviewUserCode(parsed.data);
    return res.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/chat', rateLimit(25), async (req, res) => {
  const parsed = ChatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chat payload.' });
  }
  try {
    const result = await runCodingChat(parsed.data);
    return res.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/search-problem', rateLimit(15), async (req, res) => {
  const parsed = SearchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid search query.' });
  }
  try {
    const result = await searchPublicProblem(parsed.data.query);
    return res.json(result);
  } catch (error) {
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/execute', rateLimit(40), async (req, res) => {
  const parsed = ExecuteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid execution request.' });
  }
  try {
    const result = await executeInSandbox(parsed.data);
    return res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sandbox execution failed.';
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DSA Mentor AI listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
