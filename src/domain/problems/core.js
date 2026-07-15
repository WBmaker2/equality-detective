import { problem, side } from '../problem-schema.js';

export const CORE_PROBLEMS = Object.freeze([
  problem({
    id: 'core-judge-1', level: 'core', kind: 'judge',
    left: side(28, '+', 14), right: side(20, '+', 22), choices: [true, false], answer: true,
  }),
  problem({
    id: 'core-judge-2', level: 'core', kind: 'judge',
    left: side(35, '-', 16), right: side(10, '+', 10), choices: [true, false], answer: false,
  }),
  problem({
    id: 'core-judge-3', level: 'core', kind: 'judge',
    left: side(18, '+', 17), right: side(40, '-', 5), choices: [true, false], answer: true,
  }),
  problem({
    id: 'core-judge-4', level: 'core', kind: 'judge',
    left: side(52, '-', 24), right: side(13, '+', 16), choices: [true, false], answer: false,
  }),
  problem({
    id: 'core-fill-1', level: 'core', kind: 'fill',
    left: side(null, '+', 15), right: side(28, '+', 14), slot: 'left.first',
    choices: [26, 27, 28], answer: 27,
  }),
  problem({
    id: 'core-fill-2', level: 'core', kind: 'fill',
    left: side(46, '-', null), right: side(19, '+', 8), slot: 'left.second',
    choices: [18, 19, 20], answer: 19,
  }),
  problem({
    id: 'core-fill-3', level: 'core', kind: 'fill',
    left: side(18, '+', null), right: side(25, '+', 16), slot: 'left.second',
    choices: [22, 23, 24], answer: 23,
  }),
  problem({
    id: 'core-fill-4', level: 'core', kind: 'fill',
    left: side(null, '-', 12), right: side(17, '+', 19), slot: 'left.first',
    choices: [47, 48, 49], answer: 48,
  }),
  problem({
    id: 'core-repair-1', level: 'core', kind: 'repair',
    left: side(39, '+', 14), right: side(30, '+', 22), slot: 'right.second',
    choices: [22, 23, 24], answer: 23,
  }),
  problem({
    id: 'core-repair-2', level: 'core', kind: 'repair',
    left: side(54, '-', 25), right: side(14, '+', 14), slot: 'right.second',
    choices: [14, 15, 16], answer: 15,
  }),
  problem({
    id: 'core-repair-3', level: 'core', kind: 'repair',
    left: side(44, '-', 17), right: side(12, '+', 14), slot: 'right.second',
    choices: [14, 15, 16], answer: 15,
  }),
  problem({
    id: 'core-repair-4', level: 'core', kind: 'repair',
    left: side(26, '+', 19), right: side(60, '-', 14), slot: 'right.second',
    choices: [14, 15, 16], answer: 15,
  }),
]);
