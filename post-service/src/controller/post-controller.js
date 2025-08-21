import logger from '../utils/logger.js';
import Post from '../models/Post.js';
import {validateCreatePost} from '../utils/validation.js';   
import Redis from 'ioredis';
import { publishEvent } from '../utils/rabbitmq.js';


async function invalidatePostCache(req,input) {

    const cacheKey=`post:${input}`;
    await req.redisClient.del(cacheKey);


    const keys=await req.redisClient.keys('posts:*');
    if(keys.length>0)
    {
       await req.redisClient.del(keys);  
    }
}

export const createPost = async (req, res) => {
        logger.info('create post endpoint hit...')
       
               //Validate the Schema(Request Body)
               const {error}=validateCreatePost(req.body);
               if(error)
               {
                   logger.warn('Validation error',error.details[0].message);
       
                   return res.status(400).json({
                       success:false,
                       message:error.details[0].message
                   });
               }
    try {
        const { content, mediaIds } = req.body;
        const post = new Post({ user:req.user.userId, content, mediaIds });
        await post.save();

        await publishEvent('post.created',{
            postId:post._id.toString(),
            userId:post.user.toString(),
            content:post.content,
            createdAt:post.createdAt
        });

        await invalidatePostCache(req,post._id.toString());
        
        logger.info(`Post created: ${post.id}`);
        res.status(201).json({
            success:true,
            message:"Post created Successfully"
        });
    } catch (error) {
        logger.error(`Error creating post: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Error creating post'
        });
    }
};


 export const getAllPosts = async (req, res) => {
    try {

        const page=parseInt(req.query.page) || 1;
        const limit=parseInt(req.query.limit)|| 10;

        const startIdex=(page-1)*limit;

        const cacheKey=`posts:${page}:${limit}`
        const cachePosts=await req.redisClient.get(cacheKey);

        if(cachePosts)
        {
            logger.info('Post requests serverd from redis')
            return res.status(200).json(JSON.parse(cachePosts))
        }

        const posts = await Post.find().sort({createdAt:-1}).skip(startIdex).limit(limit);
        const totalNoOfPosts=await Post.countDocuments();
        
        const result={
            posts,
            currentpage:page,
            totalPages:Math.ceil(totalNoOfPosts/limit),
            totalPosts:totalNoOfPosts
        }

        await req.redisClient.setex(cacheKey,300,JSON.stringify(result));
        logger.info('Post requests serverd from DB')
        res.status(200).json(result);
    } catch (error) {
        logger.error(`Error fetching posts: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Error fetching posts'
        });
    }
}; 


export const getSinglePost = async (req, res) => {
    try {
        const postId = req.params.id;
        const cacheKey=`post:${postId}` ;
        const cachedPost=await req.redisClient.get(cacheKey);

        if(cachedPost)
        {
            logger.info(`Serving post from redis...`)
           return res.status(200).json(JSON.parse(cachedPost)); 
        }

        const postDetailsById = await Post.findById(postId);
        if (!postDetailsById) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        await req.redisClient.setex(cachedPost,3600,JSON.stringify(postDetailsById));
        logger.info(`Server from  the post  from DB`)
        res.status(200).json(postDetailsById);
    } catch (error) {
        logger.error(`Error fetching post: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Error fetching post'
        });
    }
};  


export const deletePost = async (req, res) => {
    try {
        const { id } = req.params;
        const post = await Post.findOneAndDelete({
            _id:id,
            user:req.user.userId
        });

        //Public post delete method
           await publishEvent('post.deleted',{
            postId:post._id.toString(),
            userId:req.user.userId,
            mediaIds:post.mediaIds
           })


        await invalidatePostCache(req,req.params.id);

        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        res.status(200).json({
            success: true,
            message: 'Post deleted successfully'
        });
    } catch (error) {
        logger.error(`Error deleting post: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Error deleting post'
        });
    }
};  