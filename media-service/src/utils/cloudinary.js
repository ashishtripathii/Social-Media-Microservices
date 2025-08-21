import { v2 as cloudinary } from 'cloudinary';
import logger from './logger.js';
import { configDotenv } from 'dotenv';

configDotenv();
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

console.log("Cloudinary configuration successful");

   console.log({
       cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
       api_key: process.env.CLOUDINARY_API_KEY,
       api_secret: process.env.CLOUDINARY_API_SECRET,
   });


const uploadMediaToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: "auto",
            },
            (error, result) => {
                if (error) {
                    logger.error(`Error while uploading media to cloudinary`, error);
                    reject(error);

                }
                else {
                    resolve(result);
                }
            }
        )
      uploadStream.end(file.buffer);
    })
}


export const deleteMediaFromCloudinary = async(publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        logger.info(`Media with public ID ${publicId} deleted successfully from Cloudinary`);
        return result;
    } catch (error) {
        logger.error(`Error while deleting media from cloudinary`, error);
        throw error;
    }
};

export default uploadMediaToCloudinary;