import Joi from 'joi';


export const validateCreatePost=(data)=>{
    const schema=Joi.object({
        content:Joi.string().min(3).max(500).required(),
        mediaIds:Joi.array().items(Joi.string().length(24)).required()
    });

   return schema.validate(data);
} 

