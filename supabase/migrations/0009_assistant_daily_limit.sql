-- =============================================================================
-- Lumina Dental · 0009 · Tope diario del asistente en 50 respuestas con IA
-- Una cuenta gratuita de OpenRouter tiene un cupo diario pequeño para modelos
-- gratis: el asistente pasa al modo básico antes de que OpenRouter rechace.
-- (0008 ya nace con 50; esto corrige bases creadas con el valor anterior.)
-- =============================================================================

alter table public.assistant_settings alter column daily_ai_limit set default 50;
update public.assistant_settings set daily_ai_limit = 50 where id = 1 and daily_ai_limit = 300;
