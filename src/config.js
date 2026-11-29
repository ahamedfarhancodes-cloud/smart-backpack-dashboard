// Single switch for "where does the data come from?".
// While no real ESP32 is connected, everything on the dashboard is simulated and is
// labelled that way. When real hardware is added later, flip this and the badges follow.
export const HARDWARE_CONNECTED = false

export const DATA_SOURCE_LABEL = HARDWARE_CONNECTED ? 'LIVE HARDWARE' : 'SIMULATED DATA'
