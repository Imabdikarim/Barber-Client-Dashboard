export const demoTeam = [
    { id: 101, name: 'Amina Hassan', role: 'owner' },
    { id: 102, name: 'Yusuf Ali', role: 'barber' },
    { id: 103, name: 'Hamza Noor', role: 'barber' },
];

export function previewAppointments() {
    const day = new Date();
    const rows = [
        ['Omar Hassan', 'Haircut', 102, 9, 'completed'],
        ['Ibrahim Nur', 'Haircut & beard', 103, 10, 'checked_in'],
        ['Khalid Ali', 'Skin fade', 102, 11, 'confirmed'],
        ['Ahmed Mohamed', 'Beard trim', 103, 12, 'confirmed'],
        ['Mahad Yusuf', 'Haircut', 102, 14, 'confirmed'],
        ['Said Abdi', 'Haircut & beard', null, 15, 'confirmed'],
    ];
    return rows.map(([customer_name, service_name, barber_id, hour, status], index) => {
        const date = new Date(day);
        date.setHours(hour, 0, 0, 0);
        return {
            id: index + 1, customer_name, service_name, barber_id, status,
            starts_at: date.toISOString(),
            ends_at: new Date(date.getTime() + 30 * 60_000).toISOString(),
        };
    });
}

export function sampleSettings() {
    return {
        hours: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            .map(day => ({ day, open: day !== 'Friday', start: '09:00', end: '18:00' })),
        shifts: [
            { id: 1, barber: 'Yusuf Ali', day: 'Monday', start: '09:00', end: '15:00' },
            { id: 2, barber: 'Hamza Noor', day: 'Monday', start: '13:00', end: '18:00' },
        ],
        chairs: [{ id: 1, name: 'Chair 1', active: true }, { id: 2, name: 'Chair 2', active: true }],
        services: [
            { id: 1, name: 'Haircut', minutes: 30, price: 10 },
            { id: 2, name: 'Haircut & beard', minutes: 45, price: 15 },
            { id: 3, name: 'Beard trim', minutes: 15, price: 5 },
        ],
    };
}

export const transitions = {
    confirmed: ['checked_in', 'in_progress', 'no_show'],
    checked_in: ['in_progress'],
    in_progress: ['completed'],
};

export const statusLabels = {
    confirmed: 'Confirmed', checked_in: 'Checked in', in_progress: 'In progress',
    completed: 'Completed', canceled: 'Canceled', no_show: 'No-show',
};

export function timeOf(value) {
    return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

export function dateOf(value) {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));
}
