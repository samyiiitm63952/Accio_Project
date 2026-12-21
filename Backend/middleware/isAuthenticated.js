import {User} from "../models/user.model.js"
import jwt from "jsonwebtoken"

export const isAuthenticated = async(req,res,next)=>{
    try{
        const authHeader = req.headers.authorization || "";
        const [scheme,token] = authHeader.split(" ");

        if(scheme !== "Bearer" || !token){
            return res.status(401).json({
                message:"Bearer token Chahiye",
                success:false
            })
        }

        const decoded = jwt.verify(token,process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if(!user){
            return res.status(401).json({
                message:"User not found",
                success:false
            })
        }
        req.user = user;
        req.id = user._id.toString();
        next();

    }catch(err){
        return res.status(401).json({
            message:"Authentication Failed",
            success:false
        })
    }
}

export const requireAdmin = (req,res,next)=>{
    if(req.user?.role !=="admin"){
        return res.status(403).json({
            message:"Only admins are allowed",
            success:false
        })
    }
    next();
}