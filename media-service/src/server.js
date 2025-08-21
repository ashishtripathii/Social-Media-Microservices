import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import mediaRoutes from './routes/media-routes.js';
import errorHandler from './middleware/errorHandler.js'
import logger from './utils/logger.js';
import { handlePostDeleted } from './eventHandlers/media-event-handlers.js';
import { connectToRabbbitMQ, consumeEvent } from './utils/rabbitmq.js';

dotenv.config();
const app=express();
const PORT=process.env.PORT || 3003;

mongoose.connect(process.env.MONGODB_URI).then(()=>{
    logger.info('Connected to mongodb');
}).catch((e)=>{
     logger.info('Mongo conection error',e)
})

app.use(cors());
app.use(helmet())
app.use(express.json());


app.use((req,res,next)=>{
    logger.info(`Recieved ${req.method} to ${req.url}`);
    logger.info(`Request body,${req.body}`);
    next();
})

// ********Implement Ip based rate limiting for sensitive edpoints


app.use('/api/media',mediaRoutes);


app.use(errorHandler);

async function startServer() {
  try {
    await connectToRabbbitMQ();

    await consumeEvent('post.deleted',handlePostDeleted);
    app.listen(PORT, () => {
  logger.info(`Media service is running on port ${PORT}`);
});
} catch (error) {
    logger.error('Failed to connect to server',error);
    process.exit(1);
  }
}

startServer();

process.on('unhandledRejection', (reason,promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
