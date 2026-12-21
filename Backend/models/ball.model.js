import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      required: true,
    },
    innings: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    over: {
      type: Number,
      required: true,
      min: 0,
    },
    ballInOver: {
      type: Number,
      required: true,
      min: 1,
    },
    batsman: {
      type: String,
      required: true,
    },
    bowler: {
      type: String,
      required: true,
    },
    runsOffBat: {
      type: Number,
      default: 0,
      min: 0,
    },
    extras: {
      type: Number,
      default: 0,
      min: 0,
    },
    isLegal: {
      type: Boolean,
      default: true,
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    commentary: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

export const Ball = mongoose.models.Ball || mongoose.model("Ball", ballSchema);
