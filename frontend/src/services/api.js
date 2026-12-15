const TUNNEL_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://fed-basketball-centres-point.trycloudflare.com";

export const API_BASE_URL = TUNNEL_BASE_URL.replace(/\/+$/, "");

export const DEFAULT_KOST_LIST = [
  {
    id: 1,
    owner_email: "owner@nomadkos.id",
    name: "Kos Melati Panam",
    city: "Pekanbaru",
    address: "Jl. HR. Soebrantas, Panam, Pekanbaru",
    price: 550000,
    room_type: "Standard Cozy",
    available_rooms: 4,
    facilities: "Wi-Fi, Kasur, Meja Belajar, Lemari Kayu, Kipas Angin",
    image_url:
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
    description:
      "Kamar kos rapi dan tenang dekat area kampus dengan pencahayaan alami."
  },
  {
    id: 2,
    owner_email: "owner@nomadkos.id",
    name: "Kos Sudirman Residence",
    city: "Pekanbaru",
    address: "Jl. Jend. Sudirman, Pekanbaru",
    price: 950000,
    room_type: "Deluxe Studio",
    available_rooms: 2,
    facilities: "Wi-Fi Ngebut, AC, Kamar Mandi Dalam, Meja Kerja",
    image_url:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    description:
      "Akses strategis ke pusat kota, cocok untuk mahasiswa dan pekerja."
  },
  {
    id: 3,
    owner_email: "owner@nomadkos.id",
    name: "Kos Setiabudi Asri",
    city: "Medan",
    address: "Jl. Dr. Mansyur / Setiabudi, Medan",
    price: 700000,
    room_type: "Standard Cozy",
    available_rooms: 5,
    facilities: "Wi-Fi, Kasur, Meja Belajar, Parkir Motor, Dapur Bersama",
    image_url:
      "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
    description:
      "Suasana bersih dan nyaman dekat area kuliner dan kampus."
  },
  {
    id: 4,
    owner_email: "owner@nomadkos.id",
    name: "Kos Cikarang Living",
    city: "Bekasi",
    address: "Jl. Ki Hajar Dewantara, Jababeka, Cikarang",
    price: 1200000,
    room_type: "Executive Loft",
    available_rooms: 3,
    facilities: "Wi-Fi, AC, Kamar Mandi Dalam, Water Heater, Balkon",
    image_url:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
    description:
      "Hunian nyaman dengan sirkulasi udara lega dekat kawasan kampus."
  },
  {
    id: 5,
    owner_email: "owner@nomadkos.id",
    name: "Kos Dago Pojok",
    city: "Bandung",
    address: "Jl. Ir. H. Juanda (Dago), Bandung",
    price: 850000,
    room_type: "Deluxe Studio",
    available_rooms: 3,
    facilities: "Wi-Fi, Kamar Mandi Dalam, Water Heater, Meja Belajar",
    image_url:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
    description:
      "Kamar sejuk dan nyaman dengan suasana tenang untuk belajar dan istirahat."
  },
  {
    id: 6,
    owner_email: "owner@nomadkos.id",
    name: "Kos Pogung Baru",
    city: "Yogyakarta",
    address: "Jl. Kaliurang KM 5, Sleman, Yogyakarta",
    price: 650000,
    room_type: "Standard Cozy",
    available_rooms: 6,
    facilities: "Wi-Fi, Kasur, Meja Belajar, Lemari, Dapur Umum",
    image_url:
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80",
    description:
      "Lokasi favorit mahasiswa dengan akses mudah ke warung makan dan kampus."
  }
];

async function requestJson(endpoint, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      },
      signal: controller.signal,
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `HTTP ${res.status}`);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function loginRequest({ email, password, role }) {
  return requestJson("/login.php", {
    method: "POST",
    body: JSON.stringify({ email, password, role })
  });
}

export async function fetchKosts({ ownerEmail = "", fallbackToDefault = true } = {}) {
  try {
    const query = ownerEmail
      ? `?owner_email=${encodeURIComponent(ownerEmail)}`
      : "";
    const res = await requestJson(`/backend/api/kost.php${query}`);
    if (Array.isArray(res.data)) {
      if (res.data.length > 0 || !fallbackToDefault) {
        return res.data;
      }
    }
    return fallbackToDefault ? DEFAULT_KOST_LIST : [];
  } catch {
    return fallbackToDefault ? DEFAULT_KOST_LIST : [];
  }
}

export async function createKost(payload) {
  return requestJson("/backend/api/kost.php", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function fetchBookings() {
  return requestJson("/backend/api/booking.php");
}

export async function createBooking(payload) {
  return requestJson("/backend/api/booking.php", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function updateBookingStatus(id, status) {
  return requestJson("/backend/api/booking.php", {
    method: "PUT",
    body: JSON.stringify({ id, status })
  });
}