// src/services/api.js
// Client API for WVUSD Illuminate Data Portal with verified Google id_token authentication

import { GAS_WEB_APP_URL } from '../config/constants.js';

/**
 * Fetch Illuminate assessment data using a verified Google OAuth id_token via POST
 * @param {string} idToken
 * @returns {Promise<{ user: object, meta: object, students: Array }>}
 */
export async function fetchIlluminateData(idToken) {
  if (!GAS_WEB_APP_URL || !GAS_WEB_APP_URL.startsWith('http')) {
    throw new Error('Google Apps Script Web App URL is not configured.');
  }

  if (typeof idToken !== 'string' || idToken.trim().length <= 40 || idToken.includes('@')) {
    const error = new Error('Access Denied: Valid Google Sign-In id_token is required.');
    error.status = 'Forbidden';
    error.isForbidden = true;
    throw error;
  }

  const response = await fetch(GAS_WEB_APP_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      id_token: idToken.trim()
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  // Handle explicit Forbidden / Unauthorized zero-trust response
  if (data && (data.status === 'Forbidden' || data.success === false)) {
    const error = new Error(data.message || data.error || 'Access Denied: Unauthorized request.');
    error.status = 'Forbidden';
    error.isForbidden = true;
    throw error;
  }

  if (data && data.error) {
    const error = new Error(data.error);
    if (data.error.toLowerCase().includes('unauthorized') || data.error.toLowerCase().includes('forbidden')) {
      error.status = 'Forbidden';
      error.isForbidden = true;
    }
    throw error;
  }

  if (!data || !data.students || !Array.isArray(data.students)) {
    throw new Error("Invalid response format: 'students' array missing from Google Apps Script.");
  }

  return {
    user: data.user || null,
    meta: data.meta || {},
    students: data.students
  };
}
