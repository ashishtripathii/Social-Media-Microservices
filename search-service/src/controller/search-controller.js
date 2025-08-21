import logger from "../utils/logger.js"
import SearchPost from "../models/SearchPost.js";

export const searchPostController=async(req,res)=>{
    logger.info(`Search endPoint hit...`);
    try {

        const { query } = req.query;

        const results=await SearchPost.find(
            {
            $text: { $search: query }
            },
            {
               score:{$meta: "textScore"}
            }
    ).sort({ score: { $meta: "textScore" } }).limit(10);

    res.status(200).json({ success: true, data: results });
    } catch (error) {
        logger.error(`Error occurred while searching posts: ${error.message}`);
        res.status(500).json({ success: false, message: 'Error occurred while searching posts' });
    }
}


