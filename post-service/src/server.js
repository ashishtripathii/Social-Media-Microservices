import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import Redis from 'ioredis';
import mongoose from 'mongoose';
import postRouters from './routes/post-routes.js';
import errrorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';
import connectDB from './utils/db.js';
import { connectToRabbbitMQ } from './utils/rabbitmq.js';
import { consumeEvent } from '../../media-service/src/utils/rabbitmq.js';



const app = express();
const PORT = process.env.PORT || 3002;
dotenv.config();
const redisClient = new Redis(process.env.REDIS_URL,{
    // For secure Upstash connection
    tls: {}
});

redisClient.on("connect", () => {
  logger.info("Redis connected");
});

redisClient.on("error", (error) => {
  logger.error("Redis connection failed", error);
});

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  logger.info(`Request received: ${req.method} ${req.url}`);
  next();
});     

//Have to implemet rate limit



app.use('/api/posts', (req, res, next) => {
    req.redisClient = redisClient;
    next();
},postRouters);


async function startServer() {
  try {
    await connectToRabbbitMQ();
    app.listen(PORT, () => {
    connectDB();
  logger.info(`Post service is running on port ${PORT}`);
});

  } catch (error) {
    logger.error('Failed to connect to server',error);
    process.exit(1);
  }
}

startServer();

process.on('unhandledRejection', (reason,promise) => {
  logger.error('Unhandled Promise Rejection at', promise,"reason:",reason);
});


