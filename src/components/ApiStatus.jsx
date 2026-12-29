export default function ApiStatus({ loading, error, onRetry, label = 'content' }) {
  if (loading) return <p className="api-status" role="status">Loading {label}…</p>;
  if (!error) return null;
  return (
    <div className="api-status api-status-error" role="alert">
      <p>We couldn’t load {label}. {error}</p>
      {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}
