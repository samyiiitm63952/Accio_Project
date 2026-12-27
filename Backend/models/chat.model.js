import mongoose from "mongoose"
const chatSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true,
        index: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    userName: {
        type: String,
        required: true,
        maxlength: 300
    },
    userAvatar: {
        type: String,
        default: ""
    },
    text: { 
        type: String,
        required: true,
        trim: true,
        maxlength: 300 
    }
}, { timestamps: true })

export const ChatMessage = mongoose.model("ChatMessage", chatSchema)