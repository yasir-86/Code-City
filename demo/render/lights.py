"""Healthy functions for a tall blue building."""
def orbit(t, rate=1):
    return (t * rate) % 360

def palette(kind):
    return {"ok": "#37d4ff", "warning": "#ffd962", "error": "#ff653f"}[kind]

def clamp(x, lo, hi):
    return max(lo, min(x, hi))

def mix(a, b, amount):
    return a + (b - a) * clamp(amount, 0, 1)

def glow(t):
    return mix(.5, 1, (t % 100) / 100)
