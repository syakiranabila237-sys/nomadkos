import React, { useEffect, useMemo, useState } from "react";
import {
  createKost,
  fetchBookings,
  fetchKosts,
  updateBookingStatus
} from "../services/api";

const INITIAL_KOST_FORM = {
  name: "",
  city: "Pekanbaru",
  address: "",
  price: "",
  room_type: "Standard Cozy",
  available_rooms: "3",
  facilities: "Wi-Fi, Kasur, Meja Belajar, Lemari",
  image_url:
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
  description: ""
};

function getStoredUser() {
  const keys = ["nomadkos_user", "user", "authUser", "currentUser"];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return parsed.user && typeof parsed.user === "object" ? parsed.user : parsed;
        }
      }
    } catch {
      // Abaikan JSON tidak valid
    }
  }
  return null;
}

function formatRupiah(value) {
  const num = Number(value || 0);
  return `Rp${num.toLocaleString("id-ID")}`;
}

export default function OwnerDashboard({ user: propUser, onLogout }) {
  const currentUser = useMemo(() => propUser || getStoredUser() || {}, [propUser]);
  const ownerEmail = (currentUser.email || "").trim().toLowerCase();
  const ownerId = currentUser.id || null;
  const ownerName = currentUser.name || currentUser.email || "Owner Kos";

  const [activeTab, setActiveTab] = useState("ringkasan");
  const [myKosts, setMyKosts] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [formData, setFormData] = useState(INITIAL_KOST_FORM);
  const [loading, setLoading] = useState(true);
  const [submittingKost, setSubmittingKost] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadOwnerData = async () => {
    setLoading(true);
    setFeedback({ type: "", message: "" });
    try {
      const [kostRes, bookingRes] = await Promise.all([
        fetchKosts({ ownerEmail, fallbackToDefault: false }),
        fetchBookings()
      ]);

      const filteredKosts = Array.isArray(kostRes)
        ? kostRes.filter((item) => {
            if (!ownerEmail) return true;
            const itemOwner = (item.owner_email || "").trim().toLowerCase();
            return itemOwner === ownerEmail;
          })
        : [];

      setMyKosts(filteredKosts);

      const bookingList = Array.isArray(bookingRes?.data)
        ? bookingRes.data
        : Array.isArray(bookingRes)
        ? bookingRes
        : [];
      setAllBookings(bookingList);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Gagal memuat data kos dan booking."
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwnerData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerEmail]);

  const ownedKostNameSet = useMemo(() => {
    return new Set(
      myKosts
        .map((k) => (k.name || "").trim().toLowerCase())
        .filter(Boolean)
    );
  }, [myKosts]);

  const myBookings = useMemo(() => {
    if (ownedKostNameSet.size === 0) return [];
    return allBookings.filter((b) =>
      ownedKostNameSet.has((b.kost_name || "").trim().toLowerCase())
    );
  }, [allBookings, ownedKostNameSet]);

  const totalRoomsAvailable = useMemo(() => {
    return myKosts.reduce((sum, k) => sum + Number(k.available_rooms || 0), 0);
  }, [myKosts]);

  const pendingBookingsCount = useMemo(() => {
    return myBookings.filter((b) => {
      const st = (b.status || "").trim().toLowerCase();
      return st === "pending" || st === "menunggu";
    }).length;
  }, [myBookings]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddKost = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    if (
      !formData.name.trim() ||
      !formData.city.trim() ||
      !formData.address.trim() ||
      Number(formData.price) <= 0
    ) {
      setFeedback({
        type: "error",
        message: "Nama kos, kota, alamat, dan harga per bulan wajib diisi dengan benar."
      });
      return;
    }

    setSubmittingKost(true);
    try {
      const payload = {
        name: formData.name.trim(),
        city: formData.city.trim(),
        address: formData.address.trim(),
        price: Number(formData.price),
        room_type: formData.room_type.trim() || "Standard Cozy",
        available_rooms: Math.max(0, Number(formData.available_rooms || 0)),
        facilities: formData.facilities.trim() || "Wi-Fi, Kasur, Lemari",
        image_url:
          formData.image_url.trim() ||
          "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
        description: formData.description.trim() || "Hunian kos nyaman.",
        owner_id: ownerId,
        owner_email: currentUser.email || ""
      };

      const res = await createKost(payload);
      const createdKost = res?.data || payload;

      setMyKosts((prev) => [createdKost, ...prev]);
      setFormData(INITIAL_KOST_FORM);
      setFeedback({
        type: "success",
        message: `Kos "${payload.name}" berhasil ditambahkan ke akun ${ownerName}.`
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Gagal menambahkan kos baru."
      });
    } finally {
      setSubmittingKost(false);
    }
  };

  const handleStatusChange = async (bookingId, nextStatus) => {
    setUpdatingBookingId(bookingId);
    setFeedback({ type: "", message: "" });
    try {
      await updateBookingStatus(bookingId, nextStatus);
      setAllBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: nextStatus } : item
        )
      );
      setFeedback({
        type: "success",
        message: `Status booking #${bookingId} diubah menjadi "${nextStatus}".`
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Gagal memperbarui status booking."
      });
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleLogoutClick = () => {
    if (typeof onLogout === "function") {
      onLogout();
      return;
    }
    ["nomadkos_user", "user", "authUser", "currentUser"].forEach((k) =>
      localStorage.removeItem(k)
    );
    window.location.href = "/login";
  };

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "12px",
    padding: "18px",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.05)"
  };

  const inputStyle = {
    width: "100%",
    padding: "8px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    fontSize: "13px",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    marginBottom: "4px",
    color: "#334155"
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", color: "#0f172a" }}>
      <header
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "14px 24px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "20px" }}>nomadkos.</strong>
          <nav style={{ display: "flex", gap: "14px", fontSize: "13px" }}>
            <button
              type="button"
              onClick={() => setActiveTab("ringkasan")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: activeTab === "ringkasan" ? 700 : 500,
                color: activeTab === "ringkasan" ? "#4f46e5" : "#475569"
              }}
            >
              Ringkasan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("booking")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: activeTab === "booking" ? 700 : 500,
                color: activeTab === "booking" ? "#4f46e5" : "#475569"
              }}
            >
              Daftar Booking Masuk ({myBookings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("unit")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: activeTab === "unit" ? 700 : 500,
                color: activeTab === "unit" ? "#4f46e5" : "#475569"
              }}
            >
              Unit Kos ({myKosts.length})
            </button>
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px" }}>
          <span>
            Halo, <strong>{ownerName}</strong>
            {currentUser.email ? ` (${currentUser.email})` : ""}
          </span>
          <button
            type="button"
            onClick={handleLogoutClick}
            style={{
              padding: "6px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#fff",
              cursor: "pointer"
            }}
          >
            Keluar
          </button>
        </div>
      </header>

      <main
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "24px"
        }}
      >
        {feedback.message && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 600,
              background: feedback.type === "error" ? "#fef2f2" : "#ecfdf5",
              color: feedback.type === "error" ? "#b91c1c" : "#047857",
              border: `1px solid ${feedback.type === "error" ? "#fecaca" : "#a7f3d0"}`
            }}
          >
            {feedback.message}
          </div>
        )}

        {(activeTab === "ringkasan" || activeTab === "unit") && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "14px"
            }}
          >
            <div style={cardStyle}>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Kos Milik Anda</div>
              <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>
                {myKosts.length} Kos
              </div>
            </div>
            <div style={cardStyle}>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Total Stok Kamar Tersedia</div>
              <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>
                {totalRoomsAvailable} Kamar
              </div>
            </div>
            <div style={cardStyle}>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                Booking Menunggu Konfirmasi
              </div>
              <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>
                {pendingBookingsCount}
              </div>
            </div>
          </section>
        )}

        {(activeTab === "ringkasan" || activeTab === "unit") && (
          <section style={cardStyle}>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "18px" }}>Tambah Kos Baru</h2>
            <p style={{ margin: "0 0 16px 0", fontSize: "12px", color: "#64748b" }}>
              Kos yang ditambahkan otomatis terikat ke akun{" "}
              <strong>{currentUser.email || ownerName}</strong> dan booking-nya hanya akan
              muncul di akun ini.
            </p>

            <form
              onSubmit={handleAddKost}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "12px"
              }}
            >
              <div>
                <label style={labelStyle}>Nama Kos *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Contoh: Kos Melati Panam"
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Kota / Area *</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="Contoh: Pekanbaru"
                  style={inputStyle}
                  required
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Alamat Lengkap *</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Contoh: Jl. HR. Soebrantas, Panam, Pekanbaru"
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Harga per Bulan (Rp) *</label>
                <input
                  type="number"
                  name="price"
                  min="10000"
                  step="10000"
                  value={formData.price}
                  onChange={handleInputChange}
                  placeholder="550000"
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Tipe Kamar</label>
                <input
                  type="text"
                  name="room_type"
                  value={formData.room_type}
                  onChange={handleInputChange}
                  placeholder="Standard Cozy / Deluxe Studio"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Stok Kamar Tersedia *</label>
                <input
                  type="number"
                  name="available_rooms"
                  min="0"
                  value={formData.available_rooms}
                  onChange={handleInputChange}
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Link Foto Kos (URL)</label>
                <input
                  type="url"
                  name="image_url"
                  value={formData.image_url}
                  onChange={handleInputChange}
                  placeholder="https://..."
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Fasilitas</label>
                <input
                  type="text"
                  name="facilities"
                  value={formData.facilities}
                  onChange={handleInputChange}
                  placeholder="Wi-Fi, Kasur, Meja Belajar, Kamar Mandi Dalam"
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Deskripsi Kos</label>
                <textarea
                  name="description"
                  rows="2"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Deskripsi singkat suasana kos dan lokasi sekitar..."
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="submit"
                  disabled={submittingKost}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#4f46e5",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer"
                  }}
                >
                  {submittingKost ? "Menyimpan..." : "Simpan Kos Baru"}
                </button>
              </div>
            </form>
          </section>
        )}

        {(activeTab === "ringkasan" || activeTab === "booking") && (
          <section style={cardStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                marginBottom: "12px"
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "18px" }}>Daftar Booking Masuk</h2>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Hanya menampilkan booking untuk kos yang terdaftar pada akun Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={loadOwnerData}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  fontSize: "12px",
                  cursor: "pointer"
                }}
              >
                Refresh Data
              </button>
            </div>

            {loading ? (
              <p style={{ fontSize: "13px", color: "#64748b" }}>Memuat data booking...</p>
            ) : myBookings.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#64748b" }}>
                Belum ada booking masuk untuk kos milik akun ini.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                      <th style={{ padding: "8px" }}>Penyewa</th>
                      <th style={{ padding: "8px" }}>Kos & Kota</th>
                      <th style={{ padding: "8px" }}>Tipe</th>
                      <th style={{ padding: "8px" }}>Check-in</th>
                      <th style={{ padding: "8px" }}>Durasi</th>
                      <th style={{ padding: "8px" }}>Status</th>
                      <th style={{ padding: "8px" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myBookings.map((b) => (
                      <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px" }}>
                          <strong>{b.full_name}</strong>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>{b.phone}</div>
                        </td>
                        <td style={{ padding: "8px" }}>
                          <div>{b.kost_name}</div>
                          <div style={{ fontSize: "12px", color: "#64748b" }}>{b.city}</div>
                        </td>
                        <td style={{ padding: "8px" }}>{b.room_type}</td>
                        <td style={{ padding: "8px" }}>{b.check_in}</td>
                        <td style={{ padding: "8px" }}>{b.duration_months} bln</td>
                        <td style={{ padding: "8px" }}>{b.status || "Pending"}</td>
                        <td style={{ padding: "8px" }}>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              disabled={updatingBookingId === b.id}
                              onClick={() => handleStatusChange(b.id, "Dikonfirmasi")}
                              style={{
                                padding: "4px 10px",
                                borderRadius: "6px",
                                border: "none",
                                background: "#059669",
                                color: "#fff",
                                fontSize: "12px",
                                cursor: "pointer"
                              }}
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={updatingBookingId === b.id}
                              onClick={() => handleStatusChange(b.id, "Ditolak")}
                              style={{
                                padding: "4px 10px",
                                borderRadius: "6px",
                                border: "none",
                                background: "#dc2626",
                                color: "#fff",
                                fontSize: "12px",
                                cursor: "pointer"
                              }}
                            >
                              Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {(activeTab === "ringkasan" || activeTab === "unit") && (
          <section>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "18px" }}>Daftar Unit Kos Terdaftar</h2>
            <p style={{ margin: "0 0 12px 0", fontSize: "12px", color: "#64748b" }}>
              Unit kos yang Anda kelola sendiri di akun ini.
            </p>

            {loading ? (
              <p style={{ fontSize: "13px", color: "#64748b" }}>Memuat daftar unit kos...</p>
            ) : myKosts.length === 0 ? (
              <div style={cardStyle}>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  Belum ada unit kos yang terdaftar untuk akun ini. Silakan isi form{" "}
                  <strong>Tambah Kos Baru</strong> di atas.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                  gap: "14px"
                }}
              >
                {myKosts.map((k) => (
                  <article
                    key={k.id}
                    style={{
                      ...cardStyle,
                      padding: 0,
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column"
                    }}
                  >
                    {k.image_url && (
                      <img
                        src={k.image_url}
                        alt={k.name}
                        style={{ width: "100%", height: "150px", objectFit: "cover" }}
                      />
                    )}
                    <div style={{ padding: "14px", display: "grid", gap: "6px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#4f46e5" }}>
                        {k.city}
                      </span>
                      <h3 style={{ margin: 0, fontSize: "15px" }}>{k.name}</h3>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>{k.address}</div>
                      <div style={{ fontSize: "12px", color: "#334155" }}>{k.facilities}</div>
                      <div
                        style={{
                          marginTop: "6px",
                          paddingTop: "8px",
                          borderTop: "1px solid #f1f5f9",
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "12px"
                        }}
                      >
                        <strong style={{ color: "#4f46e5" }}>
                          {formatRupiah(k.price)} / bulan
                        </strong>
                        <span>
                          {k.room_type} • Tersedia {k.available_rooms} kamar
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}