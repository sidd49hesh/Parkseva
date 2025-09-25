// src/components/ApiTest.js
import React, { useState } from 'react';
import api from '../services/api';

function ApiTest() {
  const [status, setStatus] = useState('Not tested');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const testConnection = async () => {
    setLoading(true);
    setStatus('Testing...');
    
    try {
      // Test the health endpoint
      const response = await api.get('/api/health');
      setStatus('✅ Connected successfully!');
      setData(response.data);
    } catch (error) {
      setStatus('❌ Connection failed');
      setData({ error: error.message });
      console.error('API Test Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f5f5', margin: '20px', borderRadius: '8px' }}>
      <h3>Backend API Connection Test</h3>
      
      <button 
        onClick={testConnection} 
        disabled={loading}
        style={{
          padding: '10px 20px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer',
          marginBottom: '15px'
        }}
      >
        {loading ? 'Testing...' : 'Test Backend Connection'}
      </button>

      <div style={{ marginBottom: '10px' }}>
        <strong>Status:</strong> {status}
      </div>

      {data && (
        <div>
          <strong>Response:</strong>
          <pre style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '4px', fontSize: '12px' }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default ApiTest;