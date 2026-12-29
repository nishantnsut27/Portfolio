import { useEffect, useState } from 'react';

const formatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
});

export const DelhiTime = () => {
  const [time, setTime] = useState('');
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setTime(formatter.format(new Date()).toUpperCase());
      timer = window.setTimeout(tick, 60000 - Date.now() % 60000);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="delhi">
      <svg aria-hidden="true" viewBox="0 0 16 18" width="17" height="20">
        <path fill="currentColor" d="M5 1h6v2h2v2h1v6h-2v2h-2v2H9v2H7v-2H6v-2H4v-2H2V5h1V3h2z" />
        <path fill="#ffcd90" d="M6 5h4v4H6z" />
      </svg>
      Delhi <span>{time}</span>
    </div>
  );
};
