"""Canonical landmarks. +X to the character's right, Y up, -Z forward."""
import numpy as np
from scipy.spatial.transform import Rotation


CHAINS = ("Hip", "Knee", "Ankle", "Toe", "Shoulder", "Elbow", "Wrist")
CMU = ("UpLeg", "Leg", "Foot", "ToeBase", "Arm", "ForeArm", "Hand")
BANDAI = ("UpperLeg", "LowerLeg", "Foot", "Toes", "UpperArm", "LowerArm", "Hand")


def unit(vectors):
    return vectors / np.maximum(np.linalg.norm(vectors, axis=-1, keepdims=True), 1e-7)


def horizontal(vec):
    return vec * np.array([1., 0., 1.])


def yaw_of(right):
    return np.unwrap(np.arctan2(-right[:, 2], right[:, 0]))


def facing(yaw):
    return Rotation.from_euler("Y", yaw)


def aliases(names):
    labels = {key: key for key in ("Hips", "Neck", "Head")}
    for word, side in (("Left", "L"), ("Right", "R")):
        if "joint_Root" in names:
            source = (name + "_" + side for name in BANDAI)
        elif "LowerBack" in names:
            source = (word + name for name in CMU)
        else:
            source = (word + name for name in CHAINS)
        for target, key in zip(CHAINS, source):
            labels[target + side] = key
    return labels


def landmarks(take):
    """Normalise limb lengths to the rider, retaining the actor's weight shifts."""
    raw = {name: take.position[label] for name, label in aliases(take.position).items()}
    length = sum(np.linalg.norm(raw[a+"R"] - raw[b+"R"], axis=-1).mean()
                 for a, b in (("Hip", "Knee"), ("Knee", "Ankle")))
    pos = {name: track * (.866 / length) for name, track in raw.items()}
    pos["Centre"] = (pos["HipL"] + pos["HipR"]) * .5
    pos["Collar"] = (pos["ShoulderL"] + pos["ShoulderR"]) * .5
    return pos


def bearing(pos):
    right = unit(horizontal(pos["HipR"] - pos["HipL"]))
    arms = unit(horizontal(pos["ShoulderR"] - pos["ShoulderL"]))
    return yaw_of(right * .55 + arms * .45)
