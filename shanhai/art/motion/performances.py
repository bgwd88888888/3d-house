"""Cut the selected takes and align strides and the three strike windows."""
from functools import lru_cache
from pathlib import Path
import argparse
import json
import numpy as np
from capture import read_bvh
from joints import landmarks
from retarget import reflect, tracks, sample


@lru_cache(maxsize=3)
def source(file):
    take = read_bvh(file)
    return landmarks(take), take.fps


def clip(folder, stem, angles, knots, count, loop=False, jump=False):
    pos, rate = source(folder / (stem + ".bvh"))
    values = tracks(pos, rate, knots[0][1], knots[-1][1], angles, jump)
    return sample(values, knots, count, loop)


def cycle(folder, file, yaw, start, other, end):
    return clip(folder, file, yaw, [(0, start), (.5, other), (1, end)], 60, loop=True)


def alternate(clip):
    frames = np.roll(reflect(clip)[:-1], len(clip)//2, axis=0)
    return np.concatenate([frames, frames[:1]])


def strides(folder):
    walk = cycle(folder, "dataset-1_walk_feminine_001", 180, 77, 97, 116)
    natural = cycle(folder, "dataset-1_walk_normal_001", 180, 64, 81, 96)
    run = cycle(folder, "127_07", 2, 45, 85, 127)
    corner = cycle(folder, "127_15", "curve", 48, 81, 121)
    side = cycle(folder, "Neutral_SR", -1, 2741, 2765, 2778)
    retreat = cycle(folder, "Neutral_BR", 36, 534, 555, 574)
    # Preferring the camera-facing part of the stride also removes asymmetric
    # marker drift. Keep a smaller real left/right difference in the final gait.
    return {
        "walking": walk*.643 + natural*.357,
        "running": run*.69 + alternate(run)*.31,
        "left_turn": corner,
        "right_turn": alternate(corner),
        "right": side,
        "left": alternate(side),
        "back": retreat*.627 + alternate(retreat)*.373,
    }


def gestures(folder):
    still = clip(folder, "Neutral_ID", -170, [(0, 353), (1, 738)], 200, loop=True)
    stop = clip(folder, "127_05", 225, [(0, 66), (.38, 122), (.54, 145), (1, 217)], 52)
    # Remove the drift of the performer coming to rest, not the dip or the turn.
    stop[:, 0, :3:2] *= .6
    leap = clip(folder, "127_25", 36, [(0, 51), (.19, 70), (.5, 96), (.9, 132), (1, 143)], 54, jump=True)
    return {"still": still, "brake": stop, "reverse_brake": reflect(stop), "vault": leap}


def defence(folder):
    brace = clip(folder, "02_07", 143, [(0, 1208), (.63, 1247), (1, 1282)], 36)
    duck = clip(folder, "128_04", 179, [(0, 54), (.36, 82), (.56, 96), (1, 132)], 48)
    slip = clip(folder, "127_13", 184, [(0, 31), (.46, 64), (.71, 79), (1, 118)], 48)
    return {"brace": brace, "duck": duck, "slip_left": slip, "slip_right": reflect(slip)}


def ceremony(folder):
    # Use the performer's spine, head and clavicles for the bow. The wrists
    # retain the forward, two-handed position of a sword salute.
    bow = clip(folder, "dataset-1_bow_feminine_001", 141,
               [(0, 13), (.31, 37), (.51, 68), (.69, 85), (1, 124)], 105)
    hands = clip(folder, "12_04", "curve", [(0, 5893), (.5, 6139), (1, 6358)], 105)
    bow[:, 4:8] = hands[:, 4:8]
    # A slow change of balance. Preserve the measured shoulder line as the
    # character's own controller takes care of banking and sword placement.
    glide = clip(folder, "12_04", "curve", [(0, 8614), (.6, 9209), (1, 9558)], 218, loop=True)
    return {"salute": bow, "balance": glide}


def sword(folder):
    # Map the moment the actor's wrist crosses the target plane to the damage frame.
    motions = {
        "willow": ("02_08", 116, [(0, 453), (.145, 470), (.346, 530), (.545, 568), (1, 593)]),
        "returning": ("02_08", 111, [(0, 586), (.122, 607), (.326, 647), (.571, 707), (1, 743)]),
        "cleave": ("dataset-1_slash_normal_001", 197, [(0, 51), (.17, 62), (.367, 71), (.542, 76), (1, 89)]),
        "ascend": ("dataset-1_slash_normal_002", 185, [(0, 41), (.18, 49), (.415, 59), (.57, 65), (1, 84)]),
    }
    return {key: clip(folder, *recipe, 60) for key, recipe in motions.items()}


def bake(directory):
    groups = {**strides(directory), **gestures(directory), **defence(directory),
              **ceremony(directory), **sword(directory)}
    return {key: value.reshape(-1).round(6).tolist() for key, value in groups.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("captures", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(bake(args.captures), allow_nan=False))
