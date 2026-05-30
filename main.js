'use strict';

/**
 * ioBroker Adapter: SMA Sunny Boy (sma-sunnyboy)
 * Verbindet sich per Modbus TCP mit einem SMA Sunny Boy Wechselrichter
 * und legt alle Datenpunkte automatisch als ioBroker-Objekte an.
 *
 * Konfigurierbar über Admin-UI:
 *   - ip          : IP-Adresse des Wechselrichters
 *   - port        : Modbus-Port (Standard: 502)
 *   - unitId      : Modbus Unit/Slave ID (SMA-Standard: 3)
 *   - pollInterval: Abfrageintervall in Sekunden
 *   - timeout     : Verbindungs-Timeout in ms
 */

const utils = require('@iobroker/adapter-core');
const ModbusRTU = require('modbus-serial');
const { REGISTERS, convertRawValue, resolveEnum } = require('./lib/registers');

class SmaSunnyBoy extends utils.Adapter {
    constructor(options) {
        super({ ...options, name: 'sma-sunnyboy' });

        this.client = null;
        this.pollTimer = null;
        this.isConnected = false;
        this.reconnectTimer = null;
        this.reconnectAttempts = 0;

        this.on('ready', this.onReady.bind(this));
        this.on('unload', this.onUnload.bind(this));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ADAPTER START
    // ─────────────────────────────────────────────────────────────────────────
    async onReady() {
        this.log.info('SMA Sunny Boy Adapter gestartet');

        // Konfiguration mit Defaults
        this.config.ip           = this.config.ip           || '192.168.188.47';
        this.config.port         = parseInt(this.config.port)         || 502;
        this.config.unitId       = parseInt(this.config.unitId)       || 3;
        this.config.pollInterval = parseInt(this.config.pollInterval) || 10;
        this.config.timeout      = parseInt(this.config.timeout)      || 5000;

        this.log.info(`Verbinde mit ${this.config.ip}:${this.config.port} (Unit ID: ${this.config.unitId})`);
        this.log.info(`Abfrageintervall: ${this.config.pollInterval} Sekunden`);

        // Alle Datenpunkte/Objekte in ioBroker anlegen
        await this.createAllObjects();

        // Verbindung aufbauen
        await this.connect();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // OBJEKTE IN IOBROKER ANLEGEN
    // ─────────────────────────────────────────────────────────────────────────
    async createAllObjects() {
        this.log.info(`Lege ${REGISTERS.length} Datenpunkte an...`);

        // Kanal-Gruppen anlegen
        const channels = new Set();
        for (const reg of REGISTERS) {
            const parts = reg.id.split('.');
            if (parts.length >= 2) {
                channels.add(parts[0]);
                if (parts.length >= 3) channels.add(`${parts[0]}.${parts[1]}`);
            }
        }

        for (const ch of channels) {
            const nameParts = ch.split('.');
            const channelName = CHANNEL_NAMES[ch] || nameParts[nameParts.length - 1];
            await this.setObjectNotExistsAsync(ch, {
                type: 'channel',
                common: { name: channelName },
                native: {}
            });
        }

        // Zustandsobjekte für jedes Register
        for (const reg of REGISTERS) {
            const stateType = (reg.type === 'ENUM' || reg.enumValues) ? 'string' : 'number';
            await this.setObjectNotExistsAsync(reg.id, {
                type: 'state',
                common: {
                    name:   reg.name,
                    type:   stateType,
                    role:   reg.role || 'value',
                    unit:   reg.unit || '',
                    read:   true,
                    write:  reg.writable === true,
                    def:    null
                },
                native: {
                    address: reg.address,
                    length:  reg.length,
                    type:    reg.type,
                    factor:  reg.factor,
                    fc:      reg.fc
                }
            });
        }

        // Abgeleitete / berechnete Werte anlegen
        await this.setObjectNotExistsAsync('calculated', {
            type: 'channel',
            common: { name: 'Berechnete Werte' },
            native: {}
        });
        const derivedStates = [
            { id: 'calculated.totalPower_kW',     name: 'AC-Leistung gesamt (kW)',    unit: 'kW' },
            { id: 'calculated.totalYield_kWh',    name: 'Gesamtertrag (kWh)',          unit: 'kWh' },
            { id: 'calculated.todayYield_kWh',    name: 'Tagesertrag (kWh)',           unit: 'kWh' },
            { id: 'calculated.dcTotalPower_W',    name: 'DC-Gesamtleistung (W)',       unit: 'W' },
            { id: 'calculated.efficiency_pct',    name: 'Wirkungsgrad (%)',            unit: '%' },
        ];
        for (const s of derivedStates) {
            await this.setObjectNotExistsAsync(s.id, {
                type: 'state',
                common: { name: s.name, type: 'number', role: 'value', unit: s.unit, read: true, write: false, def: null },
                native: {}
            });
        }

        this.log.info('Alle Datenpunkte erfolgreich angelegt.');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MODBUS-VERBINDUNG AUFBAUEN
    // ─────────────────────────────────────────────────────────────────────────
    async connect() {
        if (this.client) {
            try { this.client.close(); } catch (e) { /* ignore */ }
        }

        this.client = new ModbusRTU();
        this.client.setTimeout(this.config.timeout);

        try {
            await this.client.connectTCP(this.config.ip, { port: this.config.port });
            this.client.setID(this.config.unitId);
            this.isConnected = true;
            this.reconnectAttempts = 0;
            this.log.info(`✓ Modbus TCP Verbindung zu ${this.config.ip}:${this.config.port} hergestellt`);
            await this.setStateAsync('info.connection', { val: true, ack: true });

            // Ersten Poll sofort starten, dann periodisch
            await this.pollOnce();
            this.startPolling();

        } catch (err) {
            this.isConnected = false;
            await this.setStateAsync('info.connection', { val: false, ack: true });
            this.log.error(`Verbindung fehlgeschlagen: ${err.message}`);
            this.scheduleReconnect();
        }
    }

    scheduleReconnect() {
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectAttempts++;
        // Exponentielles Backoff: min 10s, max 120s
        const delay = Math.min(10000 * Math.pow(1.5, Math.min(this.reconnectAttempts - 1, 5)), 120000);
        this.log.info(`Reconnect-Versuch ${this.reconnectAttempts} in ${Math.round(delay / 1000)}s...`);
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POLLING
    // ─────────────────────────────────────────────────────────────────────────
    startPolling() {
        if (this.pollTimer) clearInterval(this.pollTimer);
        this.pollTimer = setInterval(
            () => this.pollOnce(),
            this.config.pollInterval * 1000
        );
    }

    async pollOnce() {
        if (!this.isConnected || !this.client || !this.client.isOpen) {
            this.isConnected = false;
            await this.setStateAsync('info.connection', { val: false, ack: true });
            this.stopPolling();
            this.scheduleReconnect();
            return;
        }

        const results = {};

        // Register in Blöcken lesen (optimiert: aufeinanderfolgende Register zusammenfassen)
        const groups = this.groupRegisters(REGISTERS);

        for (const group of groups) {
            try {
                let rawData;
                const startAddress = group[0].address; // modbus-serial erwartet die Dokumentationsadresse direkt
                const totalLength  = group[group.length - 1].address + group[group.length - 1].length - group[0].address;

                if (group[0].fc === 4) {
                    rawData = await this.client.readInputRegisters(startAddress, totalLength);
                } else {
                    rawData = await this.client.readHoldingRegisters(startAddress, totalLength);
                }

                // Einzelne Register aus dem Block extrahieren
                for (const reg of group) {
                    const offset = reg.address - group[0].address;
                    const rawWords = rawData.data.slice(offset, offset + reg.length);
                    const value = convertRawValue(rawWords, reg);

                    if (value === null) {
                        // NaN-Wert → z.B. nachts: 0 setzen (kein Fehler)
                        await this.setStateAsync(reg.id, { val: null, q: 0x01, ack: true });
                    } else {
                        const finalValue = resolveEnum(reg, value);
                        await this.setStateAsync(reg.id, { val: finalValue, ack: true });
                        results[reg.id] = value;
                    }
                }

            } catch (err) {
                // Nur einen Fehler pro Gruppe loggen
                if (err.message && !err.message.includes('Timed out')) {
                    this.log.warn(`Lesefehler Adresse ${group[0].address}: ${err.message}`);
                }
                // Bei Verbindungsfehler: Reconnect
                if (err.errno === 'ECONNRESET' || err.errno === 'ENOTCONN' || err.errno === 'ETIMEDOUT') {
                    this.isConnected = false;
                    await this.setStateAsync('info.connection', { val: false, ack: true });
                    this.stopPolling();
                    this.scheduleReconnect();
                    return;
                }
            }
        }

        // Berechnete Werte aktualisieren
        await this.updateCalculated(results);
    }

    /**
     * Gruppiert Register-Definitionen so, dass aufeinanderfolgende Register
     * (max. 120 Register Abstand) in einem einzigen Lesevorgang abgefragt werden.
     * Getrennte FC-Gruppen werden niemals zusammengefasst.
     */
    groupRegisters(registers) {
        const sorted = [...registers].sort((a, b) => a.address - b.address);
        const groups = [];
        let current = [];

        for (const reg of sorted) {
            if (current.length === 0) {
                current.push(reg);
            } else {
                const last = current[current.length - 1];
                const gap = reg.address - (last.address + last.length);
                const sameFc = reg.fc === current[0].fc;
                const totalSpan = reg.address + reg.length - current[0].address;
                if (sameFc && gap <= 10 && totalSpan <= 120) {
                    current.push(reg);
                } else {
                    groups.push(current);
                    current = [reg];
                }
            }
        }
        if (current.length > 0) groups.push(current);
        return groups;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // BERECHNETE WERTE
    // ─────────────────────────────────────────────────────────────────────────
    async updateCalculated(r) {
        // kW-Leistung
        if (r['ac.power_W'] !== undefined && r['ac.power_W'] !== null) {
            await this.setStateAsync('calculated.totalPower_kW',
                { val: Math.round(r['ac.power_W'] / 10) / 100, ack: true });
        }
        // Gesamtertrag kWh
        if (r['yield.total_Wh'] !== undefined) {
            await this.setStateAsync('calculated.totalYield_kWh',
                { val: Math.round(r['yield.total_Wh'] / 100) / 10, ack: true });
        }
        // Tagesertrag kWh
        if (r['yield.today_Wh'] !== undefined) {
            await this.setStateAsync('calculated.todayYield_kWh',
                { val: Math.round(r['yield.today_Wh'] / 100) / 10, ack: true });
        }
        // DC-Gesamtleistung
        const dcStr1 = r['dc.string1.power_W'] || 0;
        const dcStr2 = r['dc.string2.power_W'] || 0;
        const dcTotal = dcStr1 + dcStr2;
        await this.setStateAsync('calculated.dcTotalPower_W', { val: dcTotal, ack: true });

        // Wirkungsgrad (nur wenn DC > 0 und AC vorhanden)
        const acPower = r['ac.power_W'];
        if (dcTotal > 10 && acPower !== undefined && acPower !== null) {
            const eff = Math.min(100, Math.round((acPower / dcTotal) * 1000) / 10);
            await this.setStateAsync('calculated.efficiency_pct', { val: eff, ack: true });
        }
    }

    stopPolling() {
        if (this.pollTimer) {
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ADAPTER STOP
    // ─────────────────────────────────────────────────────────────────────────
    onUnload(callback) {
        try {
            this.stopPolling();
            if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
            if (this.client) {
                try { this.client.close(); } catch (e) { /* ignore */ }
            }
            this.setStateAsync('info.connection', { val: false, ack: true });
            this.log.info('Adapter gestoppt.');
            callback();
        } catch (e) {
            callback();
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// KANAL-NAMEN
// ─────────────────────────────────────────────────────────────────────────────
const CHANNEL_NAMES = {
    'device':        'Gerät',
    'yield':         'Ertrag',
    'ac':            'AC-Seite',
    'dc':            'DC-Seite',
    'dc.string1':    'DC String 1',
    'dc.string2':    'DC String 2',
    'temperature':   'Temperaturen',
    'diagnostic':    'Diagnose',
    'events':        'Ereignisse',
    'control':       'Steuerung',
    'calculated':    'Berechnete Werte'
};

// Adapter-Instanz erzeugen
if (require.main !== module) {
    module.exports = (options) => new SmaSunnyBoy(options);
} else {
    new SmaSunnyBoy();
}
