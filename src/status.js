const statusZh = {
  Finished: '完赛', Collision: '碰撞', 'Collision damage': '碰撞受损', Disqualified: '取消成绩', Accident: '事故', Brakes: '刹车故障',
  Gearbox: '变速箱故障', 'Spun off': '打滑冲出赛道', 'Fuel pressure': '燃油压力故障', Engine: '引擎故障', 'Power unit': '动力单元故障',
  'Puncture damage': '爆胎受损', Hydraulics: '液压故障', 'Illegal skid block wear': '底板磨损超限', 'Misled stewards': '误导赛事干事'
};
export const raceStatus = (status, t) => {
  if (!status) return status;
  const laps = /^\+(\d+) Laps?$/.exec(status);
  return laps ? t(status, `落后 ${laps[1]} 圈`) : t(status, statusZh[status] || status);
};
