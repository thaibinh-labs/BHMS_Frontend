import { useEffect } from 'react';

type HeadProps = {
  title?: string;
  description?: string;
};

export const Head = ({ title = '', description = '' }: HeadProps = {}) => {
  useEffect(() => {
    document.title = title ? `${title} | Rentix` : 'Rentix';

    let descriptionElement = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (!descriptionElement) {
      descriptionElement = document.createElement('meta');
      descriptionElement.name = 'description';
      document.head.append(descriptionElement);
    }
    descriptionElement.content = description;
  }, [description, title]);

  return null;
};
