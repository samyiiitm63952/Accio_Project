export const formatOvers = (legalBalls)=>{
  const completedovers = Math.floor(legalBalls/6);
  const remainingballs = legalBalls%6;
  return `${completedovers}.${remainingballs}`
}

export const Scoreboard = (balls=[])=>{
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for(const ball of balls){
    runs += (ball.runsOffBat?? 0)+(ball.extras??0);
    if(ball.isWicket) wickets +=1;
    if(ball.isLegal) legalBalls +=1;
  }
  const oversValue = legalBalls /6;
  const runRate = oversValue > 0? Number((runs/oversValue).toFixed(2)):0;
  return {
    runs,
    wickets,
    legalBalls,
    overs:formatOvers(legalBalls),
    runRate
  }
}