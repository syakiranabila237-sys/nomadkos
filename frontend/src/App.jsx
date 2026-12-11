import React, { useEffect, useState } from "react";
import LoginPage from "./pages/LoginPage";
import HomePencari from "./pages/HomePencari";
import OwnerDashboard from "./pages/OwnerDashboard";
import {
  DEFAULT_KOST_LIST,
  fetchBookings,
  fetchKosts
} from "./services/api";

const USER_STORAGE_KEY = "nomadkos_user_session";
const BOOKING_STORAGE_KEY = "nomadkos_bookings_cache";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [kostList, setKostList] = useState(DEFAULT_KOST_LIST);
  const [bookings, setBookings] = useState(() => {
    try {
      const saved = localStorage.getItem(BOOKING_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetchKosts().then(setKostList);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchBookings()
      .then((res) => {
        if (Array.isArray(res.data)) {
          setBookings(res.data);
          localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(res.data));
        }
      })
      .catch(() => {});
  }, [user]);

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
  };

  const handleBookingCreated = (newBooking) => {
    setBookings((prev) => {
      const next = [newBooking, ...prev];
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleStatusUpdated = (id, status) => {
    setBookings((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, status } : item
      );
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  // STEP 1: Jika belum login, tampilkan Halaman Login terlebih dahulu
  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // STEP 2A: Jika role Owner Kos, masuk ke Beranda Owner
  if (user.role === "owner_kos") {
    return (
      <OwnerDashboard
        user={user}
        kostList={kostList}
        bookings={bookings}
        onStatusUpdated={handleStatusUpdated}
        onLogout={handleLogout}
      />
    );
  }

  // STEP 2B: Jika role Pencari Kos, masuk ke Beranda Pencari Kos
  return (
    <HomePencari
      user={user}
      kostList={kostList}
      bookings={bookings}
      onBookingCreated={handleBookingCreated}
      onLogout={handleLogout}
    />
  );
}