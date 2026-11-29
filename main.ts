// Entry point: solves every cube of the set in one run.
// Reads /input/<id>/cube.txt (or $MAKEFUN_INPUT_DIR), writes
// /output/<id>/solution.txt (or $MAKEFUN_OUTPUT_DIR), creating the directory.
// Node 22, no dependencies, no network, no clock: the search is budgeted by
// node count, so two runs write the same bytes. Each cube is solved twice --
// directly, and via its inverse (whose solution, inverted, solves the cube
// and often comes out shorter) -- and the shorter answer is kept.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solveCube } from './solver.mjs';

// Node budget per cube, split evenly between the cube and its inverse. The
// whole set shares one 60s wall; the table build takes a few seconds and each
// cube spends at most this many search nodes, so the run stays well inside
// the budget on one CPU.
const NODES_PER_CUBE = 30000000;
const P2_CAP = 40000;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The inverse of a move list: reverse the order and invert each move (a
// quarter turn becomes the opposite quarter turn, a half turn stays).
function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    const p = m % 3;
    out[i] = p === 1 ? m : m + (p === 0 ? 2 : -2);
  }
  return out;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const half = (NODES_PER_CUBE / 2) | 0;
  const direct = solveCube(cube, { nodes: half, p2Cap: P2_CAP });
  if (direct === null) throw new Error(`${id}: no solution found`);
  const invMoves = solveCube(cube.inverse(), { nodes: NODES_PER_CUBE - half, p2Cap: P2_CAP });
  let moves = direct;
  if (invMoves !== null && invMoves.length < direct.length) moves = invertMoves(invMoves);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
