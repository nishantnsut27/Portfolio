import photo from '@/assets/nishant-transparent.webp';
import './portrait.css';

export const Portrait = () => (
  <figure className="portrait">
    <img src={photo} alt="Nishant Raj in a black suit, white shirt and tie"
      width={1254} height={1254} loading="lazy" decoding="async" />
  </figure>
);
