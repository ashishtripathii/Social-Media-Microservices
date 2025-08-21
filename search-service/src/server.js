import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import Redis from 'ioredis';
import mongoose from 'mongoose';
import logger from './utils/logger.js';
import errorHandler from './middleware/errorHandler.js';    
import { connectToRabbbitMQ,consumeEvent } from './utils/rabbitmq.js';
import searchRoutes from './routes/search-route.js';
import { handlePostCreated, handlePostDeleted } from './eventHandler/search-event-handler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;





mongoose.connect(process.env.MONGODB_URI).then(()=>{
    logger.info('Connected to mongodb');
}).catch((e)=>{
     logger.info('Mongo conection error',e)
})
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





app.use('/api/search', (req, res, next) => {
    req.redisClient = redisClient;
    next();
},searchRoutes);


async function startServer() {
  try {
    await connectToRabbbitMQ();

    //Consume the events 

    await consumeEvent('post.created',handlePostCreated);
    await consumeEvent('post.deleted',handlePostDeleted);
    app.listen(PORT, () => {
  logger.info(`search  service is running on port ${PORT}`);
});

  } catch (error) {
    logger.error('Failed to start  to search service',error);
    process.exit(1);
  }
}

startServer();

process.on('unhandledRejection', (reason,promise) => {
  logger.error('Unhandled Promise Rejection at', promise,"reason:",reason);
});





