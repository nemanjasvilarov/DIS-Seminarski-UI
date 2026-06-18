import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { kosmosServis } from "../api/kosmosServis";
import type {
  LoginPayload,
  RegistracijaPayload,
  AuthResponse,
} from "../tipovi/kosmos";

interface AuthProps {
  onAuthSuccess: () => void;
}

export function Auth({ onAuthSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [nazivFlote, setNazivFlote] = useState("");
  const [greska, setGreska] = useState("");

  const authMutation = useMutation<
    AuthResponse,
    Error,
    LoginPayload | RegistracijaPayload
  >({
    mutationFn: (payload: LoginPayload | RegistracijaPayload) => {
      if ("NazivFlote" in payload) {
        return kosmosServis.registracija(payload);
      }
      return kosmosServis.login(payload);
    },
    onSuccess: (data: AuthResponse) => {
      console.log("Odgovor sa Identitet API-ja:", data);

      if (data && typeof data === "object") {
        const jwtToken = data.Token || data.token;

        if (jwtToken) {
          localStorage.setItem("kosmos_token", jwtToken);
          onAuthSuccess();
          return;
        }
      }

      if (!isLogin) {
        setIsLogin(true);
        setIme("");
        setPrezime("");
        setNazivFlote("");
        alert(
          "Registracija uspešna! Prijavite se na terminal sa vašom lozinkom.",
        );
      } else {
        setGreska(
          "Sistem nije uspeo da očita bezbednosni token. Proverite F12 konzolu.",
        );
      }
    },
    onError: (err: Error) => {
      setGreska(err.message || "Greška prilikom autorizacije.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGreska("");

    if (isLogin) {
      const loginData: LoginPayload = { Email: email, Password: password };
      authMutation.mutate(loginData);
    } else {
      const regData: RegistracijaPayload = {
        Email: email,
        Password: password,
        Ime: ime,
        Prezime: prezime,
        NazivFlote: nazivFlote,
      };
      authMutation.mutate(regData);
    }
  };

  // Kompatibilnost za Tanstack v4 i v5 bez upotrebe 'any' asertacije
  const isPending =
    "isPending" in authMutation
      ? (authMutation as { isPending: boolean }).isPending
      : "isLoading" in authMutation
        ? (authMutation as { isLoading: boolean }).isLoading
        : false;

  return (
    <div className="auth-card">
      <h2>
        {isLogin
          ? "🛰️ Pristup Kosmičkom Terminalu"
          : "🚀 Registracija Novog Kapetana"}
      </h2>

      {greska && <div className="obavestenje greska">{greska}</div>}

      <form onSubmit={handleSubmit}>
        {!isLogin && (
          <>
            <div className="form-group">
              <label>Ime Kapetana:</label>
              <input
                type="text"
                value={ime}
                onChange={(e) => setIme(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Prezime Kapetana:</label>
              <input
                type="text"
                value={prezime}
                onChange={(e) => setPrezime(e.target.value)}
                required
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label>Email Kapetana:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Kvantni Ključ (Šifra):</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {!isLogin && (
          <div className="form-group">
            <label>Početni Naziv Vaše Flote:</label>
            <input
              type="text"
              value={nazivFlote}
              onChange={(e) => setNazivFlote(e.target.value)}
              required
            />
          </div>
        )}

        <button type="submit" className="btn-kupi" disabled={isPending}>
          {isPending
            ? "Uspostavljam vezu..."
            : isLogin
              ? "Prijavi Se"
              : "Registruj Profil"}
        </button>
      </form>

      <p
        onClick={() => {
          setIsLogin(!isLogin);
          setGreska("");
        }}
        className="toggle-auth"
      >
        {isLogin
          ? "Nemate profil? Pokrenite registraciju ovde"
          : "Već imate bazu? Prebacite se na prijavu"}
      </p>
    </div>
  );
}
