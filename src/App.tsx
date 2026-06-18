import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { kosmosServis, getKorisnikIdIzTokena } from "./api/kosmosServis";
import { Auth } from "./komponente/Auth";
import type {
  Notifikacija,
  KupiBrodPayload,
  RudariAsteroidPayload,
  DetaljanUniverzumOpp,
  AsteroidDetalji,
  ProfilEkonomije,
  SvemirskiBrod,
  KorisnikProfilResponse,
} from "./tipovi/kosmos";
import "./App.css";

function App() {
  const queryClient = useQueryClient();

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem("kosmos_token");
  });

  const [trenutniKorisnikId, setTrenutniKorisnikId] = useState<string>(() => {
    const sacuvaniToken = localStorage.getItem("kosmos_token");
    if (sacuvaniToken && sacuvaniToken !== "null" && sacuvaniToken !== "") {
      try {
        const id = getKorisnikIdIzTokena();
        if (id) {
          console.log("[KAPETAN LOG] Uspešno inicijalizovan GUID:", id);
          return id;
        }
      } catch (e) {
        console.error("[KAPETAN LOG] Greška pri inicijalnom čitanju tokena", e);
      }
    }
    return "";
  });

  const [tipBroda, setTipBroda] = useState<string>("transporter");
  const [laserPower, setLaserPower] = useState<number>(10);
  const [novoIme, setNovoIme] = useState<string>("");
  const [novoPrezime, setNovoPrezime] = useState<string>("");
  const [noviNazivFlote, setNoviNazivFlote] = useState<string>("");
  const [noviNazivUniverzuma, setNoviNazivUniverzuma] = useState<string>("");
  const [prikaziIzmenu, setPrikaziIzmenu] = useState<boolean>(false);
  const [notifikacija, setNotifikacija] = useState<Notifikacija | null>(null);

  const prikaziPoruku = (poruka: string, tip: "uspeh" | "greska") => {
    setNotifikacija({ tekst: poruka, tip });
    setTimeout(() => setNotifikacija(null), 5000);
  };

  const odjaviSe = () => {
    localStorage.removeItem("kosmos_token");
    setToken(null);
    setTrenutniKorisnikId("");
  };

  const handleAuthSuccess = () => {
    setTimeout(() => {
      const noviToken = localStorage.getItem("kosmos_token");
      if (noviToken) {
        setToken(noviToken);
        const id = getKorisnikIdIzTokena();
        if (id) {
          console.log("[KAPETAN LOG] Logovanje uspešno! Novi GUID:", id);
          setTrenutniKorisnikId(id);
        } else {
          console.warn(
            "[KAPETAN LOG] Token upisan, ali getKorisnikIdIzTokena() je vratio null!",
          );
        }
      }
    }, 200);
  };

  // --- TANSTACK UPITI ---
  const { data: rawProfil, isLoading: loadingProfil } =
    useQuery<ProfilEkonomije>({
      queryKey: ["profil", trenutniKorisnikId],
      queryFn: () => kosmosServis.getProfil(trenutniKorisnikId),
      enabled:
        !!token &&
        !!trenutniKorisnikId &&
        trenutniKorisnikId !== "test-user-id",
      retry: false,
    });

  const { data: korisnikProfil } = useQuery<KorisnikProfilResponse>({
    queryKey: ["profilIzTokenaJedinstveniKljuc"],
    queryFn: () => kosmosServis.vratiProfilKorisnika(),
    enabled: !!localStorage.getItem("kosmos_token"),
    retry: false,
  });

  const { data: rawUniverzumi = [], isLoading: loadingUniverzum } = useQuery<
    DetaljanUniverzumOpp[]
  >({
    queryKey: ["univerzumi"],
    queryFn: () =>
      kosmosServis.getListajSve().catch(() => [] as DetaljanUniverzumOpp[]),
    enabled: !!token,
    retry: false,
  });

  // --- STRUKTURNO MAPIRANJE ---
  const korisnikPodaci = rawProfil?.korisnik || rawProfil?.Korisnik;
  const brodoviLista = rawProfil?.brodovi || rawProfil?.Brodovi || [];
  const kreditiKorisnika =
    korisnikPodaci?.krediti ?? korisnikPodaci?.Krediti ?? 0;
  const prikazaniSvemiri: DetaljanUniverzumOpp[] = Array.isArray(rawUniverzumi)
    ? rawUniverzumi
    : [];

  const placeholderIme = korisnikProfil?.ime || "Unesite ime";
  const placeholderPrezime = korisnikProfil?.prezime || "Unesite prezime";
  const placeholderFlota = korisnikProfil?.nazivFlote || "Unesite naziv flote";

  // --- TANSTACK MUTACIJE ---
  const kreirajUniverzumMutation = useMutation({
    mutationFn: kosmosServis.kreirajUniverzum,
    onSuccess: () => {
      prikaziPoruku("Kvantni sektor uspešno konstruisan!", "uspeh");
      setNoviNazivUniverzuma("");
      queryClient.invalidateQueries({ queryKey: ["univerzumi"] });
    },
    onError: (err: Error) => prikaziPoruku(err.message, "greska"),
  });

  const izmeniProfilMutation = useMutation({
    mutationFn: kosmosServis.izmeniProfil,
    onSuccess: (data: { Poruka?: string; poruka?: string }) => {
      const msg = data?.Poruka || data?.poruka || "Podaci kapetana ažurirani.";
      prikaziPoruku(msg, "uspeh");
      setPrikaziIzmenu(false);
      setNovoIme("");
      setNovoPrezime("");
      setNoviNazivFlote("");
      queryClient.invalidateQueries({
        queryKey: ["profil", trenutniKorisnikId],
      });
      queryClient.invalidateQueries({
        queryKey: ["profilIzTokenaJedinstveniKljuc"],
      });
    },
    onError: (err: Error) => prikaziPoruku(err.message, "greska"),
  });

  const kupiBrodMutation = useMutation({
    mutationFn: (payload: KupiBrodPayload) => kosmosServis.kupiBrod(payload),
    onSuccess: () => {
      prikaziPoruku("Nova letelica isporučena u hangar!", "uspeh");
      queryClient.invalidateQueries({
        queryKey: ["profil", trenutniKorisnikId],
      });
    },
    onError: (err: Error) => prikaziPoruku(err.message, "greska"),
  });

  const obrisiBrodMutation = useMutation({
    mutationFn: (brodId: string) => kosmosServis.obrisiBrod(brodId),
    onSuccess: (porukaSaServera) => {
      prikaziPoruku(porukaSaServera || "Brod je uspešno demontiran.", "uspeh");
      queryClient.invalidateQueries({
        queryKey: ["profil", trenutniKorisnikId],
      });
    },
    onError: (err: Error) => prikaziPoruku(err.message, "greska"),
  });

  const supernovaMutation = useMutation({
    mutationFn: (univerzumId: string) =>
      kosmosServis.obrisiUniverzum(univerzumId),
    onSuccess: (porukaSaServera) => {
      prikaziPoruku(
        porukaSaServera || "Zvezdani sistem uspešno kolapsirao.",
        "uspeh",
      );
      queryClient.invalidateQueries({ queryKey: ["univerzumi"] });
    },
    onError: (err: Error) => prikaziPoruku(err.message, "greska"),
  });

  const rudariIProdajMutation = useMutation({
    mutationFn: async (podaci: {
      payloadRudarenje: RudariAsteroidPayload;
      tipRude: string;
    }) => {
      const msgIskopano = await kosmosServis.rudariAsteroid(
        podaci.payloadRudarenje,
      );
      try {
        const resProdaja = await kosmosServis.prodajRudu({
          KorisnikId: trenutniKorisnikId,
          TipRude: podaci.tipRude,
          Kolicina: podaci.payloadRudarenje.KolicinaZaRudarenje,
        });
        const porukaKapetana =
          resProdaja.Poruka || resProdaja.poruka || "Uspešna prodaja";
        const zarada = resProdaja.Zaradjeno ?? resProdaja.zaradjeno ?? 0;
        return `${msgIskopano} | ${porukaKapetana} (+${zarada} 🪙)`;
      } catch {
        return `${msgIskopano} (Kargo uskladišten, trgovačka stanica offline)`;
      }
    },
    onSuccess: (poruka) => {
      prikaziPoruku(poruka, "uspeh");
      queryClient.invalidateQueries({ queryKey: ["univerzumi"] });
      queryClient.invalidateQueries({
        queryKey: ["profil", trenutniKorisnikId],
      });
    },
    onError: (err: Error) => prikaziPoruku(err.message, "greska"),
  });

  if (!token || !trenutniKorisnikId || trenutniKorisnikId === "test-user-id") {
    return (
      <div className="kosmos-container centered">
        <Auth onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  return (
    <div className="kosmos-container">
      <div className="main-header">
        <h1>
          🌌 OMNI TERMINAL <span className="tag-ts">MICROSERVISI AKTIVNI</span>
        </h1>
        <button className="btn-obrisi" onClick={odjaviSe}>
          🔒 ODJAVI SE
        </button>
      </div>

      {notifikacija && (
        <div className={`obavestenje ${notifikacija.tip}`}>
          {notifikacija.tekst}
        </div>
      )}

      <div className="grid-layout">
        {/* LEVA STRANA: STATUS FLOTE */}
        <div className="sekcija">
          <div className="section-header">
            <h2>💳 STATUS FLOTE & KAPETANA</h2>
            <button
              className="btn-rudari small"
              onClick={() => setPrikaziIzmenu(!prikaziIzmenu)}
            >
              {prikaziIzmenu ? "X CANCEL" : "⚙️ MOD"}
            </button>
          </div>

          {prikaziIzmenu && (
            <form
              className="izmena-profila-box"
              onSubmit={(e) => {
                e.preventDefault(); // Sprečava osvežavanje stranice
                izmeniProfilMutation.mutate({
                  Ime:
                    novoIme.trim() !== ""
                      ? novoIme.trim()
                      : placeholderIme || "",
                  Prezime:
                    novoPrezime.trim() !== ""
                      ? novoPrezime.trim()
                      : placeholderPrezime || "",
                  NazivFlote:
                    noviNazivFlote.trim() !== ""
                      ? noviNazivFlote.trim()
                      : placeholderFlota || "",
                });
              }}
            >
              <h3>MODIFIKACIJA PODATAKA</h3>

              <div className="form-group">
                <input
                  type="text"
                  placeholder={placeholderIme}
                  value={novoIme}
                  onChange={(e) => setNovoIme(e.target.value)}
                  /* REQURIED JE SKLONJEN - polje može biti prazno */
                />
              </div>

              <div className="form-group">
                <input
                  type="text"
                  placeholder={placeholderPrezime}
                  value={novoPrezime}
                  onChange={(e) => setNovoPrezime(e.target.value)}
                />
              </div>

              <div className="form-group row-layout">
                <input
                  type="text"
                  placeholder={placeholderFlota}
                  value={noviNazivFlote}
                  onChange={(e) => setNoviNazivFlote(e.target.value)}
                />

                <button
                  className="btn-rudari"
                  type="submit"
                  disabled={izmeniProfilMutation.isPending}
                >
                  {izmeniProfilMutation.isPending ? "ČUVANJE..." : "SACUVAJ"}
                </button>
              </div>
            </form>
          )}

          {loadingProfil && (
            <p className="pulsing">Učitavanje podataka iz centralne baze...</p>
          )}

          <p>
            <strong>Kapetan</strong>
            <code>
              {korisnikProfil?.ime} {korisnikProfil?.prezime}
            </code>
          </p>
          <p>
            <strong>Kapetanov kod</strong>
            <code>{trenutniKorisnikId}</code>
          </p>
          <div className="krediti">SALDO: {kreditiKorisnika} KREDITA</div>

          <h3>🛸 OPERATIVNE LETELICE ({brodoviLista.length})</h3>
          <ul className="lista-brodova">
            {brodoviLista.map((brod: SvemirskiBrod, index: number) => {
              const bId = brod.id || brod.Id || brod.brodId || brod.BrodId;
              const bNaziv = brod.naziv || brod.Naziv || "Nepoznata krstarica";
              const bKapacitet =
                brod.kapacitetSkladista || brod.KapacitetSkladista || 0;
              const bBrzina = brod.brzinaRudarenja || brod.BrzinaRudarenja || 0;

              return (
                <li key={bId || `brod-${index}`} className="stavka-broda">
                  <div>
                    <strong>{bNaziv}</strong>
                    {bId ? (
                      <small style={{ color: "var(--me-cyan)" }}>
                        {" "}
                        (GUID: {bId.substring(0, 5)}...)
                      </small>
                    ) : (
                      <small style={{ color: "red" }}> (NO ID)</small>
                    )}
                    <br />
                    <small>
                      📦 Prtljag: {bKapacitet}t | ⛏️ Ekstrakcija: {bBrzina}x
                    </small>
                  </div>
                  <button
                    className="btn-obrisi"
                    onClick={() => {
                      if (bId) obrisiBrodMutation.mutate(bId);
                    }}
                  >
                    RECIKLIRAJ
                  </button>
                </li>
              );
            })}
          </ul>

          <hr style={{ borderColor: "var(--me-border)", margin: "20px 0" }} />

          <h3>🛒 BRODOGRADILIŠTE</h3>
          <div className="kupovina-kontrole">
            <select
              value={tipBroda}
              onChange={(e) => setTipBroda(e.target.value)}
            >
              <option value="transporter">Teski Transporter (500 🪙)</option>
              <option value="presretač">Borbeni presretac (800 🪙)</option>
              <option value="rudar_v2">
                Rudar Dubokog Svemira V2 (1200 🪙)
              </option>
            </select>
            <button
              className="btn-kupi"
              onClick={() =>
                kupiBrodMutation.mutate({
                  KorisnikId: trenutniKorisnikId,
                  TipBroda: tipBroda,
                })
              }
            >
              RECRUIT
            </button>
          </div>
        </div>

        {/* DESNA STRANA: GALAXY SCANNER */}
        <div className="sekcija">
          <h2>🌌 SKENER GALAKSIJE</h2>

          <div className="izmena-profila-box kreiranje-univerzuma-box">
            <h3>⚡ KREIRAJ NOVI ZVEZDANI SEKTOR</h3>
            <div className="form-group row-layout">
              <input
                type="text"
                placeholder="Unesite naziv sektora..."
                value={noviNazivUniverzuma}
                onChange={(e) => setNoviNazivUniverzuma(e.target.value)}
              />
              <button
                className="btn-rudari"
                onClick={() =>
                  kreirajUniverzumMutation.mutate({
                    KorisnikId: trenutniKorisnikId,
                    NazivSektora: noviNazivUniverzuma || "Milky Way Cluster",
                  })
                }
              >
                RASPOREDI
              </button>
            </div>
          </div>

          <div className="rudarenje-podesavanje">
            <label>Snaga Modulacije Lasera: </label>
            <input
              type="number"
              value={laserPower}
              onChange={(e) => setLaserPower(Number(e.target.value))}
            />
          </div>

          {loadingUniverzum && (
            <p className="pulsing">Skeniranje sektorskih koordinata...</p>
          )}

          {prikazaniSvemiri.map((uni: DetaljanUniverzumOpp, index: number) => {
            const uId = uni.univerzumId || uni.UniverzumId || `uni-${index}`;
            const uNaziv = uni.naziv || uni.Naziv || "Sektor bez imena";
            const uIzrudaren = uni.jeIzrudaren || uni.JeIzrudaren || false;
            const uAsteroidi = uni.asteroidi || uni.Asteroidi || [];

            return (
              <div key={uId} className="univerzum-kartica">
                <div className="univerzum-zaglavlje">
                  <h3>
                    {uNaziv}{" "}
                    {uIzrudaren && (
                      <span className="iscrpljeno-tag">ISCRPLJEN</span>
                    )}
                  </h3>
                  <button
                    className="btn-supernova"
                    onClick={() => supernovaMutation.mutate(uId)}
                  >
                    💥 SUPERNOVA
                  </button>
                </div>

                <table className="tabela-asteroidi">
                  <thead>
                    <tr>
                      <th>ASTEROID KODE</th>
                      <th>RESURSI</th>
                      <th>KAPACITET</th>
                      <th>AKCIJA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uAsteroidi.map((ast: AsteroidDetalji, idx: number) => {
                      const aId =
                        ast.asteroidId || ast.AsteroidId || `ast-${idx}`;
                      const aTip = ast.tipRude || ast.TipRude || "Gvozdje";
                      const aPreostalo =
                        ast.preostalaKolicina ?? ast.PreostalaKolicina ?? 0;
                      const aPocetno =
                        ast.pocetnaKolicina ?? ast.PocetnaKolicina ?? 100;

                      return (
                        <tr key={aId}>
                          <td>
                            <code>
                              {String(aId).substring(0, 8).toUpperCase()}
                            </code>
                          </td>
                          <td>
                            <span className={`ruda ${aTip.toLowerCase()}`}>
                              {aTip}
                            </span>
                          </td>
                          <td>
                            {aPreostalo} / {aPocetno} t
                          </td>
                          <td>
                            <button
                              className="btn-rudari"
                              disabled={uIzrudaren || aPreostalo <= 0}
                              onClick={() =>
                                rudariIProdajMutation.mutate({
                                  payloadRudarenje: {
                                    UniverzumId: uId,
                                    SektorKvadrant: "X0_Y0",
                                    AsteroidId: String(aId),
                                    KolicinaZaRudarenje: laserPower,
                                  },
                                  tipRude: aTip,
                                })
                              }
                            >
                              RUDARI I PRODAJ
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default App;
