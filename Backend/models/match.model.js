import mongoose from "mongoose";
const matchSchema = new mongoose.Schema({
    matchId:{
        type:String,
        unique: true,
        required:true
    },
    title:{
        type:String,
        required:true
    },
    teamA:{
        type:String,
        required:true
    },
    teamB:{
        type:String,
        required:true
    },
    status:{
        type:String,
        enum:["upcoming","live","completed"],
        default:"live"
    },
    currentInnings:{
        type:Number,
        enum:[1,2],
        default:1
    },
    loopCount:{
        type:Number,
        default:1
    },
    totalOvers:{
        type:Number,
        default:5
    },
    loopStartSeq:{
        type:Number,
        default:0
    },
    lastInningsSummary:{
        type:mongoose.Schema.Types.Mixed,
        default:null
    }
},{timestamps:true});

export const Match = mongoose.model("Match",matchSchema);