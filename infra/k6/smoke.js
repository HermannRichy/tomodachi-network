// Test de charge léger : k6 run -e API=https://api.tomodachi.app -e TOKEN=<jeton> infra/k6/smoke.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },
};

const API = __ENV.API || 'http://localhost:3000';
const headers = __ENV.TOKEN ? { authorization: `Bearer ${__ENV.TOKEN}` } : {};

export default function () {
  check(http.get(`${API}/api/health`), { 'santé 200': (r) => r.status === 200 });
  if (__ENV.TOKEN) {
    check(http.get(`${API}/api/feed`, { headers }), { 'fil 200': (r) => r.status === 200 });
    check(http.get(`${API}/api/trends`, { headers }), { 'tendances 200': (r) => r.status === 200 });
  }
  sleep(1);
}
