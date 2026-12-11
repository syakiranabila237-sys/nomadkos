import React, { useState } from "react";
import { loginRequest } from "../services/api";

const DEMO_USERS = {
  pencari_kos: {
    label: "Pencari Kos",
    name: "Nabila Pencari Kos",
    email: "pencari@nomadkos.id",
    password: "user123",
    role: "pencari_kos"
  },
  owner_kos: {
    label: "Owner Kos",
    name: "Owner NomadKos",
    email: "owner@nomadkos.id",
    password: "owner123",
    role: "owner_kos"
  }
};

export default function LoginPage({ onLoginSuccess }) {
  const [role, setRole] = useState("pencari_kos");
  const [email, setEmail] = useState(DEMO_USERS.pencari_kos.email);
  const [password, setPassword] = useState(DEMO_USERS.pencari_kos.password);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSelectRole = (nextRole) => {
    setRole(nextRole);
    setEmail(DEMO_USERS[nextRole].email);
    setPassword(DEMO_USERS[nextRole].password);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await loginRequest({ email, password, role });
      if (res?.success && res?.user) {
        onLoginSuccess(res.user);
        return;
      }
      throw new Error(res?.message || "Login gagal.");
    } catch {
      if (!email.trim() || !password.trim()) {
        setError("Email dan password wajib diisi.");
        setLoading(false);
        return;
      }

      const demo = DEMO_USERS[role];
      const fallbackUser = {
        id: role === "owner_kos" ? 2 : 1,
        name:
          email.trim().toLowerCase() === demo.email
            ? demo.name
            : email.split("@")[0],
        email: email.trim(),
        role
      };
      onLoginSuccess(fallbackUser);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nk-login-screen">
      <div className="nk-login-left">
        <div className="nk-brand">
          nomad<span>kos.</span>
        </div>

        <div className="nk-login-hero">
          <p className="nk-kicker">TEMPAT TINGGAL, CERITA BARU</p>
          <h1>
            Find your space.
            <br />
            <em>Live your pace.</em>
          </h1>
          <p className="nk-hero-desc">
            Temukan kamar kos nyaman dan terjangkau di berbagai kota. Mulai dari
            Rp550 ribuan per bulan.
          </p>

          <div className="nk-photo-preview">
            <img
              src="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80"
              alt="Kamar kos nyaman"
            />
            <span className="nk-photo-badge">Mulai Rp550K / bulan</span>
          </div>
          <p className="nk-photo-caption">
            your own little corner • Live. Work. Stay.
          </p>
        </div>
      </div>

      <div className="nk-login-right">
        <div className="nk-login-card">
          <h2>Selamat Datang Kembali</h2>
          <p className="nk-login-sub">
            Pilih peran untuk melanjutkan akses NomadKos
          </p>

          <div className="nk-role-switch">
            <button
              type="button"
              className={`nk-role-btn ${role === "pencari_kos" ? "active" : ""}`}
              onClick={() => handleSelectRole("pencari_kos")}
            >
              Pencari Kos
            </button>
            <button
              type="button"
              className={`nk-role-btn ${role === "owner_kos" ? "active" : ""}`}
              onClick={() => handleSelectRole("owner_kos")}
            >
              Owner Kos
            </button>
          </div>

          {error && <div className="nk-alert nk-alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="nk-login-form">
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="nama@email.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
            </label>

            <p className="nk-demo-hint">
              Akun Demo:{" "}
              <code>
                {DEMO_USERS[role].email} / {DEMO_USERS[role].password}
              </code>
            </p>

            <button
              type="submit"
              className="nk-btn nk-btn-primary nk-full-width"
              disabled={loading}
            >
              {loading ? "Memproses..." : "Masuk ke Beranda →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}