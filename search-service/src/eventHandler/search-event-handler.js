import SearchPost from "../models/SearchPost.js";
import logger from "../utils/logger.js";

export async function handlePostCreated(event) {
    try {

        const newSearchPost=new SearchPost({
            postId:event.postId,
            userId:event.userId,
            content:event.content,
            createdAt:event.createdAt
        })

        await newSearchPost.save();

        logger.info(`Search post created :${event.postId}, ${newSearchPost._id.toString()}`);
        
    } catch (error) {
        logger.error(`Error handling during Search post creation`,error);
    }
}

export async function handlePostDeleted(event) {
    try {
        await SearchPost.findOneAndDelete({postId:event.postId});

        logger.info(`Search post deleted :${event.postId}`);
    } catch (error) {
        logger.error(`Error handling during Search post deletion`,error);
    }
}