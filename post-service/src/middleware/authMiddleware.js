import logger from '../utils/logger.js';

export const authenticateRequest=(req,res,next)=>{

    const userId=req.headers['x-user-id'];
    
    if(!userId)
    {
        logger.warn(`Access attempted without userId`);
        return res.status(401).json({
            success:false,
            message:'Authentication is required please login to contiue'
        })
    }

    req.user={userId};
    next();
}



