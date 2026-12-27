import { moderateChat } from "../utils/gemini.js";
import {ChatMessage} from  "../models/chat.model.js"
import {broadcastToMatch} from "../ws/hub.js"

export const postChat = async(req,res)=>{
    try{
        const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
        if(!text){
            return res.status(400).json({
                message:"Empty message received",
                success:false
            })
        }
        if(text.length > 300){
            return res.status(400).json({
                message:"Message cannot exceed 300 characters",
                success:false
            })
        }
        const modallow = await moderateChat(text);
        if(!modallow.allowed){
            return res.status(422).json({
                message:modallow.reason,
                success:false
            })
        }
        const chat = await ChatMessage.create({
            matchId:req.params.id,
            userId:req.id,
            userName:req.user.name,
            text
        });
        broadcastToMatch(req.params.id,{type:"chat",chat});
        res.status(201).json({ chat, success: true });
    }catch(err){
        return res.status(500).json({
            message:"Server error",
            success:false
        })
    }
}

export const getChatMessages = async(req,res)=>{
    try{
        const messages = await ChatMessage.find({matchId:req.params.id}).sort({createdAt:-1}).limit(50).lean()
        return res.status(200).json({
            messages: messages.reverse(),
            success: true
        })
    }catch(err){
        return res.status(500).json({
            message:"Server error",
            success:false
        })
    }
}