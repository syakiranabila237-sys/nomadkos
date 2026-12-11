import React, { useMemo, useState } from "react";
import { createBooking } from "../services/api";

export default function HomePencari({
  user,
  kostList,
  bookings,
  onBookingCreated,
  onLogout
}) {
  const [selectedCity, setSelectedCity] = useState("Semua Kota");
  const [selectedType, setSelectedType] = useState("Semua Tipe");
  const [maxPrice, setMaxPrice] = useState(2000000);
  const [keyword, setKeyword] = useState("");

  const [selectedKost, setSelectedKost] = useState(
    kostList[0] || {
      name: "Kos Melati Panam",
      city: "Pekanbaru",
      room_type: "Standard Cozy"
    }
  );

  const [form, setForm] = useState({
    full_name: user?.name || "",
    email: user?.email || "",
    phone: "",
    check_in: "",
    duration_months: 3,
    notes: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const cityOptions = useMemo(() => {
    const cities = Array.from(new Set(kostList.map((k) => k.city)));
    return ["Semua Kota", ...cities];
  }, [kostList]);

  const filteredKosts = useMemo(() => {
    return kostList.filter((item) => {
      const matchCity =
        selectedCity === "Semua Kota" || item.city === selectedCity;
      const matchType =
        selectedType === "Semua Tipe" || item.room_type === selectedType;
      const matchPrice = Number(item.price) <= Number(maxPrice);
      const q = keyword.trim().toLowerCase();
      const matchKeyword =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.facilities.toLowerCase().includes(q);
      return matchCity && matchType && matchPrice && matchKeyword;
    });
  }, [kostList, selectedCity, selectedType, maxPrice, keyword]);

  const myBookings = useMemo(() => {
    return bookings.filter(
      (b) => b.email?.toLowerCase() === user?.email?.toLowerCase()
    );
  }, [bookings, user]);

  const handleChooseKost = (kost) => {
    setSelectedKost(kost);
    const el = document.getElementById("booking-form-section");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleResetFilter = () => {
    setSelectedCity("Semua Kota");
    setSelectedType("Semua Tipe");
    setMaxPrice(2000000);
    setKeyword("");
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    const payload = {
      full_name: form.full_name,
      email: form.email,
      phone: form.phone,
      kost_name: selectedKost.name,
      city: selectedKost.city,
      room_type: selectedKost.room_type,
      check_in: form.check_in,
      duration_months: Number(form.duration_months),
      notes: form.notes,
      status: "Pending"
    };

    try {
      const res = await createBooking(payload);
      const saved = res?.data || { ...payload, id: Date.now() };
      onBookingCreated(saved);
      setFeedback({
        type: "success",
        text: `Booking untuk ${selectedKost.name} (${selectedKost.city}) berhasil dikirim!`
      });
    } catch {
      const localSaved = { ...payload, id: Date.now() };
      onBookingCreated(localSaved);
      setFeedback({
        type: "info",
        text: "Booking tersimpan di sesi lokal (server Vanny belum terhubung)."
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="nk-page">
      <header className="nk-navbar">
        <a href="#top" className="nk-brand">
          nomad<span>kos.</span>
        </a>

        <nav className="nk-nav-links">
          <a href="#filter-section">Cari & Filter Kota</a>
          <a href="#booking-form-section">Form Booking</a>
          <a href="#my-bookings-section">Booking Saya ({myBookings.length})</a>
        </nav>

        <div className="nk-auth-box">
          <span className="nk-user-badge">Halo, {user.name} (Pencari Kos)</span>
          <button
            type="button"
            className="nk-btn nk-btn-outline"
            onClick={onLogout}
          >
            Keluar
          </button>
        </div>
      </header>

      <main id="top">
        <section className="nk-hero">
          <div className="nk-hero-content">
            <p className="nk-kicker">BERANDA PENCARI KOS</p>
            <h1>
              Pilih kota tujuan,
              <br />
              <em>temukan kos pas.</em>
            </h1>
            <p className="nk-hero-desc">
              Filter kamar kos berdasarkan kota, harga maksimal per bulan, tipe
              kamar, dan fasilitas yang kamu butuhkan.
            </p>
          </div>

          <div className="nk-hero-photo-box">
            <img
              src="https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80"
              alt="Suasana kamar kos"
            />
          </div>
        </section>

        <section id="filter-section" className="nk-section nk-section-alt">
          <h2>Filter Pencarian Kos</h2>
          <div className="nk-filter-bar">
            <label>
              Pilih Kota
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Tipe Kamar
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="Semua Tipe">Semua Tipe</option>
                <option value="Standard Cozy">Standard Cozy</option>
                <option value="Deluxe Studio">Deluxe Studio</option>
                <option value="Executive Loft">Executive Loft</option>
              </select>
            </label>

            <label>
              Maksimal Harga: Rp{Number(maxPrice).toLocaleString("id-ID")}
              <input
                type="range"
                min="500000"
                max="2000000"
                step="50000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
              />
            </label>

            <label>
              Cari Alamat / Fasilitas
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Contoh: AC, Panam, Wi-Fi..."
              />
            </label>
          </div>

          <div className="nk-filter-summary">
            <span>
              Menampilkan <strong>{filteredKosts.length}</strong> kamar kos
              {selectedCity !== "Semua Kota" ? ` di ${selectedCity}` : ""}
            </span>
            <button
              type="button"
              className="nk-btn nk-btn-outline"
              onClick={handleResetFilter}
            >
              Reset Filter
            </button>
          </div>

          {filteredKosts.length === 0 ? (
            <div className="nk-empty-box">
              Tidak ada kos yang cocok dengan filter ini. Coba ubah kota atau
              naikkan batas harga.
            </div>
          ) : (
            <div className="nk-grid-3">
              {filteredKosts.map((kost) => (
                <article key={kost.id} className="nk-room-card">
                  <div className="nk-room-img-wrap">
                    <img src={kost.image_url} alt={kost.name} />
                    <span className="nk-city-tag">{kost.city}</span>
                  </div>
                  <div className="nk-room-body">
                    <span className="nk-room-badge">{kost.room_type}</span>
                    <h3>{kost.name}</h3>
                    <p className="nk-room-address">{kost.address}</p>
                    <p className="nk-room-price">
                      Rp{Number(kost.price).toLocaleString("id-ID")} / bulan
                    </p>
                    <p className="nk-room-desc">{kost.description}</p>
                    <p className="nk-room-meta">
                      Fasilitas: {kost.facilities} • Sisa {kost.available_rooms}{" "}
                      kamar
                    </p>
                    <button
                      type="button"
                      className="nk-btn nk-btn-primary nk-full-width"
                      onClick={() => handleChooseKost(kost)}
                    >
                      Booking Kos Ini
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="booking-form-section" className="nk-section">
          <h2>Form Pengajuan Booking</h2>
          <p className="nk-subtext">
            Kos terpilih: <strong>{selectedKost.name}</strong> (
            {selectedKost.city} — {selectedKost.room_type})
          </p>

          {feedback.text && (
            <div className={`nk-alert nk-alert-${feedback.type}`}>
              {feedback.text}
            </div>
          )}

          <form className="nk-form" onSubmit={handleBookingSubmit}>
            <div className="nk-form-grid">
              <label>
                Nama Lengkap
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, full_name: e.target.value }))
                  }
                  required
                />
              </label>

              <label>
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </label>

              <label>
                No. WhatsApp
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  required
                  placeholder="08xxxxxxxxxx"
                />
              </label>

              <label>
                Tanggal Check-in
                <input
                  type="date"
                  value={form.check_in}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, check_in: e.target.value }))
                  }
                  required
                />
              </label>

              <label>
                Durasi Sewa (Bulan)
                <input
                  type="number"
                  min="1"
                  max="24"
                  value={form.duration_months}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, duration_months: e.target.value }))
                  }
                  required
                />
              </label>
            </div>

            <label className="nk-notes-label">
              Catatan Tambahan
              <textarea
                rows="3"
                value={form.notes}
                onChange={(e) =>
                  setForm((p) => ({ ...p, notes: e.target.value }))
                }
                placeholder="Misalnya jam kedatangan atau permintaan khusus..."
              />
            </label>

            <button
              type="submit"
              className="nk-btn nk-btn-primary"
              disabled={submitting}
            >
              {submitting ? "Mengirim..." : "Kirim Pengajuan Booking"}
            </button>
          </form>
        </section>

        <section id="my-bookings-section" className="nk-section nk-section-alt">
          <h2>Riwayat Booking Saya</h2>
          {myBookings.length === 0 ? (
            <div className="nk-empty-box">
              Kamu belum memiliki pengajuan booking.
            </div>
          ) : (
            <div className="nk-table-wrap">
              <table className="nk-table">
                <thead>
                  <tr>
                    <th>Nama Kos</th>
                    <th>Kota</th>
                    <th>Tipe</th>
                    <th>Check-in</th>
                    <th>Durasi</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myBookings.map((b) => (
                    <tr key={b.id}>
                      <td>{b.kost_name || "-"}</td>
                      <td>{b.city || "-"}</td>
                      <td>{b.room_type}</td>
                      <td>{b.check_in}</td>
                      <td>{b.duration_months} bln</td>
                      <td>
                        <span
                          className={`nk-status nk-status-${(
                            b.status || "Pending"
                          ).toLowerCase()}`}
                        >
                          {b.status || "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}