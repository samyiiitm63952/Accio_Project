import {rateLimit} from "express-rate-limit"
export const chatRateLimiter = rateLimit({
	windowMs: 10*1000, 
	limit: 5, 
	statusCode:429,
    keyGenerator: (req) => req.id,
    message: {
        message:"Too many message, slow down",
        success: false
    }
})

