import { useEffect, useState } from 'react';

function read() {
  return { width: window.innerWidth, height: window.innerHeight };
}

/** Current window size, updates on resize / rotate. */
export function useViewportSize() {
  const [size, setSize] = useState(read);

  useEffect(() => {
    const update = () => setSize(read());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return size;
}
