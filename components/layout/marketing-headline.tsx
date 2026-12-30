export function MarketingHeadline({ title, accent }: { title: string; accent: string }) {
  return (
    <h1>
      <span>{title}</span>
      <span className="accent">{accent}</span>
    </h1>
  );
}
