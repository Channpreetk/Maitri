import React, { useState } from 'react';

const ApiTest = () => {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const testApi = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8080/api/test');
      const data = await response.json();
      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(`Error: ${error.message}`);
    }
    setLoading(false);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>API Test Component</h2>
      <button onClick={testApi} disabled={loading}>
        {loading ? 'Testing...' : 'Test API Connection'}
      </button>
      <pre style={{ 
        marginTop: '20px', 
        padding: '10px', 
        background: '#f5f5f5',
        borderRadius: '5px'
      }}>
        {result || 'Click button to test API'}
      </pre>
    </div>
  );
};

export default ApiTest;
