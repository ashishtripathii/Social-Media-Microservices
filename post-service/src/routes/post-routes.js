import express from 'express';
import {createPost,getAllPosts,getSinglePost,deletePost} from '../controller/post-controller.js'
import { authenticateRequest } from '../middleware/authMiddleware.js';
const postRouter=express.Router();

postRouter.post('/create-post',authenticateRequest, createPost);
postRouter.get('/all-posts',authenticateRequest,getAllPosts);   
postRouter.get('/:id',authenticateRequest,getSinglePost);
postRouter.delete('/:id',authenticateRequest,deletePost);


export default postRouter;