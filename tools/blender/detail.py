"""Small pictures with soft surface patterns, used by every map (assets/maps/detail-*.webp). 0.5 grey = no change."""
import numpy as np, os
from PIL import Image
N = 512; r = np.random.default_rng(3); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'maps'); os.makedirs(out, exist_ok=True)
f = np.hypot(*np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N))
def noise(lo, hi, p=1.0, ax=1.0, ay=1.0):
    fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); k = np.hypot(fx * ax, fy * ay); a = np.where((k >= lo) & (k <= hi), 1 / np.maximum(k, 1) ** p, 0); z = np.fft.ifft2(a * np.exp(2j * np.pi * r.random((N, N)))).real; return z / z.std()
X, Y = np.meshgrid(np.arange(N), np.arange(N)); wrap = lambda d: np.minimum(d % N, N - d % N)
def norm(z, amp): z = z - z.mean(); return np.clip(0.5 + z / max(1e-6, np.abs(z).max()) * 0.5 * amp, 0, 1)
# A: concrete, brushed metal, rubber floor
con = noise(5, 30, 0.9) * 0.34 + noise(30, 220, 0.5) * 0.34; pores = np.zeros((N, N))
for _ in range(260): x, y, q = r.integers(N), r.integers(N), r.uniform(0.7, 1.9); pores = np.maximum(pores, np.clip(1.4 - np.hypot(wrap(X - x), wrap(Y - y)) / q, 0, 1))
con = con - pores * 2.3; met = noise(1, 256, 0.5, 0.03, 1.0) * 0.8 + noise(1, 12, 1.2) * 0.5
rub = noise(60, 256, 0.0) * 0.55 + noise(1, 10, 1.2) * 0.4; dots = np.clip(1.3 - np.hypot((X % 32) - 15.5, (Y % 32) - 15.5) / 6.5, 0, 1); rub = rub + np.minimum(dots, 0.6) * 2.0
Image.fromarray((np.stack([norm(con, 0.9), norm(met, 0.8), norm(rub, 0.9)], -1) * 255).astype('u1')).save(os.path.join(out, 'detail-a.webp'), quality=86, method=6)
# B: wood planks, grass, plaster/tile seams
wood = np.zeros((N, N)); P = 4; h = N // P; g = noise(1, 256, 0.7, 0.05, 1.0)
for i in range(P):
    s = slice(i * h, (i + 1) * h); wood[s] = np.roll(g, r.integers(N), 1)[s] * 0.7 + r.normal() * 0.55; wood[i * h:i * h + 3] = -3.4; wood[i * h + 3:i * h + 5] += 0.9; c = r.integers(N); wood[s, c:c + 3] = -3.0
gr = noise(1, 14, 1.0) * 0.6 + noise(30, 200, 0.4, 1.0, 0.28) * 0.75
til = noise(1, 10, 1.3) * 0.32 + noise(60, 250, 0.0) * 0.16; e = np.minimum(np.minimum(X % N, N - 1 - X % N), np.minimum(Y % N, N - 1 - Y % N)); til = np.where(e < 3, -2.6, np.where(e < 7, til + 0.9, til))
Image.fromarray((np.stack([norm(wood, 0.95), norm(gr, 0.95), norm(til, 0.95)], -1) * 255).astype('u1')).save(os.path.join(out, 'detail-b.webp'), quality=88, method=6)
# C: smooth cloud noise, light net on water (two versions that are combined while they move)
def net(seed, n):
    q = np.random.default_rng(seed); P = q.random((n, 2)) * N; wx, wy = noise(1, 5, 1.0) * 9, noise(1, 5, 1.0) * 9; d1 = np.full((N, N), 1e9); d2 = d1.copy(); gx, gy = X + wx, Y + wy
    for px, py in P: e = np.hypot(wrap(gx - px), wrap(gy - py)); m = e < d1; d2 = np.where(m, d1, np.minimum(d2, e)); d1 = np.where(m, e, d1)
    k = (d2 - d1) / (N / math.sqrt(n)); return np.clip(1 - k / 0.42, 0, 1) ** 2.6
import math
Image.fromarray((np.stack([norm(noise(1, 7, 1.0), 0.95), net(1, 60), net(2, 46)], -1) * 255).astype('u1')).save(os.path.join(out, 'detail-c.webp'), quality=88, method=6)
