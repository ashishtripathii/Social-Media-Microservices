import express from 'express';
const identityRouter = express.Router();
import  { registerUser,loginUser,refreshTokenForUser,logoutUser} from '../controllers/identity-controller.js';   


identityRouter.post('/register', registerUser);
identityRouter.post('/login', loginUser);
identityRouter.post('/refresh-token',refreshTokenForUser);
identityRouter.post('/logout',logoutUser);

export default identityRouter;

