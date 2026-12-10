import re
from .colors import hex_to_rgb, named_to_hex, colorize
from .detect import detect, normalize_mode

ESC = '\x1b'
RESET = f'{ESC}[0m'

BOLD = f'{ESC}[1m'
DIM = f'{ESC}[2m'
ITALIC = f'{ESC}[3m'
UNDERLINE = f'{ESC}[4m'
REVERSE = f'{ESC}[7m'
STRIKETHROUGH = f'{ESC}[9m'

hex_code_pattern = r'^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'

def style(text:str, foreground: str = None, background: str = None, flags: tuple | list = None, mode = "auto", raw : bool = False) -> style_builder | str:
  '''This function validates the user's input (foreground, background, and mode) and calls style_builder() with the correct parameters.'''
  if foreground:
    if not bool(re.fullmatch(hex_code_pattern, foreground)):
      foreground = named_to_hex(foreground)

  if background:
    if not re.fullmatch(hex_code_pattern, background):
        background = named_to_hex(background)

  mode = normalize_mode(mode)

  if mode == "auto":
    mode = detect()

  if mode == "none":
    return text #return just plain text because even a reset sequence such as \x1b[0m can pollute logs, confuse terminals, violate the expectation that the color-disabled output is safe and transparent, etc.

  return style_builder(text, foreground = foreground, background = background, flags = flags, mode = mode, raw = raw)


def style_builder(text: str, foreground: str = None, background: str = None, flags: tuple | list = None, mode = "truecolor", raw : bool = False) -> str:
  '''This function styles the inputted text based on the user's input, calling colorize() to apply colors to foreground and/or background, and matching the correct escape sequence for every inputted flag. It then returns the styled text.'''
  if mode == "none":
    return text

  if foreground:
    foreground_rgb = hex_to_rgb(foreground)
    red = int(foreground_rgb[0])
    green = int(foreground_rgb[1])
    blue = int(foreground_rgb[2])
    text = f"{colorize(red, green, blue, mode, target='foreground')}{text}"

  if background:
    background_rgb = hex_to_rgb(background)
    red = int(background_rgb[0])
    green = int(background_rgb[1])
    blue = int(background_rgb[2])
    text = f"{colorize(red, green, blue, mode, target='background')}{text}"


  try:
    if flags is not None:
      if 'bold' in flags:
        text = f'{BOLD}{text}'

      if 'dim' in flags:
        text = f'{DIM}{text}'

      if 'italic' in flags:
        text = f'{ITALIC}{text}'

      if 'underline' in flags:
        text = f'{UNDERLINE}{text}'

      if 'reverse' in flags:
        text = f'{REVERSE}{text}'

      if 'strikethrough' in flags:
        text = f'{STRIKETHROUGH}{text}'

      if raw == True:
        return f'{repr(text+RESET)}'

    return f'{text}{RESET}'

  except TypeError:
    return 'Error: flags must be a tuple or list'
