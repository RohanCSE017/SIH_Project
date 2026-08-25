export default function Dashboard() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2>System Overview</h2>
        <button className="btn btn-primary">Generate Report</button>
      </div>
      
      <div className="flex gap-4" style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)'}}>
        <div className="card">
          <div className="card-title text-muted">Active Personnel</div>
          <div style={{fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem'}}>12,450</div>
        </div>
        <div className="card">
          <div className="card-title text-muted">High Risk Cases</div>
          <div style={{fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem', color: 'var(--accent-danger)'}}>47</div>
        </div>
        <div className="card">
          <div className="card-title text-muted">Active Missions</div>
          <div style={{fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem', color: 'var(--accent-military)'}}>14</div>
        </div>
        <div className="card">
          <div className="card-title text-muted">System Status</div>
          <div style={{fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem', color: 'var(--accent-success)'}}>Optimal</div>
        </div>
      </div>
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">Recent Alerts</div>
        </div>
        <p className="text-muted">No critical alerts in the last 24 hours.</p>
      </div>
    </div>
  );
}
