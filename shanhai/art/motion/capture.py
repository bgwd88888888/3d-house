"""Read BVH channels in the recorded order and recover world-space joint tracks."""
from dataclasses import dataclass
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation


@dataclass(frozen=True)
class Joint:
    name: str
    parent: str
    offset: np.ndarray
    order: tuple


@dataclass
class Take:
    fps: int
    position: dict
    basis: dict


def hierarchy(lines):
    stack = []
    name = ""
    for line in lines:
        fields = line.split()
        if not fields:
            continue
        kind = fields[0]
        if kind in ("JOINT", "ROOT", "End"):
            name = fields[1]
        elif kind == "{":
            stack.append(name)
        elif kind == "}":
            stack.pop()
        elif kind == "OFFSET":
            offset = np.array(fields[1:], float)
        elif kind == "CHANNELS":
            yield Joint(name, stack[-2] if len(stack) > 1 else "", offset, tuple(fields[2:]))


def solve(joints, channels, fps):
    translations = {}
    rotations = {}
    start = 0
    for bone in joints:
        count = len(bone.order)
        local = channels[:, start:start + count]
        start += count
        order = "".join(axis[0] for axis in bone.order[-3:])
        orient = Rotation.from_euler(order, local[:, -3:], degrees=True)
        # Some exporters store a complete local translation for each joint.
        # In those files the first three channels already include the rest offset.
        xyz = local[:, :3] if count == 6 else bone.offset
        if bone.parent:
            parent = rotations[bone.parent]
            xyz = translations[bone.parent] + parent.apply(xyz)
            orient = parent * orient
        translations[bone.name] = xyz
        rotations[bone.name] = orient
    if channels.shape[1] != start:
        raise ValueError("BVH channels do not match the skeleton")
    return Take(fps, translations, rotations)


def read_bvh(path):
    header, body = Path(path).read_text().split("MOTION", 1)
    count, duration, motion = body.strip().split("\n", 2)
    frames = int(count.split(":")[1])
    fps = round(1 / float(duration.split(":")[1]))
    channels = np.fromstring(motion, sep=" ").reshape(frames, -1)
    if not np.isfinite(channels).all():
        raise ValueError(f"Invalid frame in {path}")
    return solve(hierarchy(header.splitlines()), channels, fps)
