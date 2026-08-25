export default function Missions() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2>Mission Planning & Matching</h2>
        <button className="btn btn-primary">Create Mission</button>
      </div>
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">AI Personnel Matching</div>
        </div>
        <p className="text-muted">Select a mission to let the AI recommend the optimal squad based on readiness, welfare, and skills.</p>
        
        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)'}}>
            <h4>Operation Nightfall</h4>
            <p className="text-muted" style={{ fontSize: '0.875rem' }}>Required: 4 Infantry, 1 Medic. Stress Level: High.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }}>Run AI Match</button>
          </div>
        </div>
      </div>
    </div>
  );
}
