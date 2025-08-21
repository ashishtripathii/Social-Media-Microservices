import RefreshToken from "../models/RefreshToken.js";
import User from "../models/User.js";
import { generateTokens } from "../utils/generateToken.js";
import logger from "../utils/logger.js"
import { validateRegistration,validateLogin } from "../utils/validation.js"

//User registration

export const registerUser=async(req,res)=>{
    logger.info('Registration endpoint hit...')
    try {

        //Validate the Schema(Request Body)
        const {error}=validateRegistration(req.body);

        if(error)
        {
            logger.warn('Validation error',error.details[0].message);

            return res.staus(400).json({
                success:false,
                message:error.details[0].message
            });
        }

        const {username,password,email}=req.body;

        let user=await User.findOne({$or:[{username},{email}]});
        if(user)
        {
            logger.warn('User already exists');
            return res.status(400).json({
                success:false,
                message:'User already exists'
            });
        }

        //Create a new user
        user=new User({
            username,
            password,
            email
        });

        await user.save();

        logger.info('User registered successfully');

        const {accessToken, refreshToken}=await generateTokens(user);

        return res.status(201).json({
            success:true,
            message:'User registered successfully',
            accessToken,
            refreshToken
        });

    } catch (error) {
        logger.error('Error registering user', error);
        return res.status(500).json({
            success:false,
            message:'Internal server error'
        });
    }
}

//User login
export const loginUser=async(req,res)=>{
    logger.info('Login Edpoint hit....');
    try {
        const {error}=validateLogin(req.body);

        
        if(error)
        {
            logger.warn('Validation error',error.details[0].message);

            return res.staus(400).json({
                success:false,
                message:error.details[0].message
            });
        }

        const {password,email}=req.body;

        const user=await User.findOne({email});

        if(!user)
        {
            logger.warn('User not found');
            return res.status(404).json({
                success:false,
                message:'User not found'
            });
        }

        //Check password
        const isMatch=await user.comparePassword(password);
        if(!isMatch)
        {
            logger.warn('Invalid credentials');
            return res.status(401).json({
                success:false,
                message:'Invalid credentials'
            });
        }

        const {accessToken, refreshToken}=await generateTokens(user);

        logger.info('User logged in successfully');

        return res.status(200).json({
            success:true,
            message:'User logged in successfully',
            accessToken,
            refreshToken,
            userId:user._id,
        });

    } catch (error) {
      logger.error('Login error occurred', error);
        return res.status(500).json({
            success:false,
            message:'Internal server error'
        });        
    }
}


//refresh token
export const refreshTokenForUser=async (req,res) => {
    logger.info('Refresh token endpoint hit...');
    try {

        const {refreshToken}=req.body;
        
        if(!refreshToken)
        {
            logger.warn("Refresh token missing...");
           return res.status(400).json({
            success:false,
            message:"Refresh token is missing"
        });
        }

        const storedToken=await RefreshToken.findOne({token:refreshToken});

        if(!storedToken || storedToken.expiresAt < new Date())
        {
            logger.warn("Invalid or expired refresh token");
            return res.status(401).json({
            success:false,
            message:"Invalid or expired refresh token"
        });
        }

        const user=await User.findById(storedToken.user);

        if(!user)
        {
            logger.warn("User not found");
            return res.status(404).json({
                success:false,
                message:"User not found"
            });
        }

        const {accessToken:newAccessToken, refreshToken:newRefreshToken}=await generateTokens(user);

        //delete old refresh token
        await RefreshToken.deleteOne({_id:storedToken._id});

        return res.status(200).json({
            success:true,
            message:"Tokens refreshed successfully",
            accessToken:newAccessToken,
            refreshToken:newRefreshToken
        }); 

    } catch (error) {
        logger.error('Refresh token generation error occurred', error);
        res.status(500).json({
            success:false,
            message:"Internal Server error"
        })
    }
}


//logout

export const logoutUser=async (req,res) => {
    logger.info('Logout user end point hit ...')

    try {

        const {refreshToken}=req.body;

        if(!refreshToken)
        {
            logger.warn("Refresh token missing...");
           return res.status(400).json({
            success:false,
            message:"Refresh token is missing"
        });
        }

        await RefreshToken.deleteOne({token:refreshToken});

        logger.info('User logged out successfully');

        return res.status(200).json({
            success:true,
            message:"User logged out successfully"
        });        
    } catch (error) {
          logger.error('Error while logging out', error);
        res.status(500).json({
            success:false,
            message:"Internal Server error"
        })        
    }
}
