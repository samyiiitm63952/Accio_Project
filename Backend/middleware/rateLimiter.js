import {rateLimit} from "express-rate-limit"
export const chatRateLimiter = rateLimit({
	windowMs: 10*1000, // 15 minutes
	limit: 5, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
	statusCode:429,
    keyGenerator: (req) => req.id,
    message: {
        message:"Too many message, slow down",
        success: false
    }
})

