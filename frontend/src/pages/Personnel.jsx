export default function Personnel() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2>Personnel Management</h2>
        <button className="btn btn-primary">Add Personnel</button>
      </div>
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">Personnel Roster</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '1rem' }}>ID</th>
                <th style={{ padding: '1rem' }}>Name</th>
                <th style={{ padding: '1rem' }}>Rank</th>
                <th style={{ padding: '1rem' }}>Unit</th>
                <th style={{ padding: '1rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {/* Dummy data */}
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '1rem' }}>#1042</td>
                <td style={{ padding: '1rem' }}>John Doe</td>
                <td style={{ padding: '1rem' }}>Sergeant</td>
                <td style={{ padding: '1rem' }}>Alpha Co.</td>
                <td style={{ padding: '1rem' }}><span style={{ color: 'var(--accent-success)' }}>Active</span></td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '1rem' }}>#1045</td>
                <td style={{ padding: '1rem' }}>Jane Smith</td>
                <td style={{ padding: '1rem' }}>Lieutenant</td>
                <td style={{ padding: '1rem' }}>Bravo Co.</td>
                <td style={{ padding: '1rem' }}><span style={{ color: 'var(--accent-warning)' }}>On Leave</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
