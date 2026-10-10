export const FieldError = ({
  message,
  id,
}: {
  message?: string;
  id: string;
}) =>
  message ? (
    <p id={id} className="text-sm text-destructive-text" role="alert">
      {message}
    </p>
  ) : null;
