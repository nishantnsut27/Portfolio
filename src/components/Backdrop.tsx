import './backdrop.css';

// A soft shadow at the edge of the page, like daylight over a notebook.
const Branch = () => (
  <svg viewBox="0 0 470 530" focusable="false">
    <path d="M485 0Q372 203 247 282T51 530H44Q118 364 243 274T460 0Z" />
    <path d="M342 197Q273 95 340 11Q378 75 342 197M302 226Q249 166 182 38Q283 51 302 226M256 275Q141 238 100 83Q212 135 256 275M181 342Q48 303 18 203Q148 220 181 342M117 416Q43 391 -30 339Q87 328 117 416" />
    <path d="M348 187Q458 89 530 152Q450 212 348 187M305 238Q421 191 510 270Q373 292 305 238M245 285Q378 275 421 369Q318 366 245 285M179 343Q268 328 349 482Q222 446 179 343M118 418Q194 428 237 561Q152 527 118 418" />
  </svg>
);

export const Backdrop = () => (
  <div className="backdrop" aria-hidden="true">
    <Branch />
    <Branch />
  </div>
);
