import express from 'express';
import {searchPostController} from '../controller/search-controller.js';
import { authenticateRequest } from '../middleware/authMiddleware.js';
const searchRouter= express.Router();

searchRouter.get('/posts', authenticateRequest, searchPostController);

export default searchRouter;
