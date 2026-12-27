import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import { Prediction } from "../models/prediction.model.js";

const VALID_BUCKETS = ["0-5", "6-10", "11+"];

export const getBucketForRuns = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

export const calculatePredictionPoints = (predictedBucket, actualRuns) => {
  const actualBucket = getBucketForRuns(actualRuns);
  if (predictedBucket === actualBucket) return 10;

  const diff = Math.abs(
    VALID_BUCKETS.indexOf(predictedBucket) - VALID_BUCKETS.indexOf(actualBucket)
  );
  return diff === 1 ? 3 : 0;
};

export const scoreOverPredictions = async (matchId, innings, over, overRuns) => {
  const pending = await Prediction.find({ matchId, innings, over, points: null });
  if (pending.length === 0) return;

  await Promise.all(
    pending.map((pred) => {
      pred.points = calculatePredictionPoints(pred.bucket, overRuns);
      return pred.save();
    })
  );
};

export const createPrediction = async (req, res) => {
  try {
    const matchId = req.params.id;
    const { innings, over, bucket } = req.body || {};

    const inningsNum = Number(innings);
    const overNum = Number(over);

    if (
      ![1, 2].includes(inningsNum) ||
      !Number.isInteger(overNum) ||
      overNum < 0 ||
      !VALID_BUCKETS.includes(bucket)
    ) {
      return res.status(400).json({
        message: "Valid innings (1|2), integer over (>=0), and bucket (0-5|6-10|11+) required",
        success: false,
      });
    }

    const match = await Match.findOne({ matchId }).lean();
    if (!match) {
      return res.status(404).json({ message: `Match '${matchId}' not found`, success: false });
    }

    if (overNum >= (match.totalOvers || 5)) {
      return res.status(400).json({
        message: `Over must be less than totalOvers (${match.totalOvers || 5})`,
        success: false,
      });
    }

    if (inningsNum < match.currentInnings) {
      return res.status(409).json({
        message: "Innings has already finished; predictions are locked",
        success: false,
      });
    }

    // Lock check: if any delivery in this over has arrived in the active loop, lock predictions
    const overStarted = await Ball.exists({
      matchId,
      innings: inningsNum,
      over: overNum,
      seq: { $gte: match.loopStartSeq ?? 0 },
    });

    if (overStarted) {
      return res.status(409).json({
        message: "Over has already started; predictions are locked",
        success: false,
      });
    }

    const prediction = await Prediction.create({
      matchId,
      userId: req.id,
      innings: inningsNum,
      over: overNum,
      bucket,
    });

    return res.status(201).json({ prediction, success: true });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already predicted for this over",
        success: false,
      });
    }
    console.error(error);
    return res.status(500).json({ message: "Failed to save prediction", success: false });
  }
};

export const getLeaderboard = async (req, res) => {
  try {
    const matchId = req.params.id;

    const entries = await Prediction.aggregate([
      { $match: { matchId, points: { $ne: null } } },
      { $group: { _id: "$userId", points: { $sum: "$points" } } },
      { $sort: { points: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: { $ifNull: ["$user.name", "Fan"] },
          points: 1,
        },
      },
    ]);

    const leaderboard = entries.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));

    return res.status(200).json({ leaderboard, success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch leaderboard", success: false });
  }
};