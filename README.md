# ioBroker Adapter: SMA Sunny Boy (sma-sunnyboy)

Liest automatisch **alle Datenpunkte** eines SMA Sunny Boy Wechselrichters via **Modbus TCP** aus und legt sie als ioBroker-Objekte an. Kein manuelles Konfigurieren von Einzelregistern nötig.

---

## Unterstützte Geräte

- SMA Sunny Boy 3.0 / 3.6 / 4.0 / **5.0** / 6.0 (1AV-41)
- Alle SMA-Wechselrichter mit Modbus TCP Interface und Unit ID 3

---

## Automatisch angelegte Datenpunkte

```
sma-sunnyboy.0.
├── info.connection                    ← Verbindungsstatus (true/false)
├── device.
│   ├── status                         ← Betriebszustand (Text)
│   └── gridRelay                      ← Netzrelais-Status
├── yield.
│   ├── total_Wh                       ← Gesamtertrag in Wh
│   ├── today_Wh                       ← Tagesertrag in Wh
│   ├── operatingTime_s                ← Betriebszeit in Sekunden
│   └── feedInTime_s                   ← Einspeisedauer in Sekunden
├── ac.
│   ├── power_W                        ← AC-Wirkleistung gesamt (W)
│   ├── powerL1_W / powerL2_W / ...    ← Wirkleistung pro Phase
│   ├── voltageL1_V / voltageL2_V / .. ← Spannung pro Phase (V)
│   ├── currentL1_A / currentL2_A / .. ← Strom pro Phase (A)
│   ├── frequency_Hz                   ← Netzfrequenz (Hz)
│   ├── apparentPower_VA               ← Scheinleistung (VA)
│   ├── reactivePower_var              ← Blindleistung (var)
│   └── powerFactor                    ← Leistungsfaktor cos φ
├── dc.
│   ├── string1.current_A              ← DC-Strom String 1 (A)
│   ├── string1.voltage_V              ← DC-Spannung String 1 (V)
│   ├── string1.power_W                ← DC-Leistung String 1 (W)
│   ├── string2.current_A              ← DC-Strom String 2 (A)
│   ├── string2.voltage_V              ← DC-Spannung String 2 (V)
│   └── string2.power_W                ← DC-Leistung String 2 (W)
├── temperature.
│   ├── internal_C                     ← Innentemperatur (°C)
│   └── heatsink_C                     ← Kühlkörpertemperatur (°C)
├── control.
│   └── maxActivePower_W               ← Max. Wirkleistung (Setpoint, schreibbar)
└── calculated.
    ├── totalPower_kW                  ← AC-Leistung in kW
    ├── totalYield_kWh                 ← Gesamtertrag in kWh
    ├── todayYield_kWh                 ← Tagesertrag in kWh
    ├── dcTotalPower_W                 ← DC-Gesamtleistung (String 1 + 2)
    └── efficiency_pct                 ← Wirkungsgrad in %
```

---

## Installation

### Voraussetzungen

1. **Modbus TCP am Wechselrichter aktivieren** (einmalig, mit Installateur-Passwort):
   - Browser → `https://<IP-des-WR>`
   - Als Installateur einloggen
   - Geräteparameter → Externe Kommunikation → Modbus TCP aktivieren
   - Port: `502`, neu starten

2. **Node.js >= 18** und **ioBroker** müssen installiert sein

### Adapter manuell installieren

```bash
# Im ioBroker-Verzeichnis (typisch: /opt/iobroker)
cd /opt/iobroker

# Adapter-Ordner kopieren
cp -r /pfad/zu/iobroker-sma-sunnyboy node_modules/iobroker.sma-sunnyboy

# Abhängigkeiten installieren
cd node_modules/iobroker.sma-sunnyboy
npm install

# Zurück und in ioBroker registrieren
cd /opt/iobroker
iobroker add sma-sunnyboy
```

### Über ioBroker Admin (empfohlen)

1. Admin-Oberfläche öffnen → **Adapter** → **+** (Aus eigener URL)
2. ZIP-Datei des Adapters hochladen oder GitHub-URL angeben
3. Instanz anlegen → Konfiguration ausfüllen → Speichern

---

## Konfiguration

| Feld             | Standard        | Beschreibung                            |
|------------------|-----------------|-----------------------------------------|
| IP-Adresse       | 192.168.188.47  | IP des Wechselrichters                  |
| Port             | 502             | Modbus TCP Port                         |
| Unit ID          | 3               | SMA-Standard Slave ID                   |
| Abfrageintervall | 10              | Sekunden zwischen Abfragen (min. 5s)    |
| Timeout          | 5000            | Verbindungs-Timeout in Millisekunden    |

---

## Hinweise

- **Nachts / kein Sonnenlicht**: Einige Register liefern dann `null` (SMA-NaN) – das ist normal. Die berechneten Werte werden in diesem Fall auf `null` gesetzt.
- **1-phasiger WR**: Der SB5.0-1AV-41 ist 1-phasig, d.h. L2 und L3 liefern `null`.
- **Verbindungsverlust**: Der Adapter versucht automatisch mit exponentiellem Backoff (10s–120s) neu zu verbinden.
- **Wirkungsgrad**: Wird nur berechnet wenn DC-Leistung > 10 W.

---

## Fehlerbehebung

| Problem | Lösung |
|---------|--------|
| Adapter bleibt gelb / keine Verbindung | Modbus TCP am WR aktivieren? Firewall? Port 502 erreichbar? |
| Alle Werte null | Läuft der WR? Richtige Unit ID (Standard: 3)? |
| Verbindung kurz, dann Abbruch | Timeout erhöhen, Abfrageintervall vergrößern |
| `ECONNRESET` im Log | WR unterstützt max. ~3 gleichzeitige TCP-Verbindungen |

---

## Lizenz

MIT License – Nutzung auf eigene Gefahr. Kein offizieller SMA-Adapter.
