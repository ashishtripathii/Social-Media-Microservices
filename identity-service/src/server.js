import {config} from 'dotenv';
import mongoose from 'mongoose';
import logger from './utils/logger.js';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import {RateLimiterRedis} from 'rate-limiter-flexible';
import Redis from 'ioredis';
import {rateLimit} from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import identityRoutes from './routes/identity-routes.js';
import errorHandler from './middleware/errorHandler.js';



const app = express();
const PORT=process.env.PORT || 3001;
config();

//MongoDB connection

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    logger.info('MongoDB connected');
  })
  .catch((err) => {
    logger.error('MongoDB connection error:', err);
});

if (!process.env.REDIS_URL) {
  throw new Error("❌REDIS_URL is not set in .env");
}

const redisClient = new Redis(process.env.REDIS_URL, {
  tls: {}, // Required for secure Upstash connection
});

redisClient.on("connect", () => {
  console.log("✅ Connected to Upstash Redis");
});

redisClient.on("error", (err) => {
  console.error("❌ Redis connection error:", err);
});


//Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use((req, res, next) => {
  logger.info(`Received: ${req.method} request to ${req.url}`);
  logger.info(`Request body,${req.body}`)
  next();
});


//DDos protection and rate limiting

const rateLimiter=new RateLimiterRedis({
    storeClient:redisClient,
    keyPrefix:'middleware',
    points:10,
    duration:1
})


app.use((req, res, next) => {
    rateLimiter.consume(req.ip).then(()=>next()).catch(e=>{
        logger.warn(`Rate limit exceeded for IP :${req.ip}`);
       res.status(429).json({success:false,message:"Too many request"});
    })
});


//Ip based rate limiting for sensitive edpoints
const sensitiveEndPointsLimiter=rateLimit({
    windowMs:15*60*1000,  //15 minutes
    max:50,
    standardHeaders:true,
    legacyHeaders:false,
    handler:(req,res)=>{
        logger.warn(`Senstive endpoint rate limit exceeded for IP : ${req.ip}`)
        res.status(429).json({success:false,message:"Too many request"});
    },
    store:new RedisStore({
        sendCommand:(...args)=>redisClient.call(...args),
    })
});


//Apply this senstiveEndpointsLimiter to our routes 
app.use('/api/auth/register', sensitiveEndPointsLimiter);


//Routes
app.use('/api/auth', identityRoutes);

//error handler
app.use(errorHandler);


app.listen(PORT,()=>{
    logger.info(`Identity service is running on port ${PORT}`)
});

process.on('unhandledRejection', (reason,promise) => {
    logger.error('Unhandled Rejection:', promise, `reason: ${reason}`);
    // Optionally, you can shut down the server or perform other actions
});
