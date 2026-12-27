# Store pictures

One style for every tool's pictures in the App Store, the Microsoft Store and Google Play. `make.py` puts a raw
screenshot into it, with the symbol, name, headline and sentence at the same place and size for every tool.
It needs a Mac with Google Chrome and Python 3, nothing else.

```bash
python3 make.py --tool arm --size iphone --shot raw/rigs.png --title "Every rig on one screen" --text "Guiding, target and progress, updated every frame." --out iphone/01-rigs.png
```

A whole set at once, from a list you keep beside the raw screenshots (paths are relative to the list):

```bash
python3 make.py pictures.json
```

```json
[
  {"tool": "arm", "size": "iphone", "shot": "raw/rigs.png", "out": "iphone/01-rigs.png",
   "title": "Every rig on one screen", "text": "Guiding, target and progress, updated every frame."},
  {"tool": "arm", "size": "mac", "shot": "raw/mac.png", "out": "mac/01-rigs.png", "bar": false,
   "title": "Every rig on one screen", "text": "Guiding, target and progress, updated every frame."}
]
```

**Tools:** `arm`, `atp`, `aps` (Plan Sender), `asd`, `stc`, `adc`, `sft`. The symbols come from
[../README.md](../README.md), so they're always the current ones.

## Sizes

| `--size` | For | Picture | Raw screenshot | Headline |
|---|---|---|---|---|
| `iphone` | iPhone 6.9-inch | 1320 × 2868 | 1320 × 2868 | two lines |
| `ipad` | iPad 13-inch, upright | 2064 × 2752 | 2064 × 2752 | one line |
| `ipad-wide` | iPad 13-inch, sideways | 2752 × 2064 | 2752 × 2064 | one line |
| `mac` | Mac App Store | 2880 × 1800 | the window, 2400 px wide or more | one line |
| `tv` | Apple TV | 3840 × 2160 | 3840 × 2160 | one line |
| `windows` | Microsoft Store | 3840 × 2160 | the window, 3200 px wide | one line |
| `play-phone` | Google Play, phone | 1080 × 1920 | 1080 px wide or more | two lines |
| `play-tablet` | Google Play, 7 and 10-inch tablets | 2560 × 1440 | sideways, 2000 px wide or more | one line |
| `feature` | Google Play feature graphic | 1024 × 500 | a phone screenshot | two lines |

Every picture comes out as a PNG without transparency, which Apple and Google both ask for.

## The rules

- **Headline:** what you can do, in a few words, with no full stop. On phones it's always two lines, about 20 characters
  each at most, so the frames line up. The script picks the break; put `|` in the headline to choose it yourself.
- **Sentence:** one, with a full stop. Up to two short lines on the iPhone, one line elsewhere.
- **Same words everywhere:** use the same headline for the same screen on every store.
- **Screenshot:** the whole screen, straight from the app, with its latest look. Dark view, unless the picture is about
  another one. Status bar with a sensible time, a full battery that isn't charging, and good signal.
- **Demo data only:** no real addresses, sites, names or rigs.
- **Mac and Windows:** the script draws the title bar. If the screenshot already has one, use `--no-bar` (`"bar": false`).
  Take the window alone, without the desktop or an empty border around it.
- **iPhone:** the black pill at the top is drawn, as screenshots leave it out. `--no-island` (`"island": false`) turns it off.
- **Don't change the layout for one tool.** If a picture doesn't fit, shorten the words. If the style itself needs a
  change, change `picture.html`, and every tool's pictures get remade.

The script makes no picture, and says why, when the words don't fit or the screenshot is too short to run off the
bottom. It warns when a screenshot is too small to look sharp.

## What the stores ask for (checked 27 December 2026)

- **App Store:** up to 10 pictures for each device.
- **Microsoft Store:** up to 10, PNG, 50 MB each. At least four is their advice.
- **Google Play:** 2 to 8 for phones, and 4 to 8 for tablets, 8 MB each. Google advises against device frames and wants
  headlines kept under 20 % of the picture. That's advice, not a reason for refusal, but keep the words short there.
