#!/usr/bin/env python3
"""Check contrast of every palette. Usage: check.py [palettes.json]"""
import json
import pathlib
import sys

# (foreground, background, minimum): 4.5 for text, 3.0 for the accent as a control shape.
PAIRS = [
    ("text", "base", 4.5), ("text", "surface", 4.5), ("muted", "base", 4.5), ("muted", "surface", 4.5),
    ("on_accent", "accent", 4.5), ("on_second", "second", 4.5),
    ("accent", "base", 3.0), ("accent", "surface", 3.0),
]


def luminance(color):
    channels = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def contrast(first, second):
    high, low = sorted((luminance(first), luminance(second)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def main():
    default = pathlib.Path(__file__).with_name("palettes.json")
    path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else default
    failed = False
    for name, palette in json.loads(path.read_text()).items():
        for front, back, minimum in PAIRS:
            ratio = contrast(palette[front], palette[back])
            is_ok = ratio >= minimum
            failed = failed or not is_ok
            print(f"{'ok  ' if is_ok else 'FAIL'} {name}: {front} on {back} {ratio:.2f} (min {minimum})")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
