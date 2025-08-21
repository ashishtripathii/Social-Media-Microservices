import jwt from 'jsonwebtoken';
import crypto from 'crypto'; 
import RefreshToken from '../models/RefreshToken.js';   



export const generateTokens = async(user) => {
    const accessToken = jwt.sign({ userId: user._id, username: user.username }, process.env.JWT_SECRET, {
        expiresIn: '1h'
    });
   const refreshToken = crypto.randomBytes(64).toString('hex');
   const expiresAt = new Date();
   expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

    await RefreshToken.create({ token: refreshToken, user: user._id, expiresAt });

    // Store the refresh token in Redis or any other storage if needed
    // await redisClient.set(`refreshToken:${user._id}`, refreshToken, 'EX', 60 * 60 * 24 * 7); 
    return { accessToken, refreshToken };
};

