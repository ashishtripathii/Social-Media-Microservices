import express from 'express';
import multer from 'multer';
import { getAllMedias, uploadMedia } from '../controller/media-controller.js';
import { authenticateRequest } from '../middleware/authMiddleware.js';
import logger from '../utils/logger.js';



//configure multer for file upload

const upload=multer({
    storage:multer.memoryStorage(),
    limits:{
        fileSize:5*1024*1024
    }
}).single('file');

const mediaRouter=express.Router();

mediaRouter.post('/upload',authenticateRequest,(req,res,next)=>{
    upload(req,res,function(err){
        if(err instanceof multer.MulterError)
        {
            logger.error('Multer error while uploading:',err);
            return res.status(400).json({
                success:false,
                message:'Multer error while uploading',
                error:err.message,
                stack:err.stack
            })
        }
        else if(err)
        {
              logger.error('Unknown error occured while uploading:',err);
            return res.status(500).json({
                success:false,
                message:'Unknown error occured while error while uploading',
                error:message.err,
                stack:err.stack
            })
        }

        if(!req.file)
        {
         return res.status(400).json({
                success:false,
                message:'No file found',
            })   
        }
        next()
    })
},uploadMedia);

mediaRouter.get('/all',authenticateRequest,getAllMedias);
export default mediaRouter;