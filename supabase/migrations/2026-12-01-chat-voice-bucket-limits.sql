-- chat-voice was created public with no file_size_limit or allowed_mime_types,
-- unlike the other buckets hardened in 2026-09-03. Its write policy lets ANY
-- authenticated user upload — so any customer could push arbitrarily large
-- files of any type (executables, malware) that then serve publicly from
-- TopMe's storage domain: a storage-cost DoS vector and a way to host
-- arbitrary content under this app's infrastructure. The app layer already
-- restricts voice notes to audio/* under 4MB (sendVoiceMessage in
-- src/lib/actions/chat.ts); these caps enforce the same boundary at the
-- bucket so a bypassed/buggy client can't exceed it.
update storage.buckets set
  file_size_limit = 4 * 1024 * 1024,
  allowed_mime_types = array[
    'audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/aac',
    'audio/wav','audio/x-wav','audio/m4a','audio/x-m4a'
  ]
where id = 'chat-voice';
