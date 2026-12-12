// Placeholder shaped like a BookCard, shown while data loads.
export default function BookCardSkeleton() {
  return (
    <div className="card skeleton" aria-hidden="true">
      <div className="cover shimmer" />
      <div className="card-body">
        <div className="line short shimmer" />
        <div className="line shimmer" />
        <div className="line medium shimmer" />
      </div>
    </div>
  );
}
