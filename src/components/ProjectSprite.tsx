// The same 16-pixel drawings identify each build in the index and on its page.
const sprites: Record<string, React.ReactNode> = {
  tracedesk: <>
    <path d="M1 1h14v12H1zM5 14h6v1H5z" />
    <path fill="#3e1e38" d="M2 3h12v8H2z" />
    <path fill="#ffefa5" d="M3 7h2V5h2v2h1v2h1V6h1V5h1v2h2v1h-3v2H7V8H6V6H5v2H3z" />
  </>,
  'smart-intruder': <>
    <path d="M1 5h3V3h5v2h6v9H1z" />
    <path fill="#54253d" d="M6 6h4v1h1v4h-1v1H6v-1H5V7h1z" />
    <path fill="#fff6d9" d="M7 7h2v2H7zM12 6h2v1h-2z" />
  </>,
  'permission-aware-rag': <>
    <path d="M2 7h2V3h2V1h4v2h2v4h2v8H2zm4 0h4V3H6z" fillRule="evenodd" />
    <path fill="#401831" d="M7 9h2v4H7z" />
  </>,
  'llm-arena': <>
    <path d="M4 1h8v2h3v5h-3v1h-2v2H9v2h3v2H4v-2h3v-2H6V9H4V8H1V3h3zm0 3H2v3h2zm8 0v3h2V4z" fillRule="evenodd" />
    <path fill="#fff4c3" d="M5 2h1v5H5z" />
  </>,
  soundrift: <path d="M5 4h3V3h3V2h3v10h-1v1h-3v-1H9v-2h1V9h3V5h-3v1H7v1H6v7H5v1H2v-1H1v-2h1v-1h3z" />,
  'nsut-genie': <>
    <path d="M1 3h3V1h2v2h4V1h2v2h3v12H1z" />
    <path fill="#4e1831" d="M2 6h12v8H2z" />
    <path d="M4 7h2v2H4zm3 0h2v2H7zm3 0h2v2h-2zm-6 4h2v2H4zm3 0h2v2H7z" />
  </>,
  'muscle-torture': <path d="M0 6h1V4h2v8H1v-2H0zm4-4h2v5h4V2h2v12h-2V9H6v5H4zm9 2h2v2h1v4h-1v2h-2z" />,
};

export const ProjectSprite = ({ id }: { id: string }) => (
  <svg className="sprite" aria-hidden="true" width="32" height="32"
    viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">
    {sprites[id]}
  </svg>
);
