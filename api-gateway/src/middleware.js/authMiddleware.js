import logger from "../utils/logger.js";
import jwt from "jsonwebtoken";

export const validateToken=(req,res,next)=>{
  
    const authHeader=req.headers['authorization'];
    if(!authHeader){
        logger.warn("No authorization header provided");
        return res.status(401).json({success:false,message:"No token provided"});
    }
    console.log(authHeader);
    const token=authHeader.split(' ')[1];

    if(!token){
        logger.warn("No token provided");   
        return res.status(401).json({success:false,message:"Invalid token"});
    }

    try{
        const decoded=jwt.verify(token,process.env.JWT_SECRET);
        req.user=decoded;
        next();
    }catch(error){
        logger.error("Token verification failed");          
        return res.status(401).json({success:false,message:"Unauthorized"});
    }
}




