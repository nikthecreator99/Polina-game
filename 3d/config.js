export const finish = 108;
export const path = z => 3 * Math.sin(z * .103);
export const channels = [[23,29], [64,70], [77,82]];
export const bridgeX = i => path((channels[i][0] + channels[i][1]) / 2);
export const blocks = [[9,0],[16,-1.5],[35,1],[42,0],[56,2],[90,0],[94,-2]];
export const fences = [[13,1],[37,-1],[51,1],[87,-1]];
export const flags = [32,73];
export const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));

