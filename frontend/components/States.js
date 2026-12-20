// The three states every data page must show: loading, empty, error.
export function LoadingGrid({ count = 8 }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading listings">
      {Array.from({ length: count }).map((_, i) => (
        <div className="card skeleton" key={i}>
          <div className="card-img" />
          <div className="card-body"><div className="bar" /><div className="bar short" /></div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, children }) {
  return (
    <div className="state">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <h3>That did not load</h3>
      <p>{message}</p>
      {onRetry && <button className="btn btn-dark" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function Notice({ kind = "info", children }) {
  return <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>;
}
