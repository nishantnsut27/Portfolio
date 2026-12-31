import { LeetCode } from '@/components/LeetCode';
import './results.css';

const Trophy = () => (
  <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#d56936" d="M3 6h26v8h-2v2h-4v2h-3v3h-3v4h6v4H9v-4h6v-4h-3v-3H9v-2H5v-2H3z" />
    <path fill="#ffcb63" d="M2 5h28v7h-2V7H4v5H2zm6-3h16v11h-2v3h-3v2h-6v-2h-3v-3H8zm6 17h4v5h-4zm-4 5h12v3H10z" />
    <path fill="#51213a" d="M5 8h3v4h1v2H7v-2H5zm19 0h3v4h-2v2h-2v-2h1zM8 28h16v3H8z" />
    <path fill="#fff4b0" d="M7 2h18v2H7zm3 4h2v7h-2zm2 7h2v2h-2zm1 15h6v2h-6z" />
  </svg>
);

const Medal = () => (
  <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#c94956" d="M4 2h8v4h2v4h2v3h-6v-2H8V8H6V5H4z" />
    <path fill="#ff8678" d="M20 2h8v3h-2v3h-2v3h-2v3H12v-3h3V8h2V5h3z" />
    <path fill="#a7513b" d="M11 13h10v2h3v3h2v8h-2v3h-3v2H11v-2H8v-3H6v-8h2v-3h3z" />
    <path fill="#ffb579" d="M11 12h10v2h3v3h2v7h-2v3h-3v2H11v-2H8v-3H6v-7h2v-3h3z" />
    <path fill="#ffe9ae" d="M11 12h10v2H11zm-3 2h3v3H8zm-2 3h2v6H6z" />
    <path fill="#8c422d" d="M12 16h8v10h-8v-2h6v-2h-4v-2h4v-2h-6z" />
  </svg>
);

// The same rooftops carry the warm sky into the practice section at any width.
const Rooftops = () => (
  <svg className="results-skyline" viewBox="0 0 480 54" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path fill="#bc6362" d="M0 25h14v7h8V20h12v6h11v9h18V23h26v9h25v-5h9v-5h7v5h22v6h30v-9h21v7h12v-4h17v-6h20v9h18v6h22v-6h16v4h27V20h19v9h23V18h12v6h23v4h28v-6h18v8h22v24H0Z" />
    <path fill="#e98e71" d="M0 38h25v-4h31v-3h17v7h47v-3h24v4h13V27h17v9h22v5h21V23h3v-5h3v5h3v7h4v-9h2v-4h3v-3h4V6h2v8h4v3h3v4h2v9h4v-7h3v-5h3v5h3v18h24V29h13v5h16v-6h20v8h49v4h21V30h25v8h12v-4h37v20H0Z" />
    <path fill="#ffe3be" d="M0 37h17v6h17V29h11v-6h7v6h9v13h14v-6h18v7h13v5h28v-6h19v-4h21v8h19v-4h12v5h32v-7h22v6h22v-5h13v-3h23v5h17v-7h8v-6h7v6h8v9h26v-6h10v-4h27v7h20V32h21v5h19v18H0Z" />
  </svg>
);

export const Results = () => (
  <section id="results" className="results" tabIndex={-1}>
    <div className="honors">
      <h2>Competition results</h2>
      <div className="placements">
        <article>
          <Trophy />
          <div>
            <h3>Kaggle</h3>
            <p className="rank"><strong>41<sup>st</sup></strong> of 4,317 entries</p>
            <p>My model predicted students’ test scores and finished in the top 1%.</p>
            <a href="https://www.kaggle.com/competitions/playground-series-s6e1/leaderboard" target="_blank" rel="noreferrer">View leaderboard</a>
          </div>
        </article>
        <article>
          <Medal />
          <div>
            <h3>NSUT Hackathon</h3>
            <p className="rank"><strong>3<sup>rd</sup></strong> of 1,500+ teams</p>
            <p>My team placed third at NSUT’s 2024 hackathon.</p>
          </div>
        </article>
      </div>
      <Rooftops />
    </div>
    <LeetCode />
  </section>
);
