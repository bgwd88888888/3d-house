"""Retarget landmarks rather than copying joint angles between incompatible bind poses."""
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation
from joints import bearing, facing, horizontal, unit


def frame(right, up):
    """A right-handed frame retaining the measured slope of the shoulder line."""
    x = unit(right)
    z = unit(np.cross(x, up))
    return Rotation.from_matrix(np.stack((x, np.cross(z, x), z), axis=2))


def orientation(p):
    axial = p["Collar"] - p["Centre"]
    trunk = frame(p["ShoulderR"] - p["ShoulderL"], axial)
    vertical = np.broadcast_to([0, 1, 0], axial.shape)
    pelvis = frame(p["HipR"] - p["HipL"], vertical * .72 + unit(axial) * .28)
    return pelvis, trunk


def align(points, reference):
    if reference == "curve":
        angle = gaussian_filter1d(bearing(points), 14, mode="nearest")
    else:
        angle = np.radians(reference)
    inverse = facing(-angle)
    return {key: inverse.apply(value - horizontal(points["Centre"])) for key, value in points.items()}


def movement(position, frequency, facing_degrees):
    """Keep the small lateral and vertical steps. Horizontal travel belongs to gameplay."""
    root = position["Centre"]
    if facing_degrees == "curve":
        return np.zeros_like(root)
    rotated = facing(-np.radians(facing_degrees)).apply(horizontal(root))
    size = frequency * .168
    return rotated - gaussian_filter1d(rotated, size, axis=0)


def feet(p, side, start, end, centre, jump):
    ankle = p["Ankle" + side]
    foot = p["Toe" + side] - ankle
    shin = p["Knee" + side]
    thigh = p["Hip" + side]
    axis = unit(ankle - thigh)
    pole = shin - thigh
    outward = unit(pole - axis * np.sum(axis * pole, axis=1, keepdims=True))
    sub = slice(start, end + 1)
    angle = np.arcsin(np.clip(unit(foot)[:, 1], -1, 1))
    floor = np.percentile(ankle[sub, 1], 3)
    neutral = np.median(angle[sub][ankle[sub, 1] <= floor + .014])
    roll = np.clip(angle - neutral, -1.08, .32)
    heel = horizontal(ankle) + horizontal(centre)
    if jump:
        heel[:, 1] = np.maximum(ankle[:, 1] - p["Centre"][:, 1] + .755, 0)
    else:
        heel[:, 1] = np.maximum(ankle[:, 1] - floor - .004, 0)
    knee = np.column_stack((np.clip(outward[:, 0], -.81, .81), roll,
                            np.arctan2(-foot[:, 0], -foot[:, 2])))
    return heel, knee, floor


def tracks(points, rate, start, end, heading, jump=False):
    p = align(points, heading)
    sl = slice(start, end + 1)
    pelvis, torso = orientation(p)
    sway = movement(points, rate, heading)
    r, rk, rf = feet(p, "R", start, end, sway, jump)
    l, lk, lf = feet(p, "L", start, end, sway, jump)
    centre = sway.copy()
    centre[:, 1] = p["Centre"][:, 1] - .866 - (lf + rf) * .5
    if jump:
        centre[:, 1] = -.126
    gaze = unit(p["Head"] - p["Neck"])
    look = gaze - np.mean(gaze[sl], axis=0)
    arms = []
    clavicles = []
    for side in ("R", "L"):
        shoulder = p["Shoulder"+side]
        elbow = p["Elbow"+side]
        wrist = p["Wrist"+side]
        arms.extend((unit(elbow - shoulder), unit(wrist - elbow)))
        reach = torso.inv().apply(shoulder - p["Collar"])
        shrug = np.linalg.norm(shoulder - p["Neck"], axis=1)
        reach -= np.mean(reach[sl], axis=0)
        reach[:, 1] += np.median(shrug[sl]) - shrug
        clavicles.append(reach)
    values = [centre, pelvis.as_rotvec(), torso.as_rotvec(), look, *arms, r, l, rk, lk, *clavicles]
    values = np.stack(values, axis=1)
    return gaussian_filter1d(values, max(.46, .012 * rate), axis=0, mode="nearest")


def sample(values, phases, count, loop=False):
    """Warp contacts to the runtime clock, blending loop seams from adjacent real steps."""
    u = np.linspace(0., 1., count + 1)
    at = np.interp(u, *np.array(phases).T)
    spline = CubicSpline(np.arange(len(values)), values)
    result = spline(at)
    if loop:
        pad = min(12, count // 6)
        span = at[-1] - at[0]
        for j in range(-pad, pad + 1):
            cur = at[j + count if j < 0 else j] - (span if j < 0 else 0)
            left = spline(np.clip(cur + span, 0, len(values)-1))
            right = spline(np.clip(cur, 0, len(values)-1))
            t = (j + pad) / (2 * pad)
            result[j % count] = left + (right - left) * t*t*(3 - 2*t)
        result[-1] = result[0]
    return result


def reflect(clip):
    result = clip[:, [0, 1, 2, 3, 6, 7, 4, 5, 9, 8, 11, 10, 13, 12]].copy()
    result *= [-1, 1, 1]
    result[:, 1:3] *= -1
    result[:, 10:12, 2] *= -1
    return result
