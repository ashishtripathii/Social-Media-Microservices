import Media from "../models/Media.js";
import { deleteMediaFromCloudinary } from "../utils/cloudinary.js";
import logger from "../utils/logger.js";

export const handlePostDeleted = async(event) => {
  // Logic to handle post deletion

  console.log('Post deleted event received:', event);  
  
  const {postId,mediaIds}=event;
  try {
    const mediaToDelete=await Media.find({_id:{$in:mediaIds}});

    for(const media of mediaToDelete)
    {
      await deleteMediaFromCloudinary(media.publicId)
      await Media.findByIdAndDelete(media._id);
      logger.info(`Deleted media ${media._id} associated with post ${postId}`);
    }

    logger.info(`Process deletion of media for postId ${postId} is completed`);
  } catch (error) {
    logger.error(`Error occured while media deletion`,error);
  }
};
