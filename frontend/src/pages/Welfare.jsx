export default function Welfare() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2>Welfare & Risk Management</h2>
      </div>
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">High Risk Interventions Needed</div>
        </div>
        <p className="text-muted">AI Model predicts 3 personnel need immediate welfare check based on mission load and biometric trends.</p>
        
        {/* We will add real data here later */}
        <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-danger)', borderRadius: 'var(--radius-md)'}}>
          <h4 style={{ color: 'var(--accent-danger)' }}>Warning: #1042 (John Doe)</h4>
          <p>Risk Score: 85% - Factor: High mission load, poor sleep metrics.</p>
          <button className="btn btn-outline" style={{ marginTop: '0.5rem', borderColor: 'var(--accent-danger)', color: 'var(--accent-danger)' }}>Schedule Intervention</button>
        </div>
      </div>
    </div>
  );
}
