
import { supabase, isSupabaseConfigured } from '../supabase.js';

// ==========================================
// ⚔ OTADACHI — PROFIL DU CHASSEUR V2
// ==========================================

const $ = id => document.getElementById(id);

function display(id, value) {
    const element = $(id);
    if (element) element.textContent = value ?? '---';
}

let currentUser = null;
let currentProfile = null;
let selectedAvatar = null;

const $avatar = $('avatar');

function showStatus(message, type = '') {
    const element = $('status');
    if (!element) return;

    element.textContent = message;
    element.style.color =
        type === 'error' ? '#ff8585' :
        type === 'success' ? '#71ffb0' : '#aaa';
}

function showAvatar(url) {
    if (!$avatar) return;

    if (!url) {
        $avatar.textContent = '⚔';
        return;
    }

    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Photo de profil';

    img.onerror = () => {
        $avatar.textContent = '⚔';
    };

    $avatar.replaceChildren(img);
}

// ==========================================
// CHOISIR UNE PHOTO
// ==========================================

function setupAvatar() {
    const input = $('avatarInput');
    const button = $('chooseAvatar');

    if (!input || !button) return;

    button.addEventListener('click', () => input.click());

    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            showStatus('Choisis un fichier image valide.', 'error');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showStatus('La photo ne doit pas dépasser 5 Mo.', 'error');
            input.value = '';
            return;
        }

        selectedAvatar = file;

        const previewURL = URL.createObjectURL(file);
        showAvatar(previewURL);

        showStatus('Aperçu chargé. Appuie sur ENREGISTRER LA PHOTO.');
    });
}

// ==========================================
// ENREGISTRER LA PHOTO
// ==========================================

async function saveAvatar() {
    if (!currentUser || !selectedAvatar) {
        showStatus('Sélectionne d’abord une photo.', 'error');
        return;
    }

    const button = $('saveAvatar');
    if (button) {
        button.disabled = true;
        button.textContent = 'ENREGISTREMENT...';
    }

    try {
        const extension =
            selectedAvatar.name.split('.').pop().toLowerCase();

        const filePath =
            `${currentUser.id}/avatar.${extension}`;

        const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, selectedAvatar, {
                upsert: true,
                contentType: selectedAvatar.type,
                cacheControl: '3600'
            });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath);

        const avatarURL = data.publicUrl + '?v=' + Date.now();

        const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: avatarURL })
            .eq('id', currentUser.id);

        if (updateError) throw updateError;

        display('status', 'PHOTO DE PROFIL ENREGISTRÉE.');
        showStatus('PHOTO DE PROFIL ENREGISTRÉE.', 'success');

        selectedAvatar = null;

        if ($('avatarInput')) $('avatarInput').value = '';

    } catch (error) {
        console.error('AVATAR ERROR:', error);
        showStatus('Erreur photo : ' + error.message, 'error');
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = 'ENREGISTRER LA PHOTO';
        }
    }
}

// ==========================================
// MODIFIER LE PSEUDO
// ==========================================

async function saveUsername(event) {
    event.preventDefault();

    const input = $('editUsername');
    const button = $('saveUsername');

    if (!input || !currentUser) return;

    const username = input.value.trim();

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        showStatus('Pseudo invalide : 3 à 20 caractères.', 'error');
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = 'ENREGISTREMENT...';
    }

    try {
        const { error } = await supabase
            .from('profiles')
            .update({ username })
            .eq('id', currentUser.id);

        if (error) throw error;

        display('username', username);
        currentProfile.username = username;

        showStatus('PSEUDO MODIFIÉ AVEC SUCCÈS.', 'success');

    } catch (error) {
        console.error('USERNAME ERROR:', error);
        showStatus('Erreur pseudo : ' + error.message, 'error');
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = 'ENREGISTRER LE PSEUDO';
        }
    }
}

// ==========================================
// CHARGER LE PROFIL
// ==========================================

async function loadProfile() {
    if (!isSupabaseConfigured || !supabase) {
        showStatus('Supabase non configuré.', 'error');
        return;
    }

    try {
        showStatus('CHARGEMENT DU PROFIL...');

        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser();

        if (authError || !user) {
            window.location.href = 'login.html';
            return;
        }

        currentUser = user;

        const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (error) throw error;
        if (!profile) throw new Error('Profil introuvable.');

        currentProfile = profile;

        // IDENTITÉ
        display('username', profile.username || 'Chasseur');
        display(
            'hunterId',
            'IDENTIFIANT : ' + user.id.slice(0, 8).toUpperCase()
        );

        display('fullId', user.id);
        display('email', user.email || 'Non disponible');

        // RANG ET NIVEAU
        const xp = Math.max(0, Number(profile.xp) || 0);
        const level = Math.max(1, Number(profile.level) || 1);
        const rank = profile.rank || 'F';

        display('rank', 'RANG ' + rank);
        display('rankInfo', rank);
        display('level', level);
        display('levelInfo', level);
        display('xp', xp);
        display('xpInfo', xp + ' XP');

        // STATISTIQUES
        const mana = Number(profile.mana) || 0;
        const kingdomPoints =
            Number(profile.kingdom_points) || 0;

        display('mana', mana);
        display('points', kingdomPoints);
        display('kingdomPoints', kingdomPoints);

        // TERRITOIRE
        display('race', profile.race || 'Non défini');
        display('kingdom', profile.kingdom || 'Non défini');

        // DATE
        if (profile.created_at) {
            const date = new Date(profile.created_at);

            display(
                'createdAt',
                isNaN(date.getTime())
                    ? 'Non disponible'
                    : date.toLocaleDateString('fr-FR')
            );
        } else {
            display('createdAt', 'Non disponible');
        }

        // PHOTO
        showAvatar(profile.avatar_url);

        // FORMULAIRE PSEUDO
        if ($('editUsername')) {
            $('editUsername').value = profile.username || '';
        }

        // PROGRESSION
        const levelXP = xp - ((level - 1) * 100);
        const percentage = Math.max(0, Math.min(100, levelXP));

        if ($('progressBar')) {
            $('progressBar').style.width = percentage + '%';
        }

        display('progressText', percentage + ' / 100 XP');

        showStatus('FICHE DU CHASSEUR CHARGÉE.', 'success');

    } catch (error) {
        console.error('OTADACHI PROFILE ERROR:', error);
        showStatus(
            'Erreur : ' + (error.message || 'Chargement impossible.'),
            'error'
        );
    }
}

// ==========================================
// INITIALISATION
// ==========================================

setupAvatar();

$('saveAvatar')?.addEventListener('click', saveAvatar);

$('editProfileForm')?.addEventListener('submit', saveUsername);

loadProfile();
