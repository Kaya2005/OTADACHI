
import { supabase, isSupabaseConfigured } from '../supabase.js';

// ==========================================
// OTADACHI — DISCUSSION V1
// ==========================================

const $ = id => document.getElementById(id);

const messagesContainer = $('messages');
const messageInput = $('messageInput');
const messageForm = $('messageForm');
const sendButton = $('sendButton');

let currentUser = null;
let currentProfile = null;
let realtimeChannel = null;
let loading = false;

const displayedMessages = new Set();

function status(text, error = false) {
    $('systemStatus').textContent = text;
    $('systemStatus').style.color =
        error ? '#ff8585' : '#93849f';
}

function connection(text, online = false) {
    $('connectionStatus').textContent = text;
    $('connectionStatus').style.color =
        online ? '#71ffb0' : '#ff8585';
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

function formatTime(dateString) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function createMessage(message) {
    if (!message || displayedMessages.has(message.id)) return;

    const empty = $('emptyState');
    if (empty) empty.remove();

    displayedMessages.add(message.id);

    const mine = message.user_id === currentUser.id;

    const profile = message.profiles || {};

    const username = profile.username || 'Chasseur';
    const content = escapeHTML(message.content);

    const element = document.createElement('div');

    element.className = 'message' + (mine ? ' mine' : '');

    const author = document.createElement('div');
    author.className = 'message-author';
    author.textContent = mine ? 'MOI' : username;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    const text = document.createElement('div');
    text.textContent = message.content;

    const meta = document.createElement('div');
    meta.className = 'message-meta';
    meta.textContent = formatTime(message.created_at);

    bubble.appendChild(text);
    bubble.appendChild(meta);

    element.appendChild(author);
    element.appendChild(bubble);

    messagesContainer.appendChild(element);

    messagesContainer.scrollTop =
        messagesContainer.scrollHeight;
}

async function loadMessages() {
    status('CHARGEMENT DES MESSAGES...');

    const { data, error } = await supabase
        .from('messages')
        .select('id, user_id, content, created_at')
        .order('created_at', { ascending: true })
        .limit(100);

    if (error) throw error;

    if (!data || data.length === 0) {
        status('SALON PRÊT. SOIS LE PREMIER À ÉCRIRE.');
        return;
    }

    const userIds = [...new Set(data.map(m => m.user_id))];

    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, username')
        .in('id', userIds);

    if (profileError) throw profileError;

    const profileMap = new Map(
        (profiles || []).map(profile => [profile.id, profile])
    );

    data.forEach(message => {
        message.profiles = profileMap.get(message.user_id) || {};
        createMessage(message);
    });

    status('SALON GÉNÉRAL ACTIF.');
}

async function sendMessage(event) {
    event.preventDefault();

    if (loading || !currentUser) return;

    const content = messageInput.value.trim();

    if (!content) return;

    if (content.length > 2000) {
        status('MESSAGE TROP LONG.', true);
        return;
    }

    loading = true;
    sendButton.disabled = true;

    try {
        const { data, error } = await supabase
            .from('messages')
            .insert({
                user_id: currentUser.id,
                content
            })
            .select('id, user_id, content, created_at')
            .single();

        if (error) throw error;

        data.profiles = {
            username: currentProfile?.username || 'Chasseur'
        };

        createMessage(data);

        messageInput.value = '';
        messageInput.style.height = 'auto';

        status('MESSAGE ENVOYÉ.');

    } catch (error) {
        console.error('SEND MESSAGE ERROR:', error);
        status('ENVOI IMPOSSIBLE : ' + error.message, true);
    } finally {
        loading = false;
        sendButton.disabled = false;
        messageInput.focus();
    }
}

function setupRealtime() {
    realtimeChannel = supabase
        .channel('otadachi-general-chat')
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'messages'
            },
            async payload => {
                const message = payload.new;

                if (!message || displayedMessages.has(message.id)) {
                    return;
                }

                const { data: profile } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('id', message.user_id)
                    .maybeSingle();

                message.profiles = profile || {};
                createMessage(message);
            }
        )
        .subscribe(state => {
            if (state === 'SUBSCRIBED') {
                connection('EN LIGNE', true);
            } else if (
                state === 'CHANNEL_ERROR' ||
                state === 'TIMED_OUT'
            ) {
                connection('RECONNEXION...', false);
            }
        });
}

async function initialize() {
    if (!isSupabaseConfigured || !supabase) {
        connection('SUPABASE NON CONFIGURÉ');
        status('VÉRIFIE LE FICHIER SUPABASE.JS.', true);
        return;
    }

    try {
        const {
            data: { user },
            error
        } = await supabase.auth.getUser();

        if (error || !user) {
            window.location.href = 'login.html';
            return;
        }

        currentUser = user;

        const { data: profile, error: profileError } =
            await supabase
                .from('profiles')
                .select('username')
                .eq('id', user.id)
                .single();

        if (profileError) throw profileError;

        currentProfile = profile;

        await loadMessages();

        setupRealtime();

    } catch (error) {
        console.error('CHAT INITIALIZATION ERROR:', error);
        connection('ERREUR');
        status('ERREUR : ' + error.message, true);
    }
}

messageForm.addEventListener('submit', sendMessage);

messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 110) + 'px';
});

window.addEventListener('beforeunload', () => {
    if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
    }
});

initialize();
