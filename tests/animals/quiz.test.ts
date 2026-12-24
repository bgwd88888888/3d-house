import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { animalGroups, animals } from "../../lib/animalCards";
import { createAnimalRound, getAnimalFeedback } from "../../lib/animalQuiz";

test("each animal has a distinct card, portrait, prompt and both card sounds", () => {
  assert.equal(animalGroups.length, 10);
  assert.ok(animalGroups.every((group) => group.animals.length === 6));
  assert.equal(new Set(animals.map((animal) => animal.id)).size, 60);
  assert.equal(new Set(animals.map((animal) => animal.name)).size, 60);
  for (const { id, audio, mobilePicture } of animals) {
    const pictures = ["pictures", "portraits"];
    if (mobilePicture) pictures.push("mobile");
    for (const folder of pictures) assert.ok(existsSync(`public/animals/${folder}/${id}.webp`), id);
    for (const folder of ["names", audio, "questions"]) assert.ok(existsSync(`public/animals/${folder}/${id}.mp3`), id);
  }
});

test("spoken feedback names the selected animal and does not reveal the answer on a retry", () => {
  for (const [index, pick] of animals.entries()) {
    const other = animals[(index + 1) % animals.length];
    const correct = getAnimalFeedback(pick, pick);
    const retry = getAnimalFeedback(other, pick);
    assert.equal(correct.result, "correct");
    assert.equal(retry.result, "retry");
    assert.ok(!retry.message.includes(other.name));
    for (const feedback of [correct, retry]) {
      assert.ok(feedback.message.includes(pick.name));
      assert.equal(feedback.clip, `${feedback.result}/${pick.id}`);
      assert.ok(existsSync(`public/animals/cues/${feedback.clip}.mp3`), feedback.clip);
    }
  }
});

test("nine different options include exactly one answer without changing card order", () => {
  const before = [...animals];
  for (const value of [0, 0.5, 0.9999]) {
    const { choices, target } = createAnimalRound(animals, undefined, () => value);
    assert.equal(choices.length, 9);
    assert.equal(new Set(choices).size, 9);
    assert.ok(choices.includes(target));
    assert.deepEqual(animals, before);
  }
});

test("the previous answer can appear in the grid but cannot be the next answer", () => {
  const previous = animals[0];
  const { choices, target } = createAnimalRound(animals, previous, () => 0);
  assert.ok(choices.includes(previous));
  assert.notEqual(target, previous);
});
