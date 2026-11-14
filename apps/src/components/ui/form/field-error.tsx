/** Reserve one line so validation feedback does not shift nearby controls. */
export const FieldError = ({
  message,
  id,
}: {
  message?: string;
  id: string;
}) => (
  <p
    id={id}
    className="min-h-5 text-body text-destructive-text"
    role={message ? 'alert' : undefined}
    aria-hidden={message ? undefined : true}
  >
    {message}
  </p>
);
