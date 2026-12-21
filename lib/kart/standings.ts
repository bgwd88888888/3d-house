import { LAPS, type Mode } from "./grid";
import { awardPoints, cupOrder, type Result } from "./race";
import type { Track } from "./track";

export function standings(result: Result, mode: Mode, scores: number[], final: boolean, track: Track) {
  const cup = mode === "cup";
  const points = cup ? awardPoints(result.order, scores) : scores;
  const order = cup ? cupOrder(result.order, points) : result.order;
  const overall = order.findIndex(car => car.id === 0) + 1;
  const medal = track.circuit.medals.findIndex(goal => result.bestLap <= goal);
  const podium = mode === "trial" ? medal >= 0 : (cup && final ? overall : result.place) <= 3;
  const rows = order.map(car => ({
    id: car.id, paint: car.paint, finish: car.finish, points: points[car.id],
    rank: result.order.indexOf(car) + 1, remaining: Math.max(0, Math.ceil(track.length * LAPS - car.distance)),
  }));
  return { points, overall, rows, medal, podium };
}
