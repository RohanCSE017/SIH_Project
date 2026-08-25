export default function Audit() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2>Security & Audit Logs</h2>
      </div>
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">System Activity</div>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
            <span className="text-muted" style={{ fontSize: '0.875rem' }}>2026-08-25 10:42:00</span>
            <div style={{ fontWeight: '500' }}>Cmdr. Smith viewed welfare case #1042</div>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-success)' }}>AUTHORIZED - COMMAND AUTHORITY</span>
          </div>
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
            <span className="text-muted" style={{ fontSize: '0.875rem' }}>2026-08-25 10:35:12</span>
            <div style={{ fontWeight: '500' }}>System: Daily Risk Prediction model trained</div>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)' }}>SYSTEM - ML_PIPELINE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
