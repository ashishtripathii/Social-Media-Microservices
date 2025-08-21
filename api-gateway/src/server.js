import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import Redis from 'ioredis';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import {RedisStore} from 'rate-limit-redis';
import logger from './utils/logger.js';
import proxy from 'express-http-proxy';
import errorHandler from './middleware.js/errorHandler.js';
import { validateToken } from './middleware.js/authMiddleware.js';

dotenv.config();


const app=express();
const redisClient=new Redis(process.env.REDIS_URL,{
    tls:{}
});
const PORT=process.env.PORT;
app.use(cors());
app.use(helmet());
app.use(express.json());

//Rate limiting



//Ip based rate limiting for sensitive edpoints
const rateLimiter=rateLimit({
    windowMs:15*60*1000,  //15 minutes
    max:100,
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


app.use(rateLimiter);

app.use((req, res, next) => {
  logger.info(`Received: ${req.method} request to ${req.url}`);
  logger.info(`Request body,${req.body}`)
  next();
});


const proxyOptions={
    proxyReqPathResolver:(req)=>{
         return req.originalUrl.replace(/^\/v1/,"/api"); 
    },
    proxyErrorHandler:(error,respose,next)=>{
        logger.error(`Proxy error :${error.message}`);
        respose.status(500).json({
            message:'Internal server error',
            error:error.message
        })
    }
}

//setting up proxy for our identity service 

app.use('/v1/auth',proxy(process.env.IDENTITY_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
    proxyReqOpts.headers['Content-Type']='application/json'
    return proxyReqOpts;
  },
  userResDecorator:(proxyRes,proxyResData,userReq,userRes)=>{
    logger.info(`Response from identity service: ${proxyRes.statusCode}`);

    return proxyResData;
  }
}));


//setting up proxy for our post service

app.use('/v1/posts',validateToken,proxy(process.env.POST_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
      proxyReqOpts.headers['Content-Type']='application/json';
      proxyReqOpts.headers['x-user-id']=srcReq.user.userId;
      return proxyReqOpts;
  },
  userResDecorator:(proxyRes,proxyResData,userReq,userRes)=>{
    logger.info(`Response from post service: ${proxyRes.statusCode}`);
    return proxyResData;
  }
}))


//setting up proxy for our media service

app.use('/v1/media',validateToken,proxy(process.env.MEDIA_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
      proxyReqOpts.headers['x-user-id']=srcReq.user.userId;
      if(srcReq.headers['content-type'] && !srcReq.headers['content-type'].startsWith('multipart/form-data')) {
          proxyReqOpts.headers['Content-Type']='application/json';
      }
      return proxyReqOpts;
  },
  userResDecorator:(proxyRes,proxyResData,userReq,userRes)=>{
    logger.info(`Response from media service: ${proxyRes.statusCode}`);
    return proxyResData;
  },
  parseReqBody:false
}));


//setting up proxy for our search service

app.use('/v1/search',validateToken,proxy(process.env.SEARCH_SERVICE_URL,{
  ...proxyOptions,
  proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
      proxyReqOpts.headers['x-user-id']=srcReq.user.userId;
      if(srcReq.headers['content-type'] && !srcReq.headers['content-type'].startsWith('multipart/form-data')) {
          proxyReqOpts.headers['Content-Type']='application/json';
      }
      return proxyReqOpts;
  },
  userResDecorator:(proxyRes,proxyResData,userReq,userRes)=>{
    logger.info(`Response from media service: ${proxyRes.statusCode}`);
    return proxyResData;
  },
  parseReqBody:false
}));


app.use(errorHandler);


app.listen(PORT,()=>{
    logger.info(`Api Gateway is running on port ${PORT}`);
    logger.info(`Identity service is running on ${process.env.IDENTITY_SERVICE_URL}`)
    logger.info(`Post service is running on ${process.env.POST_SERVICE_URL}`)
    logger.info(`Media service is running on ${process.env.MEDIA_SERVICE_URL}`);
    logger.info(`Search service is running on ${process.env.SEARCH_SERVICE_URL}`);  
    logger.info(`Redis Url ${process.env.REDIS_URL}`);
})


