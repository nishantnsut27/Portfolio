"""Application-wide constants.

Holds non-configurable values that are not secrets. Configuration that may
change per environment belongs in `core.config`; this module is for stable
paths and shared literals.
"""

from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = APP_DIR / "data"
DEFAULT_ENCODING = "utf-8"
