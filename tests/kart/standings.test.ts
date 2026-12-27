import assert from "node:assert/strict";
import { test } from "node:test";
import { CIRCUITS } from "../../lib/kart/circuits";
import { LAPS, NEUTRAL } from "../../lib/kart/grid";
import { Race, raceResult, rank } from "../../lib/kart/race";
import { raceLine } from "../../lib/kart/rivals";
import { standings } from "../../lib/kart/standings";
import { Track } from "../../lib/kart/track";

const track = new Track(CIRCUITS[0]);

test("the final podium follows the total points, earlier rounds celebrate the heat", () => {
  const race = new Race({ track, kart: 0, mode: "cup", level: 1 });
  race.cars.forEach((car, i) => { car.finish = i + 60; });
  race.player.finish = 64.5;
  const result = raceResult(race);
  const scores = [24, 2, 4, 6, 8, 10, 12, 18];
  assert.equal(result.place, 5);
  assert.equal(standings(result, "cup", scores, false, track).podium, false);
  const final = standings(result, "cup", scores, true, track);
  assert.equal(final.overall, 1);
  assert.equal(final.podium, true);
  assert.equal(final.rows[0].rank, 5);
  assert.equal(final.rows[0].points, 28);
  assert.equal(scores[0], 24);
  race.player.finish = 59;
  const win = standings(raceResult(race), "cup", [2, 24, 18, 14, 10, 8, 6, 4], true, track);
  assert.ok(win.overall > 3 && !win.podium);
});

test("the distance to the line excludes the winner's overshoot", () => {
  const race = new Race({ track, kart: 0, mode: "race", level: 1 });
  race.player.finish = 58.8;
  race.player.distance = LAPS * track.length + 0.45;
  race.cars[1].distance = LAPS * track.length - 2.92;
  const table = standings(raceResult(race), "race", [], false, track);
  assert.equal(table.rows[1].remaining, 3);
});

test("only professional rivals respond to the gap and never exceed master target pace", () => {
  const race = new Race({ track, kart: 0, mode: "race", level: 1 });
  const rival = race.cars[1];
  const pace = (level: number, gap: number) => {
    race.player.distance = rival.distance + gap;
    return raceLine(track, rival, race.cars, level).pace;
  };
  for (const level of [0, 2]) assert.equal(pace(level, -200), pace(level, 200));
  assert.ok(pace(0, 0) < pace(1, -200));
  assert.ok(pace(1, -200) < pace(1, 0) && pace(1, 0) < pace(1, 200));
  assert.ok(pace(1, 200) <= pace(2, 200));
});

test("throttle alone finishes behind all professional opponents on every course", () => {
  const input = { ...NEUTRAL, gas: true };
  for (const circuit of CIRCUITS) {
    const race = new Race({ track: new Track(circuit), mode: "race", level: 1, kart: 0 });
    while (!race.player.finish && race.time < LAPS * race.track.length / 15) race.step(input);
    assert.ok(race.cars.every(car => car.finish));
    assert.equal(rank(race.cars).at(-1), race.player);
  }
});
