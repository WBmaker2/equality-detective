import { problem, side } from '../problem-schema.js';

export const CHALLENGE_PROBLEMS = Object.freeze([
  problem({
    id: 'challenge-judge-1', level: 'challenge', kind: 'judge',
    left: side(68, '-', 27), right: side(20, '+', 21), choices: [true, false], answer: true,
  }),
  problem({
    id: 'challenge-judge-2', level: 'challenge', kind: 'judge',
    left: side(73, '-', 28), right: side(20, '+', 26), choices: [true, false], answer: false,
  }),
  problem({
    id: 'challenge-judge-3', level: 'challenge', kind: 'judge',
    left: side(84, '-', 39), right: side(17, '+', 28), choices: [true, false], answer: true,
  }),
  problem({
    id: 'challenge-judge-4', level: 'challenge', kind: 'judge',
    left: side(56, '+', 27), right: side(95, '-', 11), choices: [true, false], answer: false,
  }),
  problem({
    id: 'challenge-fill-1', level: 'challenge', kind: 'fill',
    left: side(null, '-', 24), right: side(18, '+', 17), slot: 'left.first',
    choices: [58, 59, 60], answer: 59,
  }),
  problem({
    id: 'challenge-fill-2', level: 'challenge', kind: 'fill',
    left: side(90, '-', null), right: side(32, '+', 21), slot: 'left.second',
    choices: [36, 37, 38], answer: 37,
  }),
  problem({
    id: 'challenge-fill-3', level: 'challenge', kind: 'fill',
    left: side(null, '-', 36), right: side(27, '+', 18), slot: 'left.first',
    choices: [80, 81, 82], answer: 81,
  }),
  problem({
    id: 'challenge-fill-4', level: 'challenge', kind: 'fill',
    left: side(92, '-', null), right: side(24, '+', 17), slot: 'left.second',
    choices: [50, 51, 52], answer: 51,
  }),
  problem({
    id: 'challenge-repair-1', level: 'challenge', kind: 'repair',
    left: side(76, '-', 38), right: side(19, '+', 20), slot: 'right.second',
    choices: [18, 19, 20], answer: 19,
  }),
  problem({
    id: 'challenge-repair-2', level: 'challenge', kind: 'repair',
    left: side(47, '+', 28), right: side(90, '-', 14), slot: 'right.second',
    choices: [14, 15, 16], answer: 15,
  }),
  problem({
    id: 'challenge-repair-3', level: 'challenge', kind: 'repair',
    left: side(63, '+', 26), right: side(97, '-', 9), slot: 'right.second',
    choices: [7, 8, 9], answer: 8,
  }),
  problem({
    id: 'challenge-repair-4', level: 'challenge', kind: 'repair',
    left: side(88, '-', 29), right: side(34, '+', 24), slot: 'right.second',
    choices: [24, 25, 26], answer: 25,
  }),
]);
