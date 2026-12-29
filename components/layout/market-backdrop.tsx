export function MarketBackdrop() {
  return (
    <div className="market" aria-hidden>
      <div className="market-grid" />
      <div className="glow" style={{ top: -120, right: -80 }} />
      <div className="glow" style={{ bottom: -180, left: -120, opacity: 0.7 }} />
    </div>
  );
}
