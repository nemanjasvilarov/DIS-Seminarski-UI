import {
  type LoginPayload,
  type AuthResponse,
  type RegistracijaPayload,
  type ProfilEkonomije,
  type KupiBrodPayload,
  type ProdajRuduPayload,
  type ProdajRuduResponse,
  type DetaljanUniverzumOpp,
  type GenerisiUniverzumPayload,
  type RudariAsteroidPayload,
  type IzmenaProfilaPayload,
  type IzmenaProfilaResponse,
  type KorisnikProfilResponse,
} from "../tipovi/kosmos";

const IDENTITET_URL = "http://localhost:5001/api";
const EKONOMIJA_URL = "http://localhost:5002/api";
const UNIVERZUM_URL = "http://localhost:5003/api";

const getHeaders = (ukljuciBody: boolean = true): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (ukljuciBody) {
    headers["Content-Type"] = "application/json";
  }
  const token = localStorage.getItem("kosmos_token");
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

// Vraćamo unknown jer struktura može varirati pre nego što je asertujemo u samom pozivu
const obradiOdgovor = async (res: Response): Promise<unknown> => {
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(`[Greška 401] Autentifikacija neuspešna.`);
    }
    if (res.status === 403) {
      throw new Error(
        `[Greška 403] Nemate dozvolu za izvršavanje ove akcije (Forbidden).`,
      );
    }
    if (res.status === 404) {
      throw new Error(
        `[Greška 404] Resurs nije pronađen na serveru (Moguće da profil ne postoji u bazi).`,
      );
    }

    let porukaGreske = `Greška na serveru (Status: ${res.status})`;
    try {
      const klonZaGresku = res.clone();
      try {
        const json = (await klonZaGresku.json()) as Record<string, string>;
        porukaGreske = json.poruka || json.Poruka || porukaGreske;
      } catch {
        const tekstGreske = await res.text();
        if (tekstGreske && tekstGreske.trim() !== "") {
          porukaGreske = tekstGreske;
        }
      }
    } catch (e: unknown) {
      console.error("[API Parsing Error]", e);
    }
    throw new Error(porukaGreske);
  }

  if (res.status === 204) return {};

  try {
    const contentType = res.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return await res.json();
    } else {
      const tekst = await res.text();
      if (!tekst || tekst.trim() === "") return {};
      return tekst;
    }
  } catch (e: unknown) {
    console.warn("[API] Odgovor uspešan ali struktura nije standardna.", e);
    return {};
  }
};

interface JwtPayloadFormat {
  sub?: string;
  id?: string;
  nameid?: string;
  KorisnikId?: string;
  [key: string]: unknown;
}

export const getKorisnikIdIzTokena = (): string | null => {
  const token = localStorage.getItem("kosmos_token");
  if (!token) return null;
  try {
    const baza64Url = token.split(".")[1];
    const baza64 = baza64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window
        .atob(baza64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    const dekodirano = JSON.parse(jsonPayload) as JwtPayloadFormat;
    console.log("[KAPETAN LOG] Sadržaj tokena:", dekodirano);
    const id =
      dekodirano.sub ||
      dekodirano.id ||
      dekodirano.nameid ||
      dekodirano.KorisnikId ||
      dekodirano[
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"
      ];

    return id ? String(id) : null;
  } catch (e: unknown) {
    console.error("Greška pri dekodiranju tokena na klijentu:", e);
    return null;
  }
};

export const kosmosServis = {
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const res = await fetch(`${IDENTITET_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as AuthResponse;
  },

  registracija: async (payload: RegistracijaPayload): Promise<AuthResponse> => {
    const res = await fetch(`${IDENTITET_URL}/auth/registracija`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as AuthResponse;
  },

  izmeniProfil: async (
    payload: IzmenaProfilaPayload,
  ): Promise<IzmenaProfilaResponse> => {
    const token = localStorage.getItem("kosmos_token");
    const res = await fetch(`${IDENTITET_URL}/auth/profil`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as IzmenaProfilaResponse;
  },

  getProfil: async (korisnikId: string): Promise<ProfilEkonomije> => {
    if (!korisnikId || korisnikId === "undefined") {
      throw new Error("Greška na klijentu: KorisnikId nije pronađen u sesiji.");
    }
    const token = localStorage.getItem("kosmos_token");
    const res = await fetch(`${EKONOMIJA_URL}/ekonomija/profil/${korisnikId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const podaci = await obradiOdgovor(res);
    return podaci as ProfilEkonomije;
  },

  vratiProfilKorisnika: async (): Promise<KorisnikProfilResponse> => {
    const token = localStorage.getItem("kosmos_token");
    const res = await fetch(`${IDENTITET_URL}/auth/profil`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const podaci = await obradiOdgovor(res);
    return podaci as KorisnikProfilResponse;
  },

  kupiBrod: async (payload: KupiBrodPayload): Promise<{ poruka: string }> => {
    const res = await fetch(`${EKONOMIJA_URL}/ekonomija/kupi-brod`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as { poruka: string };
  },

  obrisiBrod: async (brodId: string): Promise<string> => {
    if (!brodId || brodId === "undefined") {
      throw new Error("Greška na klijentu: ID broda nije ispravan.");
    }
    const token = localStorage.getItem("kosmos_token");
    const res = await fetch(`${EKONOMIJA_URL}/ekonomija/brodovi/${brodId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const podaci = await obradiOdgovor(res);
    return podaci as string;
  },

  prodajRudu: async (
    payload: ProdajRuduPayload,
  ): Promise<ProdajRuduResponse> => {
    const res = await fetch(`${EKONOMIJA_URL}/ekonomija/prodaj-rudu`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as ProdajRuduResponse;
  },

  getListajSve: async (): Promise<DetaljanUniverzumOpp[]> => {
    const res = await fetch(`${UNIVERZUM_URL}/univerzum/listaj-sve`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as DetaljanUniverzumOpp[];
  },

  kreirajUniverzum: async (
    payload: GenerisiUniverzumPayload,
  ): Promise<unknown> => {
    const res = await fetch(`${UNIVERZUM_URL}/univerzum/generisi`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return await obradiOdgovor(res);
  },

  rudariAsteroid: async (payload: RudariAsteroidPayload): Promise<string> => {
    const res = await fetch(`${UNIVERZUM_URL}/univerzum/rudari`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const podaci = await obradiOdgovor(res);
    return podaci as string;
  },

  obrisiUniverzum: async (univerzumId: string): Promise<string> => {
    if (!univerzumId || univerzumId === "undefined") {
      throw new Error("Greška na klijentu: ID univerzuma nije ispravan.");
    }
    const token = localStorage.getItem("kosmos_token");
    const res = await fetch(`${UNIVERZUM_URL}/univerzum/${univerzumId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const podaci = await obradiOdgovor(res);
    return podaci as string;
  },
};
