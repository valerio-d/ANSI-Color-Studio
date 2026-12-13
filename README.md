<h1 align="center">
  <img src="assets/ANSI%20Colour%20Studio%20Logo.svg" alt="ANSI Color Studio logo" width="92" align="middle" style= "margin-right: 30"%>
  <img src="assets/ANSIColorStudioTitle.svg" alt="ANSI Color Studio" width="385" align="middle">
</h1>

<p align="center">
  <strong>Terminal <span style="color: #58A6FF">color</span>, without the <span style="color: #58A6FF"><u>fuss</span></u>.</strong><br>
  A lightweight Python toolkit for styling text and working with ANSI colors.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white" alt="Python 3.10 and newer">
  <img src="https://img.shields.io/badge/Dependencies-none-2ea44f" alt="No runtime dependencies">
  <img src="https://img.shields.io/badge/License-MIT-58a6ff" alt="MIT license">
</p>

---

## What it does

Add color and text styles to terminal output from Python or the command line. ANSI Color Studio accepts hex values and CSS color names, and can adapt its output to the color support available in your terminal.

- Set text and background colors, with styles like **bold**, *italic*, underline, and dim.
- Convert between hex, RGB, and ANSI 16- or 256-color values.
- Use automatic color detection, or choose a color mode yourself.

## Try it

Install the <span><a href="https://pypi.org/project/ansicolorstudio/0.1.0/">project</a></span>, then style a line of terminal text:

```console
python -m ansicolorstudio "Hello, terminal!" --foreground "#58a6ff" --bold
```

Or use it from Python:

```python
from ansicolorstudio import style

print(style("Hello, terminal!", foreground="#58a6ff", flags=["bold"]))
```

## Install from a clone

```console
git clone https://github.com/valerio-d/ANSI-Color-Studio.git
cd ANSI-Color-Studio
python -m pip install -e .
```

The package requires Python 3.10 or newer and has no runtime dependencies.

## Color modes

By default, the library checks your terminal settings and picks a suitable mode. It respects `NO_COLOR` and `TERM`, and uses `COLORTERM` when available. To choose a mode explicitly, pass `mode="16"`, `"256"`, `"truecolor"`, or `"none"` to `style()`, or use the CLI's `--mode` option.

## Contributing

Found a bug or have an idea? Open an issue or send a pull request. Contributions are welcome.
