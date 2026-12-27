import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
    name :{
        type:String,
        required:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true
    },
    phoneNumber:{
        type:String,
        required:false,
    },
    password:{
        type:String,
        required:true,
        select:false
    },
    role:{
        type:String,
        enum:['fan','admin'],
        default:'fan',
        required:true,
    },
    profilePhoto:{
        type:String,
        default:"",
        maxlength:300000,
    }
},{timestamps:true})

export const User = mongoose.model("User",userSchema);