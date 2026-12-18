import http from 'k6/http'
import { sleep, check } from 'k6'

export const options = {
  stages: [
    { duration: '20s', target: 10 },
    { duration: '30s', target: 50 },
    { duration: '20s', target: 50 },
    { duration: '10s', target: 200 },
    { duration: '20s', target: 0 }
  ],
  thresholds: {
    http_req_duration: ['p(99)<250'],
    http_req_failed: ['rate<0.01']
  }
}

export default function () {
  const url = __ENV.TARGET_URL || 'http://127.0.0.1:4173/'
  const response = http.get(url)
  check(response, { 'Beranda dapat diakses': (r) => r.status === 200 })
  sleep(1)
}
