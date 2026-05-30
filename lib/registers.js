'use strict';

/**
 * SMA Sunny Boy 5.0 – Modbus Register Definitionen
 * Quelle: SMA Modbus Interface Technical Information (SMA-Modbus-general-TI-en-10)
 *
 * Format je Register:
 *   address   : Modbus-Registeradresse (Startadresse)
 *   length    : Anzahl 16-Bit-Register (1=16bit, 2=32bit, 4=64bit)
 *   type      : 'U32'|'S32'|'U64'|'U16'|'S16'|'STR32'|'ENUM'
 *   factor    : Divisionsfaktor für Rohwert → physikalischen Wert
 *   unit      : Einheit als String
 *   id        : ioBroker-Datenpunktpfad
 *   name      : Anzeigename (Deutsch)
 *   role      : ioBroker-Rolle
 *   fc        : Modbus Function Code: 4 = Input Register (read-only), 3 = Holding Register (r/w)
 *   nan       : Wert der als NaN gilt (SMA-Standard: 0x80000000 für S32/U32, 0x8000000000000000 für U64)
 */

const REGISTERS = [

    // ─────────────────────────────────────────────────────────────────────────
    // GERÄTEINFORMATIONEN
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30201, length: 2, type: 'U32', factor: 1, unit: '', fc: 4,
        id: 'device.status',
        name: 'Betriebszustand',
        role: 'value',
        enumValues: {
            35: 'Fehler', 303: 'Aus', 307: 'OK', 455: 'Warnung',
            1392: 'Warten auf PV', 1393: 'Anlauf', 1467: 'MPP',
            1469: 'Einspeisen', 1480: 'Konstantspannung'
        }
    },
    {
        address: 30217, length: 2, type: 'U32', factor: 1, unit: '', fc: 4,
        id: 'device.gridRelay',
        name: 'Netzrelais',
        role: 'value',
        enumValues: { 51: 'Geschlossen', 311: 'Offen', 16777213: 'Nicht verfügbar' }
    },

    // ─────────────────────────────────────────────────────────────────────────
    // ERTRAG
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30513, length: 4, type: 'U64', factor: 1, unit: 'Wh', fc: 4,
        id: 'yield.total_Wh',
        name: 'Gesamtertrag',
        role: 'value.energy'
    },
    {
        address: 30517, length: 4, type: 'U64', factor: 1, unit: 'Wh', fc: 4,
        id: 'yield.today_Wh',
        name: 'Tagesertrag',
        role: 'value.energy'
    },
    {
        address: 30521, length: 4, type: 'U64', factor: 1, unit: 's', fc: 4,
        id: 'yield.operatingTime_s',
        name: 'Betriebszeit',
        role: 'value'
    },
    {
        address: 30525, length: 4, type: 'U64', factor: 1, unit: 's', fc: 4,
        id: 'yield.feedInTime_s',
        name: 'Einspeisedauer',
        role: 'value'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // AC – WIRKLEISTUNG
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30775, length: 2, type: 'S32', factor: 1, unit: 'W', fc: 4,
        id: 'ac.power_W',
        name: 'AC-Wirkleistung gesamt',
        role: 'value.power.active'
    },
    {
        address: 30777, length: 2, type: 'S32', factor: 1, unit: 'W', fc: 4,
        id: 'ac.powerL1_W',
        name: 'AC-Wirkleistung L1',
        role: 'value.power.active'
    },
    {
        address: 30779, length: 2, type: 'S32', factor: 1, unit: 'W', fc: 4,
        id: 'ac.powerL2_W',
        name: 'AC-Wirkleistung L2',
        role: 'value.power.active'
    },
    {
        address: 30781, length: 2, type: 'S32', factor: 1, unit: 'W', fc: 4,
        id: 'ac.powerL3_W',
        name: 'AC-Wirkleistung L3',
        role: 'value.power.active'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // AC – SPANNUNG
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30783, length: 2, type: 'U32', factor: 100, unit: 'V', fc: 4,
        id: 'ac.voltageL1_V',
        name: 'Netzspannung L1',
        role: 'value.voltage'
    },
    {
        address: 30785, length: 2, type: 'U32', factor: 100, unit: 'V', fc: 4,
        id: 'ac.voltageL2_V',
        name: 'Netzspannung L2',
        role: 'value.voltage'
    },
    {
        address: 30787, length: 2, type: 'U32', factor: 100, unit: 'V', fc: 4,
        id: 'ac.voltageL3_V',
        name: 'Netzspannung L3',
        role: 'value.voltage'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // AC – STROM
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30977, length: 2, type: 'S32', factor: 1000, unit: 'A', fc: 4,
        id: 'ac.currentL1_A',
        name: 'Netzstrom L1',
        role: 'value.current'
    },
    {
        address: 30979, length: 2, type: 'S32', factor: 1000, unit: 'A', fc: 4,
        id: 'ac.currentL2_A',
        name: 'Netzstrom L2',
        role: 'value.current'
    },
    {
        address: 30981, length: 2, type: 'S32', factor: 1000, unit: 'A', fc: 4,
        id: 'ac.currentL3_A',
        name: 'Netzstrom L3',
        role: 'value.current'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // AC – SCHEINLEISTUNG & BLINDLEISTUNG
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30795, length: 2, type: 'S32', factor: 1, unit: 'VA', fc: 4,
        id: 'ac.apparentPower_VA',
        name: 'Scheinleistung gesamt',
        role: 'value.power'
    },
    {
        address: 30805, length: 2, type: 'S32', factor: 1, unit: 'var', fc: 4,
        id: 'ac.reactivePower_var',
        name: 'Blindleistung gesamt',
        role: 'value.power.reactive'
    },
    {
        address: 30803, length: 2, type: 'U32', factor: 100, unit: 'Hz', fc: 4,
        id: 'ac.frequency_Hz',
        name: 'Netzfrequenz',
        role: 'value.frequency'
    },
    {
        address: 30225, length: 2, type: 'S32', factor: 1000, unit: '', fc: 4,
        id: 'ac.powerFactor',
        name: 'Leistungsfaktor cos φ',
        role: 'value'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // DC – STRING 1
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30769, length: 2, type: 'S32', factor: 1000, unit: 'A', fc: 4,
        id: 'dc.string1.current_A',
        name: 'DC-Strom String 1',
        role: 'value.current'
    },
    {
        address: 30771, length: 2, type: 'U32', factor: 100, unit: 'V', fc: 4,
        id: 'dc.string1.voltage_V',
        name: 'DC-Spannung String 1',
        role: 'value.voltage'
    },
    {
        address: 30773, length: 2, type: 'S32', factor: 1, unit: 'W', fc: 4,
        id: 'dc.string1.power_W',
        name: 'DC-Leistung String 1',
        role: 'value.power'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // DC – STRING 2
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30957, length: 2, type: 'S32', factor: 1000, unit: 'A', fc: 4,
        id: 'dc.string2.current_A',
        name: 'DC-Strom String 2',
        role: 'value.current'
    },
    {
        address: 30959, length: 2, type: 'U32', factor: 100, unit: 'V', fc: 4,
        id: 'dc.string2.voltage_V',
        name: 'DC-Spannung String 2',
        role: 'value.voltage'
    },
    {
        address: 30961, length: 2, type: 'S32', factor: 1, unit: 'W', fc: 4,
        id: 'dc.string2.power_W',
        name: 'DC-Leistung String 2',
        role: 'value.power'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // TEMPERATUR
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30953, length: 2, type: 'S32', factor: 10, unit: '°C', fc: 4,
        id: 'temperature.internal_C',
        name: 'Innentemperatur',
        role: 'value.temperature'
    },
    {
        address: 34109, length: 2, type: 'S32', factor: 10, unit: '°C', fc: 4,
        id: 'temperature.heatsink_C',
        name: 'Kühlkörpertemperatur',
        role: 'value.temperature'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // ISOLATIONSWIDERSTAND & DIAGNOSE
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30225, length: 2, type: 'S32', factor: 1, unit: 'Ω', fc: 4,
        id: 'diagnostic.isolationResistance_Ohm',
        name: 'Isolationswiderstand',
        role: 'value'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // EREIGNISSE / FEHLER
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 30247, length: 2, type: 'U32', factor: 1, unit: '', fc: 4,
        id: 'events.lastEvent',
        name: 'Letztes Ereignis',
        role: 'value'
    },

    // ─────────────────────────────────────────────────────────────────────────
    // HOLDING REGISTER – Leistungsbegrenzung (schreib-/lesbar)
    // ─────────────────────────────────────────────────────────────────────────
    {
        address: 40915, length: 2, type: 'U32', factor: 1, unit: 'W', fc: 3,
        id: 'control.maxActivePower_W',
        name: 'Max. Wirkleistung (Setpoint)',
        role: 'value.power',
        writable: true
    }
];

/**
 * NaN-Erkennung für SMA-Rohwerte
 * SMA kodiert "kein Wert" als spezielle Maximalwerte
 */
const SMA_NAN = {
    U32: 0xFFFFFFFF,
    S32: 0x80000000,  // als unsigned: 2147483648
    U64_HIGH: 0xFFFFFFFF,
    U64_LOW:  0xFFFFFFFF
};

/**
 * Wandelt einen Rohwert anhand des Register-Typs und -Faktors um.
 * Gibt null zurück wenn SMA-NaN erkannt wird.
 */
function convertRawValue(rawWords, reg) {
    const { type, factor } = reg;

    try {
        if (type === 'U32' || type === 'ENUM') {
            const val = ((rawWords[0] & 0xFFFF) << 16) | (rawWords[1] & 0xFFFF);
            const unsigned = val >>> 0;
            if (unsigned === SMA_NAN.U32) return null;
            return factor === 1 ? unsigned : Math.round((unsigned / factor) * 1000) / 1000;

        } else if (type === 'S32') {
            const unsigned = ((rawWords[0] & 0xFFFF) << 16) | (rawWords[1] & 0xFFFF);
            if ((unsigned >>> 0) === SMA_NAN.S32 >>> 0) return null;
            // Vorzeichen-Erweiterung
            const signed = unsigned >= 0x80000000 ? unsigned - 0x100000000 : unsigned;
            return factor === 1 ? signed : Math.round((signed / factor) * 1000) / 1000;

        } else if (type === 'U64') {
            const hi = ((rawWords[0] & 0xFFFF) << 16) | (rawWords[1] & 0xFFFF);
            const lo = ((rawWords[2] & 0xFFFF) << 16) | (rawWords[3] & 0xFFFF);
            if ((hi >>> 0) === 0xFFFFFFFF && (lo >>> 0) === 0xFFFFFFFF) return null;
            // JavaScript kann keine echten 64-Bit-Integer – für PV-Ertragswerte reicht Number
            const val = (hi >>> 0) * 4294967296 + (lo >>> 0);
            return factor === 1 ? val : Math.round((val / factor) * 1000) / 1000;

        } else if (type === 'S16') {
            const raw = rawWords[0] & 0xFFFF;
            const signed = raw >= 0x8000 ? raw - 0x10000 : raw;
            return factor === 1 ? signed : Math.round((signed / factor) * 1000) / 1000;

        } else if (type === 'U16') {
            const val = rawWords[0] & 0xFFFF;
            return factor === 1 ? val : Math.round((val / factor) * 1000) / 1000;
        }
    } catch (e) {
        return null;
    }
    return null;
}

/**
 * Gibt den Enum-Text zurück (falls vorhanden), sonst den numerischen Wert
 */
function resolveEnum(reg, numericValue) {
    if (reg.enumValues && numericValue !== null && reg.enumValues[numericValue] !== undefined) {
        return reg.enumValues[numericValue];
    }
    return numericValue;
}

module.exports = { REGISTERS, convertRawValue, resolveEnum };
