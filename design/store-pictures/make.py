#!/usr/bin/env python3
"""Makes store pictures in the shared style. See README.md beside this file. Needs a Mac with Google Chrome.

  make.py --tool arm --size iphone --shot raw.png --title "Every rig on one screen" --text "Guiding and progress, live." --out 01.png
  make.py pictures.json        a whole set at once
"""
import argparse, html, json, pathlib, re, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# id: name, colour, whose symbol
TOOLS = {
    "arm": ("Astro Rig Monitor", "#4fb06d", "Astro Rig Monitor"),
    "atp": ("Astro Target Planner", "#3bb3a1", "Astro Target Planner"),
    "aps": ("Astro Plan Sender", "#3bb3a1", "Astro Target Planner"),
    "asd": ("Astro Session Downloader", "#a98bf0", "Astro Session Downloader"),
    "stc": ("Star Tracker Controller", "#5b8ff0", "Star Tracker Controller"),
    "adc": ("Automatic Dew Controller", "#62c3e6", "Automatic Dew Controller"),
    "sft": ("Solar system Finder & Tracker", "#f2802e", "Solar system Finder & Tracker"),
}
# size: width, height, scale, headline lines, widest headline, tallest sentence, width of the app's screen
SIZES = {
    "iphone": (440, 956, 3, 2, 400, 42, 342),          # 1320 x 2868
    "ipad": (1032, 1376, 2, 1, 950, 34, 848),          # 2064 x 2752
    "ipad-wide": (1376, 1032, 2, 1, 1260, 34, 1128),   # 2752 x 2064
    "mac": (1440, 900, 2, 1, 1300, 34, 1200),          # 2880 x 1800
    "tv": (1920, 1080, 2, 1, 1740, 45, 1520),          # 3840 x 2160
    "windows": (1920, 1080, 2, 1, 1740, 45, 1600),     # 3840 x 2160
    "play-phone": (360, 640, 3, 2, 328, 34, 266),      # 1080 x 1920
    "play-tablet": (1280, 720, 2, 1, 1160, 30, 974),   # 2560 x 1440
    "feature": (1024, 500, 1, 2, 570, 86, 250),        # 1024 x 500
}


def symbol(name):
    m = re.search(r"^" + re.escape(name) + r",[^\n]*\n\n```html\n(<svg.*?</svg>)", (HERE.parent / "README.md").read_text(), re.M | re.S)
    if not m:
        sys.exit(f"No symbol for {name} in design/README.md")
    return m.group(1)


def width(path):
    r = subprocess.run(["sips", "-g", "pixelWidth", str(path)], capture_output=True, text=True).stdout
    m = re.search(r"pixelWidth: (\d+)", r)
    return int(m.group(1)) if m else 0


def make(p, base):
    """Makes one picture. Returns (ok, message)."""
    out, shot = (base / p["out"]).resolve(), (base / p["shot"]).resolve()
    name, colour, sym = TOOLS[p["tool"]]
    w, h, z, lines, maxw, pmax, screen = SIZES[p["size"]]
    if not shot.is_file():
        return False, f"{out.name}: no screenshot at {shot}"
    if out == shot:
        return False, f"{out.name}: --out would replace the screenshot itself"
    cls = p["size"] + ("" if p.get("bar") is False else " bar-on") + ("" if p.get("island") is False else " island")
    page = (HERE / "picture.html").read_text()
    for k, v in {"COLOUR": colour, "SCALE": z, "W": w, "H": h, "CLASS": cls, "SYMBOL": symbol(sym), "NAME": html.escape(name),
                 "TEXT": html.escape(p["text"]), "TITLE": json.dumps(p["title"]).replace("</", "<\\/"), "LINES": lines, "MAXW": maxw, "PMAX": pmax,
                 "SHOT": html.escape(shot.as_uri())}.items():
        page = page.replace(f"/*{k}*/", str(v))
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        t = pathlib.Path(t)
        (t / "p.html").write_text(page)
        try:
            r = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={t / 'c'}", "--hide-scrollbars",
                                "--force-device-scale-factor=1", "--allow-file-access-from-files", "--enable-logging=stderr",
                                f"--window-size={w * z},{h * z}", f"--screenshot={t / 'o.png'}", (t / "p.html").as_uri()],
                               capture_output=True, text=True, errors="replace", timeout=60)
        except subprocess.TimeoutExpired:
            return False, f"{out.name}: Chrome took too long, try again"
        m = re.search(r"PICTURE (\[.*?\]) END", r.stderr)
        if not m or not (t / "o.png").is_file():
            return False, f"{out.name}: Chrome made no picture"
        bad = json.loads(m.group(1).replace('\\"', '"'))
        if bad:
            return False, f"{out.name}: " + "; ".join(bad)
        data = (t / "o.png").read_bytes()
    size, kind = struct.unpack(">II", data[16:24]), data[25]
    if size != (w * z, h * z) or kind != 2:      # stores refuse other sizes, and Apple refuses transparency
        return False, f"{out.name}: came out as {size}, colour type {kind}"
    out.write_bytes(data)
    soft = "" if width(shot) >= screen * z * 0.98 else f"  (the screenshot is only {width(shot)} px wide; {screen * z} or more is sharper)"
    return True, f"{out}  {size[0]} x {size[1]}{soft}"


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("set", nargs="?", help="a JSON file with a list of pictures")
    a.add_argument("--tool", choices=TOOLS)
    a.add_argument("--size", choices=SIZES)
    a.add_argument("--shot", help="the raw screenshot")
    a.add_argument("--title", help='the headline; "|" chooses where it breaks')
    a.add_argument("--text", help="the sentence under it")
    a.add_argument("--out", help="the PNG to write")
    a.add_argument("--no-bar", action="store_true", help="Mac and Windows: the screenshot already has its title bar")
    a.add_argument("--no-island", action="store_true", help="iPhone: don't draw the black pill at the top of the screen")
    o = a.parse_args()
    if o.set:
        f = pathlib.Path(o.set).resolve()
        jobs, base = json.loads(f.read_text()), f.parent
        for i, p in enumerate(jobs, 1):
            miss = [k for k in ("tool", "size", "shot", "title", "text", "out") if not p.get(k)]
            if miss or p["tool"] not in TOOLS or p["size"] not in SIZES:
                sys.exit(f"Picture {i}: " + (f"missing {', '.join(miss)}" if miss else "unknown tool or size"))
        outs = [str((base / p["out"]).resolve()) for p in jobs]
        if len(set(outs)) != len(outs):
            sys.exit("Two pictures have the same out name")
    else:
        if not all((o.tool, o.size, o.shot, o.title, o.text, o.out)):
            a.error("give a JSON file, or all of --tool --size --shot --title --text --out")
        jobs, base = [dict(tool=o.tool, size=o.size, shot=o.shot, title=o.title, text=o.text, out=o.out, bar=not o.no_bar, island=not o.no_island)], pathlib.Path.cwd()
    with ThreadPoolExecutor(4) as e:
        res = list(e.map(lambda p: make(p, base), jobs))
    for ok, m in res:
        print("ok  " if ok else "NOT MADE  ", m)
    sys.exit(0 if all(ok for ok, _ in res) else 1)


if __name__ == "__main__":
    main()
