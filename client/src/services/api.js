const API_URL = import.meta.env.VITE_API_URL;

export async function checkHealth() {
  const response = await fetch(`${API_URL}/api/health`);
  return response.json();
}