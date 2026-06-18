// --- AUTENTIFIKACIJA ---
export interface AuthResponse {
  Token?: string;
  token?: string;
  Email?: string;
  email?: string;
  NazivFlote?: string;
  nazivFlote?: string;
}

export interface LoginPayload {
  Email: string;
  Password: string;
}

export interface RegistracijaPayload {
  Email: string;
  Password: string;
  Ime: string;
  Prezime: string;
  NazivFlote: string;
}

export interface IzmenaProfilaPayload {
  Ime: string;
  Prezime: string;
  NazivFlote: string;
}

export interface IzmenaProfilaResponse {
  Poruka?: string;
  poruka?: string;
  NazivFlote?: string;
  nazivFlote?: string;
}

export interface KorisnikProfilResponse {
  ime?: string;
  prezime?: string;
  nazivFlote?: string;
}

// --- EKONOMIJA MIKROSERVIS ---
export interface KorisnikEkonomija {
  korisnikId?: string;
  KorisnikId?: string;
  krediti?: number;
  Krediti?: number;
}

export interface SvemirskiBrod {
  id?: string;
  Id?: string;
  brodId?: string;
  BrodId?: string;
  korisnikId?: string;
  KorisnikId?: string;
  naziv?: string;
  Naziv?: string;
  kapacitetSkladista?: number;
  KapacitetSkladista?: number;
  brzinaRudarenja?: number;
  BrzinaRudarenja?: number;
}

export interface ProfilEkonomije {
  korisnik?: KorisnikEkonomija;
  Korisnik?: KorisnikEkonomija;
  brodovi?: SvemirskiBrod[];
  Brodovi?: SvemirskiBrod[];
}

export interface KupiBrodPayload {
  KorisnikId: string;
  TipBroda: string;
}

export interface ProdajRuduPayload {
  KorisnikId: string;
  TipRude: string;
  Kolicina: number;
}

export interface ProdajRuduResponse {
  Poruka?: string;
  poruka?: string;
  Zaradjeno?: number;
  zaradjeno?: number;
  NoviSaldo?: number;
  noviSaldo?: number;
}

// --- UNIVERZUM MIKROSERVIS ---
export interface AsteroidDetalji {
  asteroidId?: string;
  AsteroidId?: string;
  tipRude?: string;
  TipRude?: string;
  pocetnaKolicina?: number;
  PocetnaKolicina?: number;
  preostalaKolicina?: number;
  PreostalaKolicina?: number;
}

export interface DetaljanUniverzumOpp {
  univerzumId?: string;
  UniverzumId?: string;
  naziv?: string;
  Naziv?: string;
  jeIzrudaren?: boolean;
  JeIzrudaren?: boolean;
  asteroidi?: AsteroidDetalji[];
  Asteroidi?: AsteroidDetalji[];
}

export interface GenerisiUniverzumPayload {
  KorisnikId: string;
  NazivSektora: string;
}

export interface RudariAsteroidPayload {
  UniverzumId: string;
  SektorKvadrant: string;
  AsteroidId: string;
  KolicinaZaRudarenje: number;
}

// --- GLOBALNA NOTIFIKACIJA ---
export interface Notifikacija {
  tekst: string;
  tip: "uspeh" | "greska";
}
