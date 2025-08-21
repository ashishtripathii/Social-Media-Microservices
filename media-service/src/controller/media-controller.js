import uploadMediaToCloudiary from "../utils/cloudinary.js";
import logger from "../utils/logger.js";
import Media from "../models/Media.js";



export const uploadMedia=async(req,res)=>{
    logger.info('Starting media upload')
    try {

        if(!req.file)
        {
            logger.error(`No file found. Please add a file and try again !`)
            return res.status(400).json({
                 success:false,
                 message:'No file found. Please add a file and try again !'
            })
        }

        const {originalname,mimetype,buffer}=req.file;

        const userId=req.user.userId;

        logger.info(`File  details name:${originalname},type:${mimetype}, buffer:${buffer}`);
        logger.info(`Uploading to cloudinary starting...`);

        const cloudinaryUploadResult=await uploadMediaToCloudiary(req.file);

        logger.info(`Cloudinary upload successful. Public Id:${cloudinaryUploadResult.public_id}`);
 
        const newlyCreatedMedia=new Media({
            publicId:cloudinaryUploadResult.public_id,
            originalName:originalname,
            mimeType:mimetype,
            url:cloudinaryUploadResult.secure_url,
            userId
        });

        await newlyCreatedMedia.save();

        res.status(201).json({
            success:true,
            mediaId:newlyCreatedMedia._id,
            url:newlyCreatedMedia.url,
            message:'Media upload is Successfully'
        })
        
    } catch (error) {
         logger.error(`Error while uploading  media to cloudiary: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Error  while uploading  media to cloudinary'
        });
    }
}


export const getAllMedias=async(req,res)=>{
    try {

        const results=await Media.find({});
       res.status(200).json({
           success: true,
           data: results
       });

    } catch (error) {
        logger.error(`Error while fetching media: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Error while fetching media'
        });
    }
}