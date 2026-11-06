import * as React from 'react';

export const useDocumentVisibility = () => {
  const [hidden, setHidden] = React.useState(() => document.hidden);

  React.useEffect(() => {
    const synchronize = () => setHidden(document.hidden);

    document.addEventListener('visibilitychange', synchronize);
    window.addEventListener('focus', synchronize);
    window.addEventListener('pageshow', synchronize);
    synchronize();

    return () => {
      document.removeEventListener('visibilitychange', synchronize);
      window.removeEventListener('focus', synchronize);
      window.removeEventListener('pageshow', synchronize);
    };
  }, []);

  return hidden;
};
