import { TIERS } from './tierUtils'
export function TierMix({ counts, percentages }) {
  return (
    <div className="tier-mix">
      <div className="tier-mix-bar">
        {TIERS.map((tier) => (
          <span key={tier.id} style={{ width: `${percentages?.[tier.id] || 0}%`, background: tier.color }} title={`${tier.id}: ${counts?.[tier.id] || 0}`} />
        ))}
      </div>
      <div className="tier-legend">
        {TIERS.map((tier) => (
          <span key={tier.id}><i style={{ background: tier.color }} />{tier.id}<b>{counts?.[tier.id] || 0}</b></span>
        ))}
      </div>
    </div>
  )
}

