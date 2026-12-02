export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" aria-label={label} />
      <p>{label}</p>
    </div>
  );
}
