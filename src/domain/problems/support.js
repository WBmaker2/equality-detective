import { problem, side } from '../problem-schema.js';

export const SUPPORT_PROBLEMS = Object.freeze([
  problem({
    id: 'support-judge-1', level: 'support', kind: 'judge',
    left: side(5, '+', 3), right: side(8), choices: [true, false], answer: true,
  }),
  problem({
    id: 'support-judge-2', level: 'support', kind: 'judge',
    left: side(7), right: side(5, '+', 3), choices: [true, false], answer: false,
  }),
  problem({
    id: 'support-judge-3', level: 'support', kind: 'judge',
    left: side(9), right: side(4, '+', 5), choices: [true, false], answer: true,
  }),
  problem({
    id: 'support-judge-4', level: 'support', kind: 'judge',
    left: side(6, '+', 5), right: side(12), choices: [true, false], answer: false,
  }),
  problem({
    id: 'support-fill-1', level: 'support', kind: 'fill',
    left: side(3, '+', null), right: side(7), slot: 'left.second',
    choices: [3, 4, 5], answer: 4,
  }),
  problem({
    id: 'support-fill-2', level: 'support', kind: 'fill',
    left: side(null), right: side(6, '+', 2), slot: 'left.first',
    choices: [7, 8, 9], answer: 8,
  }),
  problem({
    id: 'support-fill-3', level: 'support', kind: 'fill',
    left: side(2, '+', null), right: side(9), slot: 'left.second',
    choices: [6, 7, 8], answer: 7,
  }),
  problem({
    id: 'support-fill-4', level: 'support', kind: 'fill',
    left: side(null), right: side(9, '+', 4), slot: 'left.first',
    choices: [12, 13, 14], answer: 13,
  }),
  problem({
    id: 'support-repair-1', level: 'support', kind: 'repair',
    left: side(4, '+', 3), right: side(9), slot: 'right.first',
    choices: [7, 8, 9], answer: 7,
  }),
  problem({
    id: 'support-repair-2', level: 'support', kind: 'repair',
    left: side(10), right: side(6, '+', 3), slot: 'right.second',
    choices: [3, 4, 5], answer: 4,
  }),
  problem({
    id: 'support-repair-3', level: 'support', kind: 'repair',
    left: side(6, '+', 2), right: side(10), slot: 'right.first',
    choices: [8, 9, 10], answer: 8,
  }),
  problem({
    id: 'support-repair-4', level: 'support', kind: 'repair',
    left: side(14), right: side(8, '+', 5), slot: 'right.second',
    choices: [5, 6, 7], answer: 6,
  }),
]);
