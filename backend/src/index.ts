import express from 'express';
import cors from 'cors';
import { authRouter } from './presentation/controllers/AuthController';
import { objectRouter } from './presentation/controllers/ObjectController';
import { aiRouter } from './presentation/controllers/AIController';

const app = express();
const PORT = process.env.PORT || 3001;

// Global Middleware Config
app.use(cors());
app.use(express.json());

// Mapping Platform Foundation Routers
app.use('/api/v1', authRouter);
app.use('/api/v1', objectRouter);
app.use('/api/v1', aiRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'Eltizam-Tech Enterprise Platform Core',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`=============================================================`);
  console.log(` ELTIZAM-TECH NEXT-GEN AI ENTERPRISE PLATFORM ACTIVE        `);
  console.log(` Server port: ${PORT}                                       `);
  console.log(` API version: /api/v1                                       `);
  console.log(` Clean Architecture: DDD, CQRS Model, Metadata-Driven Graph`);
  console.log(`=============================================================`);
});

export default app;
