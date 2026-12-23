-- Guest (no account) customer chat. The conversation is identified by a secret random token held by the visitor's browser.
alter table public.support_conversations alter column customer_id drop not null;
alter table public.support_conversations add column if not exists guest_token uuid unique;
alter table public.support_conversations add column if not exists guest_name text;
alter table public.support_conversations add constraint support_conv_owner_chk check (customer_id is not null or guest_token is not null);
alter table public.support_messages alter column sender_id drop not null;
-- guest_chat_send(p_token, p_name, p_body): null token starts a chat (max 30 new guest chats/hour, name required);
--   existing token adds a message (max 6/min, 200 total, closed chats refuse). Returns the token.
-- guest_chat_read(p_token): returns {status, messages[]} without internal notes; null for an unknown token.
-- Both are SECURITY DEFINER with search_path '' and executable by anon/authenticated only. See the applied migration for the bodies.
