
/* ==========================================
   ⚔ OTADACHI — SUPABASE CONNECTION
   HUNTER SYSTEM V1
   ========================================== */

// Import officiel Supabase
import { createClient } from
'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// ==========================================
// 1. CONFIGURATION
// ==========================================

const SUPABASE_URL =
    'https://hwcynxcrrmtzbelqwxwh.supabase.co';

const SUPABASE_ANON_KEY =
    'sb_publishable_oS0du1wgMuOTYkQg7zOGKA_d0Dgwg18';

// ==========================================
// 2. VÉRIFICATION DE CONFIGURATION
// ==========================================

export const isSupabaseConfigured =
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_URL.endsWith('.supabase.co') &&
    SUPABASE_ANON_KEY.startsWith('sb_publishable_') &&
    SUPABASE_ANON_KEY.length > 20;

// ==========================================
// 3. INITIALISATION
// ==========================================

export const supabase = isSupabaseConfigured
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {

        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
            storage: window.localStorage
        },

        realtime: {
            params: {
                eventsPerSecond: 10
            }
        }

    })
    : null;

// ==========================================
// 4. ÉTAT DE CONNEXION
// ==========================================

export async function getCurrentUser() {

    if (!supabase) {
        return null;
    }

    const { data, error } =
        await supabase.auth.getUser();

    if (error) {
        console.error(
            'Erreur utilisateur :',
            error.message
        );

        return null;
    }

    return data.user;
}

// ==========================================
// 5. RÉCUPÉRATION DE SESSION
// ==========================================

export async function getCurrentSession() {

    if (!supabase) {
        return null;
    }

    const { data, error } =
        await supabase.auth.getSession();

    if (error) {
        console.error(
            'Erreur session :',
            error.message
        );

        return null;
    }

    return data.session;
}

// ==========================================
// 6. DÉCONNEXION
// ==========================================

export async function logout() {

    if (!supabase) {
        return {
            success: false,
            message: 'Supabase non configuré.'
        };
    }

    const { error } =
        await supabase.auth.signOut();

    if (error) {
        console.error(
            'Erreur déconnexion :',
            error.message
        );

        return {
            success: false,
            message: error.message
        };
    }

    window.location.href = '../index.html';

    return {
        success: true
    };
}

// ==========================================
// 7. PROTECTION DES PAGES
// ==========================================

export async function requireAuth() {

    if (!supabase) {
        alert(
            'Le système OTADACHI n’est pas encore connecté à Supabase.'
        );

        return null;
    }

    const user = await getCurrentUser();

    if (!user) {
        window.location.href = 'login.html';

        return null;
    }

    return user;
}

// ==========================================
// 8. INFORMATIONS DU SYSTÈME
// ==========================================

export const OTADACHI_CONFIG = {

    name: 'OTADACHI',

    version: '1.0.0',

    slogan: 'LE SYSTÈME NE DORT JAMAIS.',

    community: 'GUILDE DES CHASSEURS OTAKU — RDC',

    races: [
        'humain',
        'elfe',
        'demon',
        'semi-humain',
        'vampire'
    ],

    ranks: [
        'F',
        'E',
        'D',
        'C',
        'B',
        'A',
        'S',
        'SS',
        'SSS'
    ]

};

// ==========================================
// FIN DU FICHIER
// ==========================================
