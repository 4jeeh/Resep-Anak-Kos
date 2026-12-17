import http from 'k6/http';
import { sleep, check } from 'k6';

// Konfigurasi Ujian Ketahanan Web Resep Anak Kos
export const options = {
  stages: [
    // 1. LOAD TEST (Pemanasan: Simulasi trafik normal, 10 pengunjung barengan)
    { duration: '20s', target: 10 },
    
    // 2. STRESS TEST (Ditekan: Pengunjung naik pelan-pelan ke 50 orang)
    { duration: '30s', target: 50 },
    { duration: '20s', target: 50 }, // Tahan di 50 orang
    
    // 3. SPIKE TEST (Viral di TikTok!: Tiba-tiba melonjak jadi 200 pengunjung!)
    { duration: '10s', target: 200 },
    
    // 4. RECOVERY (Turun perlahan, pengunjung sepi lagi)
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    // Syarat lulus: 99% request harus selesai di bawah 250ms (Ngebut!)
    http_req_duration: ['p(99)<250'], 
    // Syarat lulus: Error nggak boleh lebih dari 1%
    http_req_failed: ['rate<0.01'],   
  },
};

export default function () {
  // Ganti lewat env TARGET_URL atau pakai default localhost dari "npm run preview"
  const url = __ENV.TARGET_URL || 'http://127.0.0.1:4173/';
  
  const res = http.get(url);
  
  // Cek apakah webnya sukses kebuka (Status 200 OK)
  check(res, {
    'Web berhasil dimuat (Status 200)': (r) => r.status === 200,
  });
  
  // Kasih jeda 1 detik tiap user biar kayak orang beneran lagi baca
  sleep(1);
}