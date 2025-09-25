// src/pages/AuthPage.js
import React from 'react';
import AuthForms from '../components/AuthForms';

function AuthPage() {
  return (
    <div style={{ 
      maxWidth: '500px', 
      margin: '0 auto', 
      padding: '20px'
    }}>
      <AuthForms />
    </div>
  );
}

export default AuthPage;