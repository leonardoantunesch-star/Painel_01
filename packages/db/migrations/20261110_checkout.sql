-- Revisar e aplicar antes de publicar a loja atualizada. Não altera pedidos antigos.
ALTER TABLE eder.pedidos ADD COLUMN IF NOT EXISTS checkout jsonb;
